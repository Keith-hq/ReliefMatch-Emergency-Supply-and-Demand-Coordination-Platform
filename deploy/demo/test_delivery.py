import hashlib
import io
import os
import zipfile
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import delivery


def bundle(text, names=delivery.APPLICATIONS):
    war = io.BytesIO()
    with zipfile.ZipFile(war, 'w') as archive:
        archive.writestr('index.html', text)
    result = io.BytesIO()
    with zipfile.ZipFile(result, 'w') as archive:
        for name in names:
            archive.writestr(name, war.getvalue())
    return result.getvalue()


class DeliveryTest(unittest.TestCase):
    package = bundle('candidate')
    digest = hashlib.sha256(package).hexdigest()

    def setUp(self):
        self.run = dict(event='push', head_branch='master', path='.github/workflows/verify.yml',
                        head_repository={'full_name': delivery.REPO}, head_sha='current')
        self.job = dict(name='verify', head_sha='current', conclusion='success')
        self.artifact = dict(name=delivery.ARTIFACT, expired=False, size_in_bytes=len(self.package),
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
                                   (self.artifact, 'expired', True), (self.artifact, 'name', 'other.war'),
                                   (self.head, 'sha', 'newer')]:
            with self.subTest(field=field), patch.dict(item, {field: value}), self.assertRaises(ValueError):
                delivery.verify('123', self.package)

    @patch.object(delivery, 'healthy', return_value=True)
    @patch.object(delivery, 'activate')
    def test_rollback_then_success(self, activate, _health):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(directory.name)
        delivery.RELEASES.mkdir()
        original = bundle('original')
        previous = delivery.RELEASES / (hashlib.sha256(original).hexdigest() + '.zip')
        previous.write_bytes(original)
        delivery.CURRENT.symlink_to(previous)
        activate.side_effect = [RuntimeError('startup failed'), None]
        with self.assertRaises(RuntimeError):
            delivery.install(self.digest, self.package)
        self.assertEqual(activate.call_args.args, (previous.resolve(),))
        self.assertEqual(delivery.CURRENT.read_bytes(), original)
        activate.side_effect = None
        delivery.install(self.digest, self.package)
        self.assertEqual(delivery.CURRENT.read_bytes(), self.package)
        self.assertTrue(previous.is_file())
        delivery.install(self.digest, self.package)
        self.assertEqual(activate.call_count, 3)

    def test_reject_incomplete_extra_or_oversized_release(self):
        for names in [('ROOT.war',), ('ROOT.war', '../reliefmatch.war'), (*delivery.APPLICATIONS, 'other')]:
            with self.subTest(names=names), self.assertRaises(ValueError):
                delivery.unpack(bundle('bad', names))
        with patch.object(delivery, 'MAX_SIZE', 10), self.assertRaises(ValueError):
            delivery.unpack(self.package)

    @patch.object(delivery, 'healthy', return_value=True)
    @patch.object(delivery.time, 'sleep')
    def test_each_war_needs_a_new_marker(self, sleep, health):
        with tempfile.TemporaryDirectory() as path, patch.object(delivery, 'DEPLOYMENTS', Path(path)):
            release = Path(path) / 'preview.zip'
            release.write_bytes(self.package)
            def complete_one(_):
                (Path(path) / (delivery.APPLICATIONS[sleep.call_count - 1] + '.deployed')).touch()
            sleep.side_effect = complete_one
            delivery.activate(release)
            self.assertEqual(sleep.call_count, 2)
            health.assert_called_once()
            for name, data in delivery.unpack(self.package).items():
                self.assertEqual((Path(path) / name).read_bytes(), data)
