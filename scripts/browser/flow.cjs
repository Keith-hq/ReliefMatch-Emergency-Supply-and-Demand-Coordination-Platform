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
        page.waitForResponse(r => r.request().method() === method && new URL(r.url()).pathname === '/api/' + path),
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
        const date = await page.getAttribute('#modal-expiryDate','min');
        assert.equal(date,process.env.BUSINESS_DATE || '2026-12-14');
        await page.click('#modal-form [type="submit"]');
        assert.ok((await page.innerText('#modal-expiryDate-error')).includes(date));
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

    await page.fill('#inventory-search',batch);
    assert.equal(await page.locator('.data-table tbody tr:visible').count(),1);
    await logout();
    await login('coord');
    await action('new-demand');
    await page.selectOption('#modal-organization','shelter-02');
    assert.equal(await page.inputValue('#modal-organization'),'shelter-02');
    await page.click('#modal-form [data-close-modal]');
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
    const match = page.locator('tr').filter({hasText:demand}).filter({hasText:batch});
    await match.waitFor();
    await page.check('[name="weight-mode"][value="urgencyFirst"]');
    assert.match(await page.locator('#page-content h2').first().innerText(), /urgency-first/i);
    await match.locator('[data-allocation-suggestion]').click();
    const allocation = await request('POST','allocations',
      () => page.click('#confirm-allocation-form [type="submit"]'),201);
    assert.equal(allocation.quantity,6);
    const details = page.locator(`[data-allocation-id="${allocation.id}"]`);
    for (const status of ['IN_TRANSIT','DELIVERED']) {
      await details.click();
      await page.selectOption('#allocation-status',status);
      const updated = await request('PATCH',`allocations/${allocation.id}/status`,
        () => page.click('#allocation-status-form [type="submit"]'));
      assert.equal(updated.status,status);
      await page.waitForLoadState('networkidle');
    }
    await details.click();
    assert.equal(await page.locator('#allocation-status').count(),0);
    await page.click('#modal-root [data-close-modal]');
    await logout();
    await login('shelter');
    await nav('allocations');
    const row = page.locator('tr').filter({has:page.locator(`[data-allocation-id="${allocation.id}"]`)});
    assert.match(await row.innerText(), /delivered/i);
    const notice = page.locator('.notice-card.unread').filter({hasText:/6 units of Blankets/i}).first();
    for (let attempt=0; attempt<18; attempt++) {
      await nav('notifications');
      await request('GET','notifications', () => page.click('#refresh-button'));
      await page.waitForLoadState('networkidle');
      if (await notice.isVisible()) break;
      await page.waitForTimeout(1200);
    }
    const read = notice.locator('[data-read-notification]');
    const id = await read.getAttribute('data-read-notification');
    const marked = await request('PATCH',`notifications/${id}/read`, () => read.click());
    assert.ok(marked.readAt);
    await page.locator(`[data-read-notification="${id}"]`).waitFor({state:'detached'});
    await logout();
    assert.deepEqual(errors, []);
    console.log('PASS browser sessions, bilingual UI, demand, batch, profiles, allocation, delivery and notification');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error.message); process.exitCode=1; });
