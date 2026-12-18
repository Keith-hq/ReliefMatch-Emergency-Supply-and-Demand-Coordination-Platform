"""Receive the verified WAR over a dedicated, loopback-only SSH forward."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import socket
import socketserver
import subprocess
import sys
import tempfile
import time
from urllib.request import ProxyHandler, Request, build_opener, urlopen

REPO = 'Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform'
API = 'https://api.github.com/repos/' + REPO
ENDPOINT = ('127.0.0.1', 28764)
MAX_SIZE = 16 * 1024 * 1024
ARTIFACT_NAME = 'ROOT.war'
RELIEFMATCH_HEALTH = '/api/health/ready'
DEPLOYMENTS = Path('wildfly/standalone/deployments')
CURRENT = Path('current.war')
RELEASES = Path('releases')


def github(path):
    request = Request(API + path, headers={'User-Agent': 'ReliefMatch-demo', 'Cache-Control': 'no-cache'})
    with urlopen(request, timeout=15) as response:
        return json.load(response)


def verify(run_id, war):
    if not re.fullmatch(r'[1-9][0-9]{0,19}', run_id) or not 0 < len(war) <= MAX_SIZE:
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
    digest = hashlib.sha256(war).hexdigest()
    artifacts = github(path + '/artifacts')['artifacts']
    if not any(a['name'] == ARTIFACT_NAME and not a['expired'] and a['size_in_bytes'] == len(war)
               and a['workflow_run']['head_sha'] == sha and a['digest'] == 'sha256:' + digest for a in artifacts):
        raise ValueError('unverified artifact')
    if github('/branches/master')['commit']['sha'] != sha:
        raise ValueError('stale push')
    return digest


def check_host():
    """Check the local WildFly resources without changing server configuration."""
    cli = Path(os.environ['JBOSS_HOME']) / 'bin/jboss-cli.sh'
    port = int(os.environ['PGPORT'])
    expected = {}
    for pool, binding, jta in [('CoordinationDS', 'ReliefMatchDS', False),
                               ('CoordinationJpaDS', 'ReliefMatchJpaDS', True)]:
        address = '/subsystem=datasources/data-source=' + pool
        expected[address + ':read-attribute(name=jndi-name)'] = 'java:jboss/datasources/' + binding
        expected[address + ':read-attribute(name=jta)'] = jta
        expected[address + ':read-attribute(name=connection-url,resolve-expressions=true)'] = f'jdbc:postgresql://127.0.0.1:{port}/coordination'
        expected[address + ':test-connection-in-pool'] = [True]
    queue = '/subsystem=messaging-activemq/server=default/jms-queue=ReliefMatchEvents'
    expected[queue + ':read-attribute(name=entries)'] = ['java:/jms/queue/ReliefMatchEvents']
    expected[queue + ':read-attribute(name=durable)'] = True
    expected[queue + ':read-attribute(name=paused)'] = False
    commands = ','.join(['batch', *expected, 'run-batch --verbose'])
    result = subprocess.run([cli, '--connect', '--controller=127.0.0.1:30673', '--output-json',
                             '--commands=' + commands], check=True, capture_output=True, timeout=25)
    batch = json.loads(result.stdout)
    if batch['outcome'] != 'success':
        raise RuntimeError('WildFly resource check failed')
    for i, (operation, value) in enumerate(expected.items(), 1):
        step = batch['result'][f'step-{i}']
        if step['outcome'] != 'success' or step['result'] != value:
            raise RuntimeError('Unexpected WildFly resource at ' + operation)


def healthy():
    client = build_opener(ProxyHandler({}))
    try:
        with client.open('http://127.0.0.1:28763' + RELIEFMATCH_HEALTH, timeout=3) as response:
            body = json.load(response)
            return body['status'] == 'UP' and body['check'] == 'ready'
    except (OSError, ValueError, KeyError, TypeError):
        return False


def activate(release):
    marker = DEPLOYMENTS / 'ROOT.war.deployed'
    old_time = marker.stat().st_mtime_ns if marker.exists() else None
    with tempfile.TemporaryDirectory(dir=DEPLOYMENTS) as temp:
        staged = Path(temp) / 'candidate.tmp'
        shutil.copyfile(release, staged)
        staged.replace(DEPLOYMENTS / 'ROOT.war')
    (DEPLOYMENTS / 'ROOT.war.dodeploy').touch()
    deadline = time.monotonic() + 90
    while time.monotonic() < deadline:
        time.sleep(2)
        try:
            if marker.stat().st_mtime_ns != old_time and healthy():
                return
        except FileNotFoundError:
            pass
    raise RuntimeError('deployment did not become healthy')


def install(digest, war):
    if hashlib.sha256(war).hexdigest() != digest:
        raise ValueError('release checksum mismatch')
    check_host()
    previous = CURRENT.resolve(strict=True)
    if (previous.parent != RELEASES.resolve() or previous.suffix != '.war'
            or previous.stem != hashlib.sha256(previous.read_bytes()).hexdigest()
            or (DEPLOYMENTS / ARTIFACT_NAME).read_bytes() != previous.read_bytes()
            or (DEPLOYMENTS / 'reliefmatch.war').exists() or not healthy()):
        raise RuntimeError('no healthy baseline')
    release = RELEASES / (digest + '.war')
    if release.resolve() == previous:
        return
    # Keep the last known good pointer until both WildFly and the database respond.
    with tempfile.TemporaryDirectory(dir=RELEASES) as temp:
        staged = Path(temp) / 'upload'
        staged.write_bytes(war)
        staged.replace(release)
        pointer = Path(temp) / 'next'
        pointer.symlink_to(release)
        try:
            activate(release)
            pointer.replace(CURRENT)
        except Exception:
            activate(previous)
            raise
    for old in RELEASES.glob('*.war'):
        if re.fullmatch('[a-f0-9]{64}', old.stem) and old.resolve() not in (previous, release.resolve()):
            old.unlink()


class Receiver(socketserver.StreamRequestHandler):
    timeout = 40

    def handle(self):
        try:
            run_id = self.rfile.readline(22).decode('ascii').rstrip('\n')
            war = self.rfile.read(MAX_SIZE + 1)
            digest = verify(run_id, war)
            install(digest, war)
        except Exception as error:
            detail = str(error) if isinstance(error, RuntimeError) else type(error).__name__
            print('Delivery rejected', detail, flush=True)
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
    elif sys.argv[1:] == ['check']:
        check_host()
        if not healthy():
            raise SystemExit('ReliefMatch is not ready')
        print('Ready: both data sources, JMS queue and application schema')
    elif sys.argv[1:] == ['receive']:
        # A single worker serialises releases, including the final master check.
        socketserver.TCPServer.allow_reuse_address = True
        with socketserver.TCPServer(ENDPOINT, Receiver) as server:
            server.serve_forever()
    else:
        raise SystemExit('Choose relay, check or receive')
