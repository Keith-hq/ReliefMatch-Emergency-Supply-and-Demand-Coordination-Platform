import hashlib
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import call, patch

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

    def test_healthy_accepts_reliefmatch_and_legacy_rollback_routes(self):
        with patch.object(delivery, 'endpoint_healthy', side_effect=[True]) as probe:
            self.assertTrue(delivery.healthy())
            probe.assert_called_once_with(delivery.RELIEFMATCH_HEALTH)
        with patch.object(delivery, 'endpoint_healthy', side_effect=[False, True]) as probe:
            self.assertTrue(delivery.healthy())
            probe.assert_has_calls([call(delivery.RELIEFMATCH_HEALTH), call(delivery.LEGACY_HEALTH)])

    @patch.object(delivery, 'healthy', return_value=True)
    @patch.object(delivery, 'activate')
    def test_rollback_then_success(self, activate, _health):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(directory.name)
        delivery.RELEASES.mkdir()
        previous = delivery.RELEASES / ('a' * 64 + '.war')
        previous.write_bytes(b'previous')
        delivery.CURRENT.symlink_to(previous)
        activate.side_effect = [RuntimeError('startup failed'), None]
        with self.assertRaises(RuntimeError):
            delivery.install(self.digest, self.package)
        self.assertEqual(activate.call_args.args, (previous.resolve(),))
        self.assertEqual(activate.call_args_list[0], call(delivery.RELEASES / (self.digest + '.war'), require_reliefmatch=True))
        self.assertEqual(delivery.CURRENT.read_bytes(), b'previous')
        activate.side_effect = None
        delivery.install(self.digest, self.package)
        self.assertEqual(delivery.CURRENT.read_bytes(), self.package)
        self.assertEqual(activate.call_args_list[2], call(delivery.RELEASES / (self.digest + '.war'), require_reliefmatch=True))
        self.assertTrue(previous.is_file())
        delivery.install(self.digest, self.package)
        self.assertEqual(activate.call_count, 3)
