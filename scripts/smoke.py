"""Exercise the deployed API on an isolated database. Use scripts/integration.sh."""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from http.cookiejar import CookieJar
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import HTTPCookieProcessor, ProxyHandler, Request, build_opener
from uuid import UUID
from zoneinfo import ZoneInfo

settings = dict(line.split('=', 1) for line in Path('.env').read_text().splitlines() if '=' in line)
settings.update(os.environ)
base = 'http://127.0.0.1:' + settings.get('APP_PORT', '18080')
saved = Path('target/smoke-batch.json')


class Client:
    def __init__(self):
        self.http = build_opener(ProxyHandler({}), HTTPCookieProcessor(CookieJar()))

    def call(self, path, expected=200, body=None):
        data = body if isinstance(body, bytes) or body is None else json.dumps(body).encode()
        request = Request(base + path, data=data, headers={'Content-Type': 'application/json'})
        try:
            response = self.http.open(request, timeout=12)
        except HTTPError as failure:
            response = failure
        with response:
            assert response.status == expected, (path, response.status, expected)
            if expected == 204:
                return
            result = json.load(response)
            if expected >= 400:
                assert result['code'] and result['message'] and UUID(result['requestId'])
            return result

    def login(self, name):
        payload = {'username': name, 'password': settings[name.upper() + '_PASSWORD']}
        user = self.call('/api/auth/login', 200, payload)
        assert user['username'] == name and 'password' not in user
        return user

    def batches(self, query=''):
        return {row['id']: row for row in self.call('/api/supplies?limit=100' + query)}


def verify():
    expired, depleted = map(int, sys.stdin.read().split())
    provider, partner, coordinator, site = [Client() for _ in range(4)]
    assert provider.call('/api/health')['queue'] == 'AllocationEvents'
    spec = provider.call('/openapi?format=JSON')['paths']
    post = spec['/api/supplies']['post']
    assert {'201', '400', '401', '403'} <= post['responses'].keys()
    assert '204' in spec['/api/auth/logout']['post']['responses']
    water = post['requestBody']['content']['application/json']['examples']['water']['value']
    water['expiryDate'] = datetime.now(ZoneInfo('Asia/Shanghai')).date().isoformat()
    print('PASS health and generated OpenAPI contract')

    provider.call('/api/supplies', 401)
    provider.call('/api/supplies', 401, water)
    provider.call('/api/auth/login', 401, {'username': 'provider', 'password': 'wrong'})
    owner = provider.login('provider')['organizationId']
    other = partner.login('partner')['organizationId']
    assert owner != other
    assert coordinator.login('coordinator')['role'] == 'COORDINATOR'
    assert site.login('site')['role'] == 'SITE'
    coordinator.call('/api/supplies', 403, water)
    site.call('/api/supplies', 403, water)
    site.call('/api/supplies', 403)
    print('PASS anonymous, invalid credentials and role restrictions')

    before = provider.batches()
    for bad in [b'', b'[]', b'{bad', {}, dict(water, quantity=1.5), dict(water, quantity=0),
                dict(water, unit='PIECE'), dict(water, expiryDate='2000-01-01'), dict(water, organizationId=other)]:
        provider.call('/api/supplies', 400, bad)
    for query in ['limit=0', 'limit=101', 'offset=-1', 'offset=false', 'availableOnly=maybe']:
        provider.call('/api/supplies?' + query, 400)
    assert provider.batches() == before
    print('PASS validation, ownership spoofing and unchanged inventory after rejection')

    first = provider.call('/api/supplies', 201, water)
    second = partner.call('/api/supplies', 201, dict(water, region='SOUTH'))
    assert first['organizationId'] == owner and second['organizationId'] == other
    assert first['initialQuantity'] == first['remainingQuantity'] == water['quantity']
    assert first['available'] and first['expiryDate'] == water['expiryDate']
    assert first['id'] not in partner.batches() and second['id'] not in provider.batches()
    all_batches = coordinator.batches()
    assert all_batches[first['id']] == first and all_batches[second['id']] == second
    assert provider.call('/api/supplies?limit=1&offset=1') == list(provider.batches().values())[1:2]
    assert not all_batches[expired]['available'] and not all_batches[depleted]['available']
    eligible = coordinator.batches('&availableOnly=true')
    assert first['id'] in eligible and expired not in eligible and depleted not in eligible
    print('PASS organisation isolation, pagination, inclusive expiry, depleted and expired stock')

    with ThreadPoolExecutor(max_workers=4) as pool:
        rows = list(pool.map(lambda n: provider.call('/api/supplies', 201, dict(water, quantity=n)), range(1, 5)))
    inventory = provider.batches()
    assert len({row['id'] for row in rows}) == 4
    assert [inventory[row['id']]['remainingQuantity'] for row in rows] == [1, 2, 3, 4]
    provider.call('/api/auth/logout', 204, {})
    provider.call('/api/supplies', 401)
    print('PASS four concurrent registrations and session invalidation')
    saved.parent.mkdir(exist_ok=True)
    saved.write_text(json.dumps(first))


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Run Python with assertions enabled')
    if sys.argv[1:] == ['--after-restart']:
        client = Client()
        client.login('provider')
        previous = json.loads(saved.read_text())
        assert client.batches()[previous['id']] == previous
        print('PASS inventory persisted across restart')
    else:
        verify()
