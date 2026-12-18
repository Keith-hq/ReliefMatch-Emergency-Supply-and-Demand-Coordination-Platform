// Run against a fresh classroom database. The scenario leaves one finished delivery.
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const origin = new URL(process.argv[2]);
if (origin.protocol !== 'https:' && origin.hostname !== '127.0.0.1') throw Error('Use HTTPS or loopback');

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:960}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    const nav = name => page.click(`[data-page="${name}"]`);
    const action = name => page.click(`[data-action="${name}"]`);
    async function request(method, path, click, status=200) {
      console.log('Checking',method,path);
      const [response] = await Promise.all([
        page.waitForResponse(r => r.request().method() === method && new URL(r.url()).pathname === '/reliefmatch/api/' + path),
        click()
      ]);
      assert.equal(response.status(), status, path);
      if (status !== 204) return response.json();
    }
    async function login(role) {
      const prefix = role === 'coord' ? 'COORDINATOR' : role.toUpperCase();
      const secret = process.env[prefix + '_DEMO_PASSWORD'] || process.env.DEMO_PASSWORD;
      if (!secret) throw Error('Missing demo credentials');
      await page.click(`[data-demo-user="${role}-demo"]`);
      await page.fill('#password', secret);
      await request('GET','notifications', () => page.click('#login-button'));
      await page.waitForLoadState('networkidle');
      await page.locator('#workspace').waitFor();
    }
    async function logout() {
      await page.click('#user-menu');
      await request('POST','auth/logout', () => action('logout'), 204);
      await page.locator('#login-screen').waitFor();
    }
    async function register(kind) {
      await action('new-' + kind);
      await page.selectOption('#modal-category','BLANKET');
      await page.fill('#modal-quantity','6');
      if (kind === 'supply') {
        await page.selectOption('#modal-region','R2');
        await page.fill('#modal-expiryDate','2035-05-12');
      }
      const entry = await request('POST', kind === 'supply' ? 'supplies' : 'demands',
        () => page.click('#modal-form [type="submit"]'), 201);
      await page.locator(`.data-table [data-${kind}-id="${entry.id}"]`).waitFor();
      return entry.id;
    }
    await page.goto(origin.href);
    await login('shelter');
    const demand = await register('demand');
    await logout();
    await login('supplier');
    const batch = await register('supply');
    await page.locator('[data-filter]').check();
    await page.fill('#inventory-search',batch);
    assert.equal(await page.locator('.data-table tbody tr:visible').count(),1);
    await logout();
    await login('coord');
    await nav('inventory');
    assert.equal(await page.locator('[data-action="new-supply"]').count(),0);
    await nav('settings');
    await page.check('[data-language="zh"]');
    await page.reload();
    await page.locator('[data-page="recommendations"]').waitFor();
    await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
    await nav('settings');
    await page.check('[data-language="en"]');
    await nav('recommendations');
    const match = page.locator(`[data-demand-id="${demand}"][data-supply-id="${batch}"]`);
    await match.waitFor();
    await page.check('[name="weight-mode"][value="urgency"]');
    assert.match(await match.innerText(), /urgency-first/i);
    const allocation = await request('POST','allocations', () => match.click(),201);
    assert.equal(allocation.quantity,6);
    const select = `[data-status-for="${allocation.id}"]`;
    for (const status of ['IN_TRANSIT','DELIVERED']) {
      await page.locator(`${select} option[value="${status}"]`).waitFor({state:'attached'});
      await page.selectOption(select,status);
      const updated = await request('PATCH',`allocations/${allocation.id}/status`,
        () => page.click(`[data-update-allocation="${allocation.id}"]`));
      assert.equal(updated.status,status);
    }
    await page.locator(select).waitFor({state:'detached'});
    await logout();
    await login('shelter');
    await nav('allocations');
    const row = page.locator('tr').filter({has:page.locator(`[data-allocation-id="${allocation.id}"]`)});
    assert.match(await row.innerText(), /delivered/i);
    const notice = page.locator('.notice-card.unread').filter({hasText:/Blankets.*6 pieces/i}).first();
    for (let attempt=0; attempt<18; attempt++) {
      await request('GET','notifications', () => page.click('#notification-button'));
      if (await notice.isVisible()) break;
      await page.waitForTimeout(1200);
    }
    const read = notice.locator('[data-read-notice]');
    const id = await read.getAttribute('data-read-notice');
    const marked = await request('PATCH',`notifications/${id}/read`, () => read.click());
    assert.ok(marked.readAt);
    await page.locator(`[data-read-notice="${id}"]`).waitFor({state:'detached'});
    await logout();
    assert.deepEqual(errors, []);
    console.log('PASS browser sessions, bilingual UI, demand, batch, profiles, allocation, delivery and notification');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error.message); process.exitCode=1; });
