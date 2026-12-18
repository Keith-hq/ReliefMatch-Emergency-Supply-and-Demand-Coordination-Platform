"""Receive the verified release over a dedicated, loopback-only SSH forward."""
import hashlib
import io
import json
import os
from pathlib import Path
import re
import socket
import socketserver
import sys
import tempfile
import time
import zipfile
from urllib.request import ProxyHandler, Request, build_opener, urlopen

REPO = 'Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform'
API = 'https://api.github.com/repos/' + REPO
ENDPOINT = ('127.0.0.1', 28764)
MAX_SIZE = 16 * 1024 * 1024
DEPLOYMENTS = Path('wildfly/standalone/deployments')
CURRENT = Path('current.zip')
ARTIFACT = 'reliefmatch-release.zip'
APPLICATIONS = ('ROOT.war', 'reliefmatch.war')
RELEASES = Path('releases')


def github(path):
    request = Request(API + path, headers={'User-Agent': 'ReliefMatch-demo', 'Cache-Control': 'no-cache'})
    with urlopen(request, timeout=15) as response:
        return json.load(response)


def verify(run_id, package):
    if not re.fullmatch(r'[1-9][0-9]{0,19}', run_id) or not 0 < len(package) <= MAX_SIZE:
        raise ValueError('invalid input')
    path = '/actions/runs/' + run_id
    run = github(path)
    if (run['event'], run['head_branch'], run['path'], run['head_repository']['full_name']) != (
            'push', 'master', '.github/workflows/verify.yml', REPO):
        raise ValueError('unexpected source')
    sha = run['head_sha']
    jobs = github(path + '/jobs')['jobs']
    if not any(j['name'] == 'verify' and j['head_sha'] == sha and j['conclusion'] == 'success' for j in jobs):
        raise ValueError('verification not successful')
    digest = hashlib.sha256(package).hexdigest()
    artifacts = github(path + '/artifacts')['artifacts']
    if not any(a['name'] == ARTIFACT and not a['expired'] and a['size_in_bytes'] == len(package)
               and a['workflow_run']['head_sha'] == sha and a['digest'] == 'sha256:' + digest for a in artifacts):
        raise ValueError('unverified artifact')
    if github('/branches/master')['commit']['sha'] != sha:
        raise ValueError('stale push')
    return digest


def unpack(package):
    with zipfile.ZipFile(io.BytesIO(package)) as archive:
        if sorted(archive.namelist()) != sorted(APPLICATIONS):
            raise ValueError('expected exactly two application archives')
        if sum(member.file_size for member in archive.infolist()) > MAX_SIZE:
            raise ValueError('release too large')
        apps = {name: archive.read(name) for name in APPLICATIONS}
        for data in apps.values():
            if not zipfile.is_zipfile(io.BytesIO(data)):
                raise ValueError('invalid WAR')
        return apps


def healthy():
    client = build_opener(ProxyHandler({}))
    try:
        for path in ('/api/health', '/reliefmatch/api/health/ready'):
            with client.open('http://127.0.0.1:28763' + path, timeout=3) as response:
                if json.load(response)['status'] != 'UP':
                    return False
        return True
    except (OSError, ValueError, KeyError, TypeError):
        return False


def deployed_at(name):
    try:
        return (DEPLOYMENTS / (name + '.deployed')).stat().st_mtime_ns
    except FileNotFoundError:
        return None


def activate(release):
    apps = unpack(release.read_bytes())
    markers = {name: deployed_at(name) for name in apps}
    # Keep incomplete archives outside the scanner's view.
    with tempfile.TemporaryDirectory(dir=DEPLOYMENTS) as temp:
        for name, data in apps.items():
            (Path(temp) / (name + '.tmp')).write_bytes(data)
        for name in apps:
            (Path(temp) / (name + '.tmp')).replace(DEPLOYMENTS / name)
        for name in apps:
            (DEPLOYMENTS / (name + '.dodeploy')).touch()
    deadline = time.monotonic() + 90
    while time.monotonic() < deadline:
        time.sleep(2)
        if all(deployed_at(name) not in (None, old) for name, old in markers.items()) and healthy():
            return
    raise RuntimeError('deployment did not become healthy')


def install(digest, package):
    if hashlib.sha256(package).hexdigest() != digest:
        raise ValueError('release checksum mismatch')
    unpack(package)
    previous = CURRENT.resolve(strict=True)
    if (previous.parent != RELEASES.resolve() or previous.stem != hashlib.sha256(previous.read_bytes()).hexdigest()
            or not healthy()):
        raise RuntimeError('no healthy baseline')
    unpack(previous.read_bytes())
    release = RELEASES / (digest + '.zip')
    if release.resolve() == previous:
        return
    # Advance the pointer only after both deployments and databases respond.
    with tempfile.TemporaryDirectory(dir=RELEASES) as temp:
        staged = Path(temp) / 'upload'
        staged.write_bytes(package)
        staged.replace(release)
        pointer = Path(temp) / 'next'
        pointer.symlink_to(release)
        try:
            activate(release)
            pointer.replace(CURRENT)
        except Exception:
            activate(previous)
            raise
    for old in RELEASES.glob('*.zip'):
        if re.fullmatch('[a-f0-9]{64}', old.stem) and old.resolve() not in (previous, release.resolve()):
            old.unlink()


class Receiver(socketserver.StreamRequestHandler):
    timeout = 40

    def handle(self):
        try:
            run_id = self.rfile.readline(22).decode('ascii').rstrip('\n')
            package = self.rfile.read(MAX_SIZE + 1)
            digest = verify(run_id, package)
            install(digest, package)
        except Exception as error:
            print('Delivery rejected', type(error).__name__, flush=True)
            self.wfile.write(b'REJECTED\n')
            return
        print('Deployed', run_id, digest, flush=True)
        self.wfile.write(b'OK\n')


def relay():
    # Forced SSH command. No remote arguments or filesystem paths are accepted.
    payload = sys.stdin.buffer.read(MAX_SIZE + 23)
    if not payload or len(payload) > MAX_SIZE + 21:
        raise SystemExit('Invalid package size')
    with socket.create_connection(ENDPOINT, timeout=10) as connection:
        connection.settimeout(280)
        connection.sendall(payload)
        connection.shutdown(socket.SHUT_WR)
        with connection.makefile('rb') as reply:
            if reply.readline(32) != b'OK\n':
                raise SystemExit('Deployment rejected')
    print('Verified deployment healthy')


if __name__ == '__main__':
    os.umask(0o077)
    if sys.argv[1:] == ['relay']:
        relay()
    elif sys.argv[1:] == ['receive']:
        # A single worker serialises releases, including the final master check.
        socketserver.TCPServer.allow_reuse_address = True
        with socketserver.TCPServer(ENDPOINT, Receiver) as server:
            server.serve_forever()
    else:
        raise SystemExit('Choose relay or receive')
