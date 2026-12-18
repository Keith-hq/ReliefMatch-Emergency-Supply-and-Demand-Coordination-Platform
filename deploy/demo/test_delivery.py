import hashlib
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import call, patch, Mock

import delivery


class DeliveryTest(unittest.TestCase):
    package = b'candidate'
    digest = hashlib.sha256(package).hexdigest()

    def setUp(self):
        self.run = dict(event='push', head_branch='master', path='.github/workflows/verify.yml',
                        head_repository={'full_name': delivery.REPO}, head_sha='current')
        self.job = dict(name='verify', head_sha='current', conclusion='success')
        self.artifact = dict(name=delivery.ARTIFACT_NAME, expired=False, size_in_bytes=len(self.package),
                             workflow_run={'head_sha': 'current'}, digest='sha256:' + self.digest)
        self.head = {'sha': 'current'}
        replies = {'/actions/runs/123': self.run, '/actions/runs/123/jobs': {'jobs': [self.job]},
                   '/actions/runs/123/artifacts': {'artifacts': [self.artifact]},
                   '/branches/master': {'commit': self.head}}
        api = patch.object(delivery, 'github', side_effect=replies.__getitem__)
        api.start()
        self.addCleanup(api.stop)

    def test_verified_push(self):
        self.assertEqual(delivery.verify('123', self.package), self.digest)

    def test_untrusted_payloads(self):
        for run_id, war in [('123/other', self.package), ('123', b'altered!!'), ('123', b'')]:
            with self.subTest(run=run_id, war=war), self.assertRaises(ValueError):
                delivery.verify(run_id, war)

    def test_unverified_sources(self):
        for item, field, value in [(self.run, 'event', 'pull_request'), (self.run, 'head_branch', 'other'),
                                   (self.run, 'path', 'other.yml'), (self.job, 'conclusion', 'failure'),
                                   (self.artifact, 'expired', True), (self.artifact, 'name', 'reliefmatch.war'),
                                   (self.head, 'sha', 'newer')]:
            with self.subTest(field=field), patch.dict(item, {field: value}), self.assertRaises(ValueError):
                delivery.verify('123', self.package)

    @patch.dict(os.environ, JBOSS_HOME='/opt/wildfly', PGPORT='5432')
    @patch.object(delivery.subprocess, 'run')
    def test_resource_checks(self, run):
        url = 'jdbc:postgresql://127.0.0.1:5432/coordination'
        values = ['java:jboss/datasources/ReliefMatchDS', False, url, [True],
                  'java:jboss/datasources/ReliefMatchJpaDS', True, url, [True],
                  ['java:/jms/queue/ReliefMatchEvents'], True, False]
        steps = {f'step-{i}': dict(outcome='success', result=v) for i, v in enumerate(values, 1)}
        def response():
            return Mock(stdout=json.dumps(dict(outcome='success', result=steps)))
        run.return_value = response()
        delivery.check_host()
        self.assertIn('--controller=127.0.0.1:30673', run.call_args.args[0])
        for i, step in steps.items():
            with self.subTest(step=i), patch.dict(step, result=None), self.assertRaises(RuntimeError):
                run.return_value = response()
                delivery.check_host()

    @patch.object(delivery, 'build_opener')
    def test_only_business_readiness_is_accepted(self, opener):
        response = opener.return_value.open.return_value.__enter__.return_value
        for body, accepted in [({'status':'UP'}, False), ({'status':'UP','check':'live'}, False),
                               ({'status':'UP','check':'ready'}, True), (None, False)]:
            response.read.return_value = json.dumps(body)
            self.assertEqual(delivery.healthy(), accepted)
        self.assertTrue(opener.return_value.open.call_args.args[0].endswith('/api/health/ready'))

    def baseline(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(directory.name)
        delivery.RELEASES.mkdir()
        delivery.DEPLOYMENTS.mkdir(parents=True)
        previous = delivery.RELEASES / (hashlib.sha256(b'previous').hexdigest() + '.war')
        previous.write_bytes(b'previous')
        delivery.CURRENT.symlink_to(previous)
        (delivery.DEPLOYMENTS / 'ROOT.war').write_bytes(previous.read_bytes())
        return previous

    @patch.object(delivery, 'healthy', return_value=True)
    @patch.object(delivery, 'check_host')
    @patch.object(delivery, 'activate')
    def test_preflight_failures_leave_live_files_untouched(self, activate, check, health):
        previous = self.baseline()
        check.side_effect = RuntimeError('queue paused')
        with self.assertRaises(RuntimeError):
            delivery.install(self.digest, self.package)
        check.side_effect = None
        health.return_value = False
        with self.assertRaises(RuntimeError):
            delivery.install(self.digest, self.package)
        health.return_value = True
        with self.assertRaises(ValueError):
            delivery.install(self.digest, b'altered')
        (delivery.DEPLOYMENTS / 'reliefmatch.war').touch()
        with self.assertRaises(RuntimeError):
            delivery.install(self.digest, self.package)
        self.assertEqual(list(delivery.RELEASES.iterdir()), [previous])
        self.assertEqual(delivery.CURRENT.resolve(), previous.resolve())
        activate.assert_not_called()

    @patch.object(delivery, 'check_host')
    @patch.object(delivery, 'healthy', return_value=True)
    @patch.object(delivery, 'activate')
    def test_rollback_then_success(self, activate, _health, _check):
        previous = self.baseline()
        activate.side_effect = [RuntimeError('startup failed'), None]
        with self.assertRaises(RuntimeError):
            delivery.install(self.digest, self.package)
        self.assertEqual(activate.call_args.args, (previous.resolve(),))
        self.assertEqual(activate.call_args_list[0], call(delivery.RELEASES / (self.digest + '.war')))
        self.assertEqual(delivery.CURRENT.read_bytes(), b'previous')
        activate.side_effect = None
        delivery.install(self.digest, self.package)
        self.assertEqual(delivery.CURRENT.read_bytes(), self.package)
        self.assertEqual(activate.call_args_list[2], call(delivery.RELEASES / (self.digest + '.war')))
        self.assertTrue(previous.is_file())
        (delivery.DEPLOYMENTS / 'ROOT.war').write_bytes(self.package)
        delivery.install(self.digest, self.package)
        self.assertEqual(activate.call_count, 3)
