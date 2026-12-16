(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const today = '2026-12-15';
  const languageKey = 'reliefmatch-language';
  function readLanguage() {
    try { return localStorage.getItem(languageKey) === 'zh' ? 'zh' : 'en'; }
    catch { return 'en'; }
  }
  const state = { user: null, page: 'overview', demo: false, language: readLanguage(), supplies: [], demands: [], notices: [], allocations: [], compareMode: 'balanced', loading: false };

  const t = (key, params) => ReliefMatchI18n.translate(state.language, key, params);
  const h = (key, params) => escapeHtml(t(key, params));
  const locale = () => state.language === 'zh' ? 'zh-CN' : 'en-GB';
  const categoryKeys = { WATER:'water', FOOD:'food', BLANKET:'blanket' };
  const regionKeys = { NORTH:'north', SOUTH:'south', EAST:'east', WEST:'west', CENTRAL:'central' };
  const unitKeys = { BOX:['boxUnit','oneBox','boxQuantity'], PACK:['packUnit','onePack','packQuantity'], PIECE:['pieceUnit','onePiece','pieceQuantity'] };
  const orgKeys = new Map([
    ['North Depot','northDepot'], ['South Depot','southDepot'], ['Network depot','networkDepot'],
    ['East Shelter','eastShelter'], ['Harbour Relief Point','harbourPoint'], ['West Community Hub','westHub']
  ]);
  const label = (table, code) => t(Object.hasOwn(table, code) ? table[code] : 'unknown');
  const organizationName = value => orgKeys.has(value) ? t(orgKeys.get(value)) : (value || t('networkDepot'));
  const number = value => Number(value).toLocaleString(locale());
  const percent = value => new Intl.NumberFormat(locale(), {style:'percent'}).format(value / 100);
  const quantity = (count, unit) => t((Object.hasOwn(unitKeys, unit) && unitKeys[unit][count === 1 ? 1 : 2]) || 'genericUnit', {count:number(count)});
  const unitName = unit => t((Object.hasOwn(unitKeys, unit) && unitKeys[unit][0]) || 'unknown');
  const categoryName = category => label(categoryKeys, category);
  const regionName = region => label(regionKeys, region);
  const urgencyKey = level => level === 3 ? 'urgent' : level === 2 ? 'high' : 'standard';
  const unreadCount = () => state.notices.filter(notice => notice.unread).length;
  const userName = () => state.user.username === 'coordinator' ? t('coordinatorName') : state.user.username;

  function setLanguage(language) {
    if (!['en', 'zh'].includes(language) || language === state.language) return;
    state.language = language;
    try { localStorage.setItem(languageKey, language); } catch { /* The current page can still switch. */ }
    renderLanguage();
    if (state.user) {
      renderChrome();
      renderNav();
      renderPage();
      $(`[data-language="${language}"]`, $('#page-content'))?.focus({ preventScroll: true });
    }
    $('#toast-region').replaceChildren();
  }

  function renderLanguage() {
    document.documentElement.lang = state.language === 'zh' ? 'zh-CN' : 'en';
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    ['placeholder', 'aria-label', 'content'].forEach(attribute => {
      const keyAttribute = 'data-i18n-' + attribute;
      $$('[' + keyAttribute + ']').forEach(el => el.setAttribute(attribute,t(el.getAttribute(keyAttribute))));
    });
    setNavOpen($('.sidebar').classList.contains('open'));
    updatePasswordToggle();
  }

  function updatePasswordToggle() {
    const showing = $('#password').type === 'text';
    const button = $('.password-toggle');
    button.setAttribute('aria-label', t(showing ? 'hidePassword' : 'showPassword'));
    button.setAttribute('aria-pressed', showing);
  }

  const seed = {
    supplies: [
      { id: 1042, organizationId: 1, organization: 'North Depot', category: 'WATER', unit: 'BOX', region: 'NORTH', initialQuantity: 180, remainingQuantity: 124, expiryDate: '2026-12-20' },
      { id: 1041, organizationId: 2, organization: 'South Depot', category: 'FOOD', unit: 'PACK', region: 'SOUTH', initialQuantity: 320, remainingQuantity: 214, expiryDate: '2027-01-12' },
      { id: 1040, organizationId: 1, organization: 'North Depot', category: 'BLANKET', unit: 'PIECE', region: 'NORTH', initialQuantity: 80, remainingQuantity: 63, expiryDate: '2027-04-03' },
      { id: 1039, organizationId: 2, organization: 'South Depot', category: 'WATER', unit: 'BOX', region: 'SOUTH', initialQuantity: 240, remainingQuantity: 78, expiryDate: '2026-12-18' },
      { id: 1038, organizationId: 1, organization: 'North Depot', category: 'FOOD', unit: 'PACK', region: 'NORTH', initialQuantity: 150, remainingQuantity: 0, expiryDate: '2026-12-16' }
    ],
    demands: [
      { id: 'DM-238', organization: 'East Shelter', category: 'WATER', unit: 'BOX', totalQuantity: 160, allocatedQuantity: 36, urgency: 3, region: 'EAST', createdAt: '2026-12-15T05:40:00' },
      { id: 'DM-237', organization: 'Harbour Relief Point', category: 'FOOD', unit: 'PACK', totalQuantity: 220, allocatedQuantity: 100, urgency: 2, region: 'SOUTH', createdAt: '2026-12-14T22:10:00' },
      { id: 'DM-236', organization: 'West Community Hub', category: 'BLANKET', unit: 'PIECE', totalQuantity: 70, allocatedQuantity: 70, urgency: 1, region: 'WEST', createdAt: '2026-12-14T17:24:00' },
      { id: 'DM-235', organization: 'East Shelter', category: 'FOOD', unit: 'PACK', totalQuantity: 120, allocatedQuantity: 0, urgency: 3, region: 'EAST', createdAt: '2026-12-14T14:08:00' }
    ],
    notices: [
      { type: 'critical', title: 'noticeUrgent', body: 'noticeUrgentBody', params: {id:'DM-238', percent:78, site:'East Shelter'}, time: [-12,'minute'], unread: true },
      { type: 'success', title: 'noticeAllocation', body: 'noticeAllocationBody', params: {quantity:48, unit:'BOX', site:'East Shelter'}, time: [-38,'minute'], unread: true },
      { type: 'info', title: 'noticeSync', body: 'noticeSyncBody', params: {depot:'North Depot', count:2}, time: [-1,'hour'], unread: true }
    ],
    allocations: [
      { id: 'AL-094', demand: 'DM-238', category: 'WATER', quantity: 48, unit: 'BOX', destination: 'East Shelter', status: 'IN_TRANSIT', updated: [-12,'minute'] },
      { id: 'AL-093', demand: 'DM-237', category: 'FOOD', quantity: 100, unit: 'PACK', destination: 'Harbour Relief Point', status: 'DELIVERED', updated: [-2,'hour'] },
      { id: 'AL-092', demand: 'DM-236', category: 'BLANKET', quantity: 70, unit: 'PIECE', destination: 'West Community Hub', status: 'DELIVERED', updated: [-1,'day'] }
    ]
  };
  state.supplies = structuredClone(seed.supplies); state.demands = structuredClone(seed.demands); state.notices = structuredClone(seed.notices); state.allocations = structuredClone(seed.allocations);

  const roles = {COORDINATOR:'roleCoordinator', SITE:'roleSite', PROVIDER:'roleProvider'};
  const navByRole = {
    COORDINATOR: [['overview','overview','i-grid'],['demands','demands','i-pin'],['recommendations','recommendations','i-spark'],['inventory','inventory','i-box'],['allocations','allocations','i-truck'],['notifications','notifications','i-bell'],['settings','settings','i-settings']],
    SITE: [['overview','siteOverview','i-grid'],['demands','siteDemands','i-pin'],['allocations','siteAllocations','i-truck'],['notifications','updates','i-bell'],['settings','settings','i-settings']],
    PROVIDER: [['overview','providerOverview','i-grid'],['inventory','providerInventory','i-box'],['allocations','allocations','i-truck'],['notifications','updates','i-bell'],['settings','settings','i-settings']]
  };

  function escapeHtml(value) { return String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
  function icon(name) { return `<svg class="icon" aria-hidden="true"><use href="#${name}"></use></svg>`; }
  function toast(title, message, type = '', params) {
    const node = document.createElement('div');
    node.className = `toast ${type}`;
    node.innerHTML = `<strong>${h(title)}</strong>${message ? `<span>${h(message,params)}</span>` : ''}`;
    $('#toast-region').append(node);
    setTimeout(() => node.remove(), 4200);
  }
  function setLoading(button, loading) {
    button.disabled = loading;
    button.querySelector('.spinner').hidden = !loading;
    button.querySelector('span:last-of-type').textContent = t(loading ? 'working' : 'enterWorkspace');
  }
  const roleMessage = () => roles[state.user?.role] || roles.COORDINATOR;
  function initials(name) { return (name || 'LH').split(/\s+/).map(x => x[0]).slice(0,2).join('').toUpperCase(); }
  function formatDate(value, short = false) {
    const date = new Date(String(value).slice(0,10) + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime())) return t('unknown');
    return new Intl.DateTimeFormat(locale(), {timeZone:'UTC', day:'numeric', month:'short', ...(short ? {} : {year:'numeric'})}).format(date);
  }
  function weekday(index, width = 'narrow') {
    return new Intl.DateTimeFormat(locale(), {timeZone:'UTC', weekday:width}).format(new Date(Date.UTC(2026,11,14+index)));
  }
  function relativeTime([value, unit]) {
    return value === 0 ? t('justNow') : new Intl.RelativeTimeFormat(locale(), {numeric:'auto'}).format(value, unit);
  }
  const statusLabel = code => label({IN_TRANSIT:'inTransit',DELIVERED:'delivered',PENDING:'pendingReview',CANCELLED:'cancelled'}, code);
  function categoryClass(category) { return String(category || '').toLowerCase().replace(/[^a-z]/g, ''); }
  function coverage(demand) { return Math.min(100, Math.round((demand.allocatedQuantity / demand.totalQuantity) * 100)); }
  function visibleSupplies() { if (state.user?.role === 'PROVIDER') return state.supplies.filter(s => s.organizationId === state.user.organizationId); return state.supplies; }
  function visibleDemands() { if (state.user?.role === 'SITE') return state.demands.filter(d => d.organization === 'East Shelter'); return state.demands; }

  async function api(path, options = {}) { const response = await fetch(`/api/${path}`, { credentials:'same-origin', headers:{'Content-Type':'application/json', ...(options.headers || {})}, ...options }); const raw = await response.text(); let data = null; try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; } if (!response.ok) { const error = new Error(data?.message || `Request failed (${response.status})`); error.status = response.status; throw error; } return data; }
  async function attemptLogin(username, password) { try { const identity = await api('auth/login', {method:'POST', body:JSON.stringify({username,password})}); return {...identity, demo:false}; } catch (error) { if ([400,401,403].includes(error.status)) throw error; const demoUsers = new Set(['provider','partner','coordinator','site']); if (!demoUsers.has(username)) throw Object.assign(new Error('Invalid demo user'), {messageKey:'invalidDemo'}); const role = username === 'site' ? 'SITE' : username === 'provider' || username === 'partner' ? 'PROVIDER' : 'COORDINATOR'; return {username, role, organizationId: role === 'SITE' ? 4 : role === 'PROVIDER' ? (username === 'partner' ? 2 : 1) : 3, demo:true}; } }

  function renderNav() { const nav = $('#main-nav'); nav.innerHTML = (navByRole[state.user.role] || navByRole.COORDINATOR).map(([page,label,ico]) => `<button class="nav-item ${state.page === page ? 'active' : ''}" data-page="${page}"${state.page === page ? ' aria-current="page"' : ''}>${icon(ico)}<span class="nav-label">${h(label)}</span>${page === 'notifications' && unreadCount() ? `<span class="nav-count">${number(unreadCount())}</span>` : ''}</button>`).join(''); $$('.nav-item', nav).forEach(button => button.addEventListener('click', () => { state.page = button.dataset.page; setNavOpen(false); renderNav(); renderPage(); $('#page-heading').focus({preventScroll:true}); })); }
  function renderChrome() {
    $('#user-name').textContent = userName();
    $('#user-role').textContent = t(roleMessage());
    $('.notification-count').textContent = number(unreadCount());
    $('.notification-count').classList.toggle('hidden', !unreadCount());
    $('#notification-button').setAttribute('aria-label', unreadCount() ? t('notificationsWithUnread',{count:number(unreadCount())}) : t('notifications'));
  }
  function renderShell() {
    $('#login-screen').classList.add('hidden');
    $('#workspace').classList.remove('hidden');
    $('#demo-banner').classList.toggle('hidden', !state.demo);
    $('#user-avatar').textContent = initials(state.user.username === 'coordinator' ? 'Liu Hongming' : state.user.username);
    renderChrome();
    renderNav();
    renderPage();
    hydrateSupplies();
  }
  async function hydrateSupplies() { if (state.demo) return; try { const activeUser = state.user; const rows = await api('supplies?availableOnly=false&limit=100&offset=0'); if (state.user !== activeUser) return; if (Array.isArray(rows)) { state.supplies = rows.map(row => ({...row, organization: row.organization || (row.organizationId === 1 ? 'North Depot' : row.organizationId === 2 ? 'South Depot' : 'Network depot')})); if (['overview','inventory','recommendations'].includes(state.page) && !$('#modal-root').open) renderPage(); } } catch { toast('previewInventory','previewInventoryBody','error'); } }
  function pageHeader(title, action = '') {
    return `<header class="page-heading"><h1 id="page-heading" tabindex="-1">${h(title)}</h1>${action}</header>`;
  }

  function pageName() {
    return (navByRole[state.user?.role] || navByRole.COORDINATOR).find(([page]) => page === state.page)?.[1] || state.page;
  }
  function statCard(value, label, ico, trend, tone = '') { return `<div class="stat-card"><div class="stat-icon ${tone}">${icon(ico)}</div><div class="stat-value">${value}</div><div class="stat-name">${h(label)}</div>${trend ? `<div class="stat-trend">${trend}</div>` : ''}</div>`; }
  function noticeBody({body, params}) {
    if (body === 'noticeUrgentBody') return h(body, {...params, percent:percent(params.percent), site:organizationName(params.site)});
    if (body === 'noticeAllocationBody') return h(body, {quantity:quantity(params.quantity,params.unit), site:organizationName(params.site)});
    return h(body, {depot:organizationName(params.depot), count:number(params.count)});
  }

  function renderOverview() {
    const supplies = visibleSupplies(); const demands = visibleDemands(); const open = demands.filter(d => d.totalQuantity > d.allocatedQuantity); const inventory = supplies.reduce((n,s) => n + s.remainingQuantity,0); const urgent = open.filter(d => d.urgency === 3);
    const depots = new Set(supplies.filter(s => s.remainingQuantity > 0).map(s => s.organizationId)).size;
    return pageHeader(pageName(), '<button class="primary-button" data-action="new-demand">'+icon('i-plus')+' '+h('newDemand')+'</button>') + `<div class="dashboard-grid">${statCard(number(open.length),'openRequests','i-pin',h('urgentToday',{count:number(urgent.length)}))}${statCard(number(inventory),'unitsReady','i-box',h('depotCountValue',{count:number(depots)}))} ${statCard(percent(78),'coverageWeek','i-spark',h('weekChange',{percent:percent(12)}))} ${statCard(number(unreadCount()),'needsAttention','i-bell','','warn')}</div><div class="columns-2"><section class="panel"><div class="panel-header"><div><h2 class="panel-title">${h('coordinationPulse')}</h2></div><button class="text-button" data-page-link="notifications">${h('viewAll')}</button></div><div class="activity-list">${state.notices.map((n,i)=>`<div class="activity-item"><div class="activity-marker ${n.type==='critical'?'warn':''}">${icon(n.type==='success'?'i-check':n.type==='critical'?'i-pin':'i-spark')}</div><div class="activity-copy"><strong>${h(n.title)}</strong><p>${noticeBody(n)}</p></div><div class="activity-time">${relativeTime(n.time)}</div></div>`).join('')}</div></section><section class="panel"><div class="panel-header"><div><h2 class="panel-title">${h('weeklyCoverage')}</h2></div><span class="status-pill success">+12%</span></div><div class="coverage-chart"><i class="chart-line one"></i><i class="chart-line two"></i><i class="chart-line three"></i>${[58,72,63,84,78,91,78].map((v,i)=>`<div class="bar-wrap"><div class="bar" style="height:${v}%"></div><span class="bar-label">${weekday(i)}</span></div>`).join('')}</div><div class="chart-caption">${h('chartBestDay',{day:weekday(5,'long'),rate:percent(91)})}</div></section></div>`;
  }
  function renderDemands() { const demands = visibleDemands(); return pageHeader(pageName(),'<button class="primary-button" data-action="new-demand">'+icon('i-plus')+' '+h('newDemand')+'</button>') + `<section class="panel"><div class="table-toolbar"><div class="search-wrap">${icon('i-search')}<input class="text-input" id="demand-search" placeholder="${h('searchDemands')}" aria-label="${h('searchDemands')}"></div><button class="filter-button" type="button">${icon('i-filter')} ${h('filters')}</button></div><div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">${h('request')}</th><th scope="col">${h('need')}</th><th scope="col">${h('urgency')}</th><th scope="col">${h('coverage')}</th><th scope="col">${h('state')}</th><th scope="col"><span class="sr-only">${h('actions')}</span></th></tr></thead><tbody id="demand-rows">${demands.map(d=>demandRow(d)).join('')}</tbody></table></div></section>`; }
  function demandRow(d) { const cover = coverage(d); return `<tr><td><div class="item-name" id="demand-${escapeHtml(d.id)}"><span class="item-swatch ${categoryClass(d.category)}"></span>${escapeHtml(d.id)}<span class="muted">· ${escapeHtml(organizationName(d.organization))}</span></div><small class="muted">${formatDate(d.createdAt.slice(0,10))} · ${escapeHtml(regionName(d.region))}</small></td><td>${escapeHtml(categoryName(d.category))}<br><span class="muted">${number(d.allocatedQuantity)} / ${escapeHtml(quantity(d.totalQuantity,d.unit))}</span></td><td><span class="status-pill ${d.urgency===3?'danger':d.urgency===2?'warning':''}">${h(urgencyKey(d.urgency))}</span></td><td><div class="mini-progress"><span style="width:${cover}%"></span></div><small class="muted">${percent(cover)}</small></td><td><span class="status-pill ${cover===100?'success':'warning'}">${h(cover===100?'covered':'demandOpen')}</span></td><td><button class="text-button" data-demand-id="${d.id}" aria-describedby="demand-${escapeHtml(d.id)}">${h('openDetails')}</button></td></tr>`; }
  function renderInventory() { const supplies = visibleSupplies(); return pageHeader(pageName(),'<button class="primary-button" data-action="new-supply">'+icon('i-plus')+' '+h('registerBatch')+'</button>') + `<section class="panel"><div class="table-toolbar"><div class="search-wrap">${icon('i-search')}<input class="text-input" id="inventory-search" placeholder="${h('searchInventory')}" aria-label="${h('searchInventory')}"></div><button class="filter-button" type="button">${icon('i-filter')} ${h('availableOnly')}</button></div><div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">${h('batch')}</th><th scope="col">${h('depot')}</th><th scope="col">${h('available')}</th><th scope="col">${h('expiry')}</th><th scope="col">${h('readiness')}</th><th scope="col"><span class="sr-only">${h('actions')}</span></th></tr></thead><tbody>${supplies.map(s=>`<tr><td><div class="item-name" id="supply-${escapeHtml(s.id)}"><span class="item-swatch ${categoryClass(s.category)}"></span>${escapeHtml(categoryName(s.category))}</div><small class="muted">#${escapeHtml(s.id)} · ${escapeHtml(unitName(s.unit))}</small></td><td>${escapeHtml(organizationName(s.organization))}<br><small class="muted">${escapeHtml(regionName(s.region))}</small></td><td><strong>${number(s.remainingQuantity)}</strong> <span class="muted">/ ${number(s.initialQuantity)}</span></td><td><span class="status-pill ${s.expiryDate <= '2026-12-20'?'warning':''}">${formatDate(s.expiryDate)}</span></td><td><div class="mini-progress"><span style="width:${Math.round(s.remainingQuantity/s.initialQuantity*100)}%"></span></div><small class="muted">${percent(Math.round(s.remainingQuantity/s.initialQuantity*100))}</small></td><td><button class="text-button" data-supply-id="${escapeHtml(s.id)}" aria-describedby="supply-${escapeHtml(s.id)}">${h('details')}</button></td></tr>`).join('')}</tbody></table></div></section>`; }
  const weightProfiles = {
    balanced: {label:'balanced', score:78, weights:[40,30,30], urgency:82, confirm:'confirmBalanced'},
    urgency: {label:'urgencyFirst', score:86, weights:[70,15,15], urgency:96, confirm:'confirmUrgency'}
  };

  function renderRecommendations() {
    const demand = state.demands.find(d => d.id === 'DM-238');
    const supply = state.supplies.find(s => s.id === 1042) || seed.supplies[0];
    const profile = weightProfiles[state.compareMode];
    const factors = [
      ['urgency', h('criticalLevel',{level:3}), profile.urgency],
      ['shelfLife', h('daysRemaining',{count:5}), 78],
      ['distance', h('distanceBreakdown',{count:6}), 64]
    ];
    return pageHeader(pageName()) + `
      <section class="panel match-panel" aria-labelledby="match-title">
        <header class="match-header">
          <div>
            <h2 id="match-title">${h('matchFor',{id:demand.id,category:categoryName(demand.category),site:organizationName(demand.organization)})}</h2>
            <p>${h('batchAtDepot',{depot:organizationName(supply.organization),id:supply.id})}</p>
          </div>
          <span class="status-pill danger">${h('urgent')}</span>
        </header>
        <dl class="match-summary">
          <div><dt>${h('recommended')}</dt><dd>${escapeHtml(quantity(48,supply.unit))}</dd></div>
          <div><dt>${h('available')}</dt><dd>${escapeHtml(quantity(supply.remainingQuantity,supply.unit))}</dd></div>
          <div><dt>${h('expiryDate')}</dt><dd><time datetime="${escapeHtml(supply.expiryDate)}">${formatDate(supply.expiryDate)}</time></dd></div>
        </dl>
        <fieldset class="weight-options">
          <legend>${h('weightPreset')}</legend>
          <div class="choice-grid">${Object.entries(weightProfiles).map(([value, choice]) => `
            <label class="choice-option">
              <input type="radio" name="weight-mode" value="${value}" ${state.compareMode === value ? 'checked' : ''}>
              <span>${h(choice.label)}</span><strong>${number(choice.score)}/100</strong>
            </label>`).join('')}</div>
        </fieldset>
        <table class="data-table factors-table">
          <caption>${h('explainScore')}</caption>
          <thead><tr><th scope="col">${h('factor')}</th><th scope="col">${h('score')}</th><th scope="col">${h('weight')}</th></tr></thead>
          <tbody>${factors.map(([name, detail, score], index) => `
            <tr><th scope="row"><strong>${h(name)}</strong><span>${detail}</span></th>
            <td>${number(score)}/100</td><td>${percent(profile.weights[index])}</td></tr>`).join('')}</tbody>
        </table>
        <div class="form-actions">
          <button type="button" class="secondary-button" data-action="dismiss-recommendation">${h('keepReviewing')}</button>
          <button type="button" class="primary-button" data-action="confirm-allocation">${h(profile.confirm)}</button>
        </div>
      </section>`;
  }
  function renderAllocations() { return pageHeader(pageName(),'<button class="primary-button" data-page-link="recommendations">'+icon('i-spark')+' '+h('openRecommendations')+'</button>') + `<section class="panel"><div class="table-toolbar"><div class="search-wrap">${icon('i-search')}<input class="text-input" placeholder="${h('searchAllocations')}" aria-label="${h('searchAllocations')}"></div><button class="filter-button" type="button">${icon('i-filter')} ${h('allStates')}</button></div><table class="data-table"><thead><tr><th scope="col">${h('allocation')}</th><th scope="col">${h('destination')}</th><th scope="col">${h('quantity')}</th><th scope="col">${h('status')}</th><th scope="col">${h('updated')}</th><th scope="col"><span class="sr-only">${h('actions')}</span></th></tr></thead><tbody>${state.allocations.map(a=>`<tr><td><div class="item-name" id="allocation-${escapeHtml(a.id)}">${a.id}</div><small class="muted">${a.demand} · ${escapeHtml(categoryName(a.category))}</small></td><td>${escapeHtml(organizationName(a.destination))}</td><td>${escapeHtml(quantity(a.quantity,a.unit))}</td><td><span class="status-pill ${a.status==='DELIVERED'?'success':a.status==='CANCELLED'?'danger':'warning'}">${statusLabel(a.status)}</span></td><td class="muted">${relativeTime(a.updated)}</td><td><button class="text-button" data-allocation-id="${a.id}" aria-describedby="allocation-${escapeHtml(a.id)}">${h('openDetails')}</button></td></tr>`).join('')}</tbody></table></section>`; }
  function renderNotifications() { return pageHeader(pageName(),`<button class="secondary-button" data-action="mark-read">${h('markAllRead')}</button>`) + `<div class="columns-2"><section class="panel"><div class="panel-header"><div><h2 class="panel-title">${h('unreadCount',{count:number(unreadCount())})}</h2></div></div><div class="notice-list">${state.notices.map(n=>`<article class="notice-card ${n.unread?'unread':''}"><div class="notice-icon">${icon(n.type==='success'?'i-check':n.type==='critical'?'i-pin':'i-spark')}</div><div><strong>${h(n.title)}</strong><p>${noticeBody(n)}</p><time>${relativeTime(n.time)}</time></div></article>`).join('')}</div></section><section class="panel"><h2 class="panel-title">${h('notificationPreferences')}</h2>${['urgentRequests','allocationStatus','inventoryAlerts'].map((key,i)=>`<label class="pref-row"><span><strong>${h(key)}</strong></span><input type="checkbox" ${i<2?'checked':''}><i class="switch" aria-hidden="true"></i></label>`).join('')}</section></div>`; }
  function renderSettings() {
    const options = [['en','en','English'], ['zh','zh-CN','简体中文']];
    return pageHeader('settings') + `
      <fieldset class="panel settings-panel">
        <legend>${h('language')}</legend>
        <div class="language-options">${options.map(([lang,locale,name]) => `
          <label class="choice-option">
            <input type="radio" name="language" data-language="${lang}" value="${lang}" ${state.language === lang ? 'checked' : ''}>
            <span lang="${locale}">${name}</span>
          </label>`).join('')}</div>
      </fieldset>`;
  }
  function renderPage() {
    const pages = {overview:renderOverview,demands:renderDemands,inventory:renderInventory,recommendations:renderRecommendations,allocations:renderAllocations,notifications:renderNotifications,settings:renderSettings};
    $('#page-content').innerHTML = (pages[state.page] || renderOverview)();
    bindPageActions();
  }
  function bindPageActions() { $$('[data-page-link]').forEach(el => el.addEventListener('click', () => { state.page = el.dataset.pageLink; renderNav(); renderPage(); })); $$('[data-action]').forEach(el => el.addEventListener('click', () => handleAction(el.dataset.action))); $$('.data-table [data-demand-id]').forEach(el => el.addEventListener('click', () => openDemand(el.dataset.demandId))); $$('.data-table [data-supply-id]').forEach(el => el.addEventListener('click', () => openSupply(el.dataset.supplyId))); $$('.data-table [data-allocation-id]').forEach(el => el.addEventListener('click', () => openAllocation(el.dataset.allocationId))); const search = $('#demand-search'); if (search) search.addEventListener('input', () => { const term = search.value.toLowerCase(); $$('#demand-rows tr').forEach(row => row.classList.toggle('hidden', !row.textContent.toLowerCase().includes(term))); }); }
  function openDemand(id) { const d = state.demands.find(x=>x.id===id); showModal(`<div class="modal-eyebrow">${h('requestRef',{id:d.id})}</div><h2>${h('demandDetailTitle',{category:categoryName(d.category),site:organizationName(d.organization)})}</h2><p class="muted">${escapeHtml(regionName(d.region))} · ${h('createdDate',{date:formatDate(d.createdAt)})}</p><div class="modal-stat-grid"><div><b>${number(d.totalQuantity-d.allocatedQuantity)}</b><span>${h('stillNeeded')}</span></div><div><b>${d.urgency}/3</b><span>${h('urgencyLevel')}</span></div><div><b>${percent(coverage(d))}</b><span>${h('coveredLabel')}</span></div></div><div class="modal-actions"><button class="secondary-button" data-close-modal>${h('close')}</button><button class="primary-button" data-action="recommend-from-modal">${h('findMatch')} ${icon('i-arrow')}</button></div>`); }
  function openSupply(id) { const s = state.supplies.find(x=>String(x.id)===String(id)); showModal(`<div class="modal-eyebrow">${h('batchRef',{id:s.id})}</div><h2>${escapeHtml(categoryName(s.category))}</h2><p class="muted">${escapeHtml(organizationName(s.organization))} · ${escapeHtml(regionName(s.region))}</p><div class="modal-stat-grid"><div><b>${number(s.remainingQuantity)}</b><span>${h('availableUnits')}</span></div><div><b>${percent(Math.round(s.remainingQuantity/s.initialQuantity*100))}</b><span>${h('remaining')}</span></div><div><b>${formatDate(s.expiryDate,true)}</b><span>${h('expiryDate')}</span></div></div><div class="modal-actions"><button class="primary-button" data-close-modal>${h('done')}</button></div>`); }
  function openAllocation(id) { const a = state.allocations.find(x=>x.id===id); showModal(`<div class="modal-eyebrow">${h('allocationRef',{id:a.id})}</div><h2>${h('allocationDetailTitle',{category:categoryName(a.category),site:organizationName(a.destination)})}</h2><p class="muted">${escapeHtml(quantity(a.quantity,a.unit))} · ${a.demand}</p><div class="allocation-stepper"><div class="step active"><span>✓</span>${h('confirmed')}</div><div class="step ${a.status!=='PENDING'?'active':''}"><span>${a.status==='PENDING'?'2':'✓'}</span>${h('inTransit')}</div><div class="step ${a.status==='DELIVERED'?'active':''}"><span>3</span>${h('delivered')}</div></div><div class="modal-actions"><button class="secondary-button" data-close-modal>${h('close')}</button><button class="primary-button" data-close-modal>${h('updateStatus')}</button></div>`); }
  function showModal(body) {
    const dialog = $('#modal-root');
    dialog.innerHTML = body;
    $('h2',dialog).id = 'modal-heading';
    dialog.showModal();
  }

  function closeModal() {
    const dialog = $('#modal-root');
    if (dialog.open) dialog.close();
  }

  $('#modal-root').addEventListener('click', event => {
    const dialog = event.currentTarget;
    const target = event.target;
    if (target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) closeModal();
    } else if (target.closest('[data-close-modal]')) {
      closeModal();
    } else {
      const action = target.closest('[data-action]')?.dataset.action;
      if (action) handleAction(action);
    }
  });

  function fieldError(id, key, params) {
    const input = document.getElementById(id);
    document.getElementById(input.getAttribute('aria-describedby')).textContent = t(key, params);
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  }

  function showForm(type) { const demand = type === 'demand'; showModal(`<h2>${h(demand?'newDemand':'registerBatch')}</h2><form id="modal-form" novalidate><label class="field-label" for="modal-category">${h('category')}</label><select class="select-input" id="modal-category" name="category"><option value="WATER">${h('water')}</option><option value="FOOD">${h('food')}</option><option value="BLANKET">${h('blanket')}</option></select><div class="form-grid"><div><label class="field-label" for="modal-quantity">${h('quantity')}</label><input class="text-input" id="modal-quantity" name="quantity" type="number" min="1" aria-describedby="modal-quantity-error" required><div class="field-error" id="modal-quantity-error" aria-live="polite"></div></div><div><label class="field-label" for="modal-region">${h('region')}</label><select class="select-input" id="modal-region" name="region">${Object.keys(regionKeys).map(code=>`<option value="${code}">${escapeHtml(regionName(code))}</option>`).join('')}</select></div></div>${demand?`<div><label class="field-label" for="modal-urgency">${h('urgency')}</label><select class="select-input" id="modal-urgency" name="urgency"><option value="3">${h('urgent')}</option><option value="2">${h('high')}</option><option value="1">${h('standard')}</option></select></div>`:`<label class="field-label" for="modal-expiryDate">${h('expiryDate')}</label><input class="text-input" id="modal-expiryDate" name="expiryDate" type="date" min="${today}" max="9999-12-31" aria-describedby="modal-expiryDate-error" required><div class="field-error" id="modal-expiryDate-error" aria-live="polite"></div>`}<div class="modal-actions"><button type="button" class="secondary-button" data-close-modal>${h('cancel')}</button><button class="primary-button" type="submit">${h('save')} ${icon('i-arrow')}</button></div></form>`); $('#modal-form').addEventListener('submit', e => { e.preventDefault(); const data = Object.fromEntries(new FormData(e.target)); for (const input of $$('[aria-invalid="true"]',e.target)) { input.removeAttribute('aria-invalid'); document.getElementById(input.getAttribute('aria-describedby')).textContent = ''; } if (!Number.isInteger(Number(data.quantity)) || Number(data.quantity) < 1) { return fieldError('modal-quantity','invalidQuantity'); } if (!demand && (!data.expiryDate || data.expiryDate < today || $('#modal-expiryDate').validity.badInput || $('#modal-expiryDate').validity.rangeOverflow)) { return fieldError('modal-expiryDate','invalidExpiry',{date:formatDate(today)}); } if (demand) { state.demands.unshift({id:`DM-${240 + state.demands.length}`,organization:'East Shelter',category:data.category,unit:data.category==='WATER'?'BOX':data.category==='FOOD'?'PACK':'PIECE',totalQuantity:Number(data.quantity),allocatedQuantity:0,urgency:Number(data.urgency),region:data.region,createdAt:new Date().toISOString()}); closeModal(); toast('needLogged'); state.page='demands'; renderNav(); renderPage(); } else { const unit = data.category==='WATER'?'BOX':data.category==='FOOD'?'PACK':'PIECE'; state.supplies.unshift({id:1043+state.supplies.length,organizationId:state.user.organizationId || 1,organization:state.user.username==='partner'?'South Depot':'North Depot',category:data.category,unit,region:data.region,initialQuantity:Number(data.quantity),remainingQuantity:Number(data.quantity),expiryDate:data.expiryDate}); closeModal(); toast('batchRegistered'); state.page='inventory'; renderNav(); renderPage(); } }); }
  function handleAction(action) { if (action === 'new-demand') showForm('demand'); if (action === 'new-supply') showForm('supply'); if (action === 'confirm-allocation') { closeModal(); const d = state.demands.find(x=>x.id==='DM-238'); d.allocatedQuantity += 48; const s=state.supplies.find(x=>x.id===1042) || (state.demo ? null : structuredClone(seed.supplies[0])); if (s && state.supplies.includes(s)) s.remainingQuantity -= 48; state.allocations.unshift({id:'AL-095',demand:d.id,category:d.category,quantity:48,unit:d.unit,destination:d.organization,status:'PENDING',updated:[0,'minute']}); toast('allocationReady','allocationReadyBody','',{quantity:quantity(48,d.unit)}); state.page='allocations'; renderNav(); renderPage(); } if (action === 'dismiss-recommendation') toast('keptForReview','keptForReviewBody'); if (action === 'mark-read') { state.notices.forEach(n=>n.unread=false); toast('allRead'); renderChrome(); renderNav(); renderPage(); } if (action === 'recommend-from-modal') { closeModal(); state.page='recommendations'; renderNav(); renderPage(); } }

  $('#login-form').addEventListener('submit', async event => {
    event.preventDefault();
    const username = $('#username').value.trim().toLowerCase();
    const password = $('#password').value;
    for (const id of ['username','password']) {
      document.getElementById(id).removeAttribute('aria-invalid');
      document.getElementById(id + '-error').textContent = '';
    }
    if (!username) return fieldError('username','missingUsername');
    if (!password) return fieldError('password','missingPassword');
    const button = $('#login-button');
    if (button.disabled) return;
    setLoading(button,true);
    try {
      state.user = await attemptLogin(username,password);
      state.demo = state.user.demo;
      renderShell();
      $('#page-heading').focus({preventScroll:true});
    } catch (error) {
      const key = error.messageKey || ([401,403].includes(error.status) ? 'invalidCredentials' : error.status === 400 ? 'invalidLoginInput' : 'loginUnavailable');
      fieldError('password',key);
    } finally { setLoading(button,false); }
  });
  $$('.demo-grid button').forEach(button => button.addEventListener('click', () => { $('#username').value = button.dataset.demoUser; $('#password').value = 'demo-preview'; $('#login-form').requestSubmit(); }));
  $('.password-toggle').addEventListener('click', () => { const input = $('#password'); input.type = input.type === 'password' ? 'text' : 'password'; updatePasswordToggle(); });
  function setNavOpen(open) {
    const button = $('#mobile-menu');
    $('.sidebar').classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', t(open ? 'closeNavigation' : 'openNavigation'));
  }
  $('#mobile-menu').addEventListener('click', () => {
    const open = $('#mobile-menu').getAttribute('aria-expanded') !== 'true';
    setNavOpen(open);
    if (open) ($('#main-nav [aria-current="page"]') || $('#main-nav button'))?.focus();
  });
  $('.sidebar').addEventListener('keydown', event => {
    if (event.key === 'Escape' && $('#mobile-menu').getAttribute('aria-expanded') === 'true') {
      setNavOpen(false);
      $('#mobile-menu').focus();
    }
  });
  $('#refresh-button').addEventListener('click', () => { toast('refreshed'); renderPage(); });
  $('#notification-button').addEventListener('click', () => { state.page='notifications'; renderNav(); renderPage(); setNavOpen(false); $('#page-heading').focus({preventScroll:true}); });
  $('#page-content').addEventListener('change', event => {
    const {name, value} = event.target;
    if (name === 'language') setLanguage(value);
    if (name === 'weight-mode' && Object.hasOwn(weightProfiles,value)) {
      state.compareMode = value;
      renderPage();
      $(`input[name="weight-mode"][value="${value}"]`).focus({preventScroll:true});
    }
  });
  $('#user-menu').addEventListener('click', () => { showModal(`<h2>${h('account')}</h2><p class="muted">${escapeHtml(state.user.username)} · ${h(roleMessage())}</p><div class="modal-actions"><button class="secondary-button" data-close-modal>${h('stayHere')}</button><button class="primary-button" data-action="logout">${h('signOut')} ${icon('i-logout')}</button></div>`); $('#modal-root [data-action="logout"]').addEventListener('click', async () => { try { await api('auth/logout',{method:'POST'}); } catch {} closeModal(); state.user=null; state.demo=false; $('#workspace').classList.add('hidden'); $('#login-screen').classList.remove('hidden'); setNavOpen(false); state.page='overview'; $('#login-form').reset(); $('#username').focus(); $('#password').type = 'password'; updatePasswordToggle(); toast('signedOut'); }); });
  renderLanguage();
})();
