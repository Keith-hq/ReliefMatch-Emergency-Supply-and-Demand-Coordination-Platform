(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const shanghaiDate = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Shanghai'});
  const today = () => state.businessDate || shanghaiDate.format(new Date());
  const available = batch => batch.remainingQuantity > 0 && batch.expiryDate >= today();
  const languageKey = 'reliefmatch-language';
  const tokenKey = 'reliefmatch-access-token';
  function readLanguage() {
    try { return localStorage.getItem(languageKey) === 'zh' ? 'zh' : 'en'; }
    catch { return 'en'; }
  }
  const state = { user: null, page: 'overview', demo: false, language: readLanguage(), accessToken: readToken(), supplies: [], demands: [], notices: [], allocations: [], comparison: null, recommendationLoading: false, compareMode: 'balanced', loading: false };

  const t = (key, params) => ReliefMatchI18n.translate(state.language, key, params);
  const h = (key, params) => escapeHtml(t(key, params));
  const locale = () => state.language === 'zh' ? 'zh-CN' : 'en-GB';
  const categoryKeys = { WATER:'water', FOOD:'food', BLANKET:'blanket' };
  const regionKeys = { NORTH:'north', SOUTH:'south', EAST:'east', WEST:'west', CENTRAL:'central', R1:'regionR1', R2:'regionR2' };
  const unitKeys = { BOX:['boxUnit','oneBox','boxQuantity'], PACK:['packUnit','onePack','packQuantity'], PIECE:['pieceUnit','onePiece','pieceQuantity'] };
  const orgKeys = new Map([
    ['North Depot','northDepot'], ['South Depot','southDepot'], ['Network depot','networkDepot'],
    ['East Shelter','eastShelter'], ['Harbour Relief Point','harbourPoint'], ['West Community Hub','westHub'],
    ['shelter-01','demoShelter'], ['supplier-01','demoSupplier']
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
  const userName = () => state.user.username;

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
  function readToken() { try { return sessionStorage.getItem(tokenKey) || ''; } catch { return ''; } }
  function formatDate(value, short = false) {
    const date = new Date(String(value).slice(0,10) + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime())) return t('unknown');
    return new Intl.DateTimeFormat(locale(), {timeZone:'UTC', day:'numeric', month:'short', ...(short ? {} : {year:'numeric'})}).format(date);
  }
  function relativeTime(value) {
    if (Array.isArray(value)) return value[0] === 0 ? t('justNow') : new Intl.RelativeTimeFormat(locale(), {numeric:'auto'}).format(value[0], value[1]);
    const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
    if (!Number.isFinite(elapsed)) return t('unknown');
    const [amount,unit] = elapsed < 3600000 ? [Math.floor(elapsed/60000),'minute'] : elapsed < 86400000 ? [Math.floor(elapsed/3600000),'hour'] : [Math.floor(elapsed/86400000),'day'];
    return amount === 0 ? t('justNow') : new Intl.RelativeTimeFormat(locale(), {numeric:'auto'}).format(-amount,unit);
  }
  const statusLabel = code => label({IN_TRANSIT:'inTransit',DELIVERED:'delivered',PENDING:'pendingReview',PENDING_DELIVERY:'pendingReview',CANCELLED:'cancelled'}, code);
  function categoryClass(category) { return String(category || '').toLowerCase().replace(/[^a-z]/g, ''); }
  function coverage(demand) { return Math.min(100, Math.round((demand.allocatedQuantity / demand.totalQuantity) * 100)); }
  function visibleSupplies() { if (state.user?.role === 'PROVIDER') return state.supplies.filter(s => s.organizationId === state.user.organizationId); return state.supplies; }
  function visibleDemands() { if (state.user?.role === 'SITE') return state.demands.filter(d => d.organization === state.user.organizationId); return state.demands; }

  async function api(path, options = {}) {
    const headers = {'Content-Type':'application/json', ...(options.headers || {})};
    if (state.accessToken) headers.Authorization = `Bearer ${state.accessToken}`;
    const response = await fetch(`/reliefmatch/api/${path}`, {credentials:'same-origin', ...options, headers});
    const raw = await response.text();
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
    if (!response.ok) {
      const error = new Error(data?.message || `Request failed (${response.status})`);
      error.status = response.status;
      error.code = data?.code;
      if (response.status === 401 && state.user) expireSession();
      throw error;
    }
    return data;
  }
  function normalizeRole(role) { return ({SHELTER:'SITE',SUPPLIER:'PROVIDER'})[role] || role; }
  function expireSession() {
    closeModal();
    state.page = 'overview';
    state.user = null;
    state.accessToken = '';
    state.supplies = [];
    state.demands = [];
    state.allocations = [];
    state.notices = [];
    state.comparison = null;
    try { sessionStorage.removeItem(tokenKey); } catch { /* The session is still cleared in memory. */ }
    $('#workspace').classList.add('hidden');
    $('#login-screen').classList.remove('hidden');
    $('#login-form').reset();
    setNavOpen(false);
    toast('sessionExpired');
  }
  async function attemptLogin(username, password) {
    const result = await api('auth/login', {method:'POST', body:JSON.stringify({username,password})});
    if (!result?.accessToken || !result.user) throw new Error('Invalid login response');
    state.accessToken = result.accessToken;
    try { sessionStorage.setItem(tokenKey, state.accessToken); } catch { /* Keep this session active in memory. */ }
    return {...result.user, role:normalizeRole(result.user.role), demo:false};
  }

  const mapDemand = row => ({...row, organization:row.organizationId, totalQuantity:row.quantity, allocatedQuantity:row.allocated, createdAt:row.createdAt});
  const mapSupply = row => ({...row, organization:row.organizationId});
  function mapAllocation(row) {
    const demand = state.demands.find(item => item.id === row.demandId);
    const supply = state.supplies.find(item => item.id === row.supplyBatchId);
    return {...row, demand:row.demandId, status:row.status === 'PENDING_DELIVERY' ? 'PENDING' : row.status, category:demand?.category || supply?.category || 'UNKNOWN', unit:demand?.unit || supply?.unit || 'UNKNOWN', destination:demand?.organization || state.user?.organizationId, updated:row.createdAt};
  }
  const unitByCategory = {WATER:'BOX',FOOD:'PACK',BLANKET:'PIECE'};
  const mapNotice = row => ({...row, unread:!row.readAt, type:row.status === 'DELIVERED' ? 'success' : row.status === 'CANCELLED' ? 'critical' : 'info', title:row.status === 'DELIVERED' ? 'noticeDelivered' : row.status === 'CANCELLED' ? 'noticeCancelled' : row.status === 'IN_TRANSIT' ? 'noticeInTransit' : 'noticeAllocation', body:'noticeStatusBody', time:row.occurredAt});

  async function refreshWorkspace() {
    const user = state.user;
    if (!user) return;
    const results = await Promise.allSettled([
      api('demands'), api('supplies'), api('allocations'), api('notifications'), api('health/ready')
    ]);
    if (state.user !== user) return;
    state.businessDate = results[4].value?.businessDate;
    const failures = [];
    const accept = (index, transform, target) => {
      const result = results[index];
      if (result.status === 'fulfilled' && Array.isArray(result.value)) state[target] = result.value.map(transform);
      else failures.push(result.status === 'rejected' ? result.reason : new Error(`Invalid ${target} response`));
    };
    accept(0,mapDemand,'demands');
    accept(1,mapSupply,'supplies');
    accept(2,row=>row,'allocations');
    accept(3,mapNotice,'notices');
    state.allocations = state.allocations.map(mapAllocation);
    renderChrome();
    renderNav();
    renderPage();
    if (failures.length) toast('dataLoadFailed','dataLoadFailedBody','error');
    return failures.length === 0;
  }

  function renderNav() { const nav = $('#main-nav'); nav.innerHTML = (navByRole[state.user.role] || navByRole.COORDINATOR).map(([page,label,ico]) => `<button class="nav-item ${state.page === page ? 'active' : ''}" data-page="${page}"${state.page === page ? ' aria-current="page"' : ''}>${icon(ico)}<span class="nav-label">${h(label)}</span>${page === 'notifications' && unreadCount() ? `<span class="nav-count">${number(unreadCount())}</span>` : ''}</button>`).join(''); $$('.nav-item', nav).forEach(button => button.addEventListener('click', () => { state.page = button.dataset.page; setNavOpen(false); renderNav(); renderPage(); $('#page-heading').focus({preventScroll:true}); if (state.page === 'recommendations') refreshRecommendations();
      if (state.page === 'notifications') refreshWorkspace();
    })); }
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
    $('#user-avatar').textContent = initials(userName());
    renderChrome();
    renderNav();
    renderPage();
    refreshWorkspace();
  }
  async function restoreSession() {
    if (!state.accessToken) return;
    try {
      const identity = await api('auth/me');
      if (!identity?.username || !identity.role) throw new Error('Invalid session response');
      state.user = {...identity, role:normalizeRole(identity.role), demo:false};
      state.demo = false;
      renderShell();
    } catch (error) {
      if (error.status === 401) {
        state.accessToken = '';
        try { sessionStorage.removeItem(tokenKey); } catch { /* The expired token is cleared in memory. */ }
      } else {
        toast('loginUnavailable');
      }
    }
  }
  function pageHeader(title, action = '') {
    return `<header class="page-heading"><h1 id="page-heading" tabindex="-1">${h(title)}</h1>${action}</header>`;
  }

  function pageName() {
    return (navByRole[state.user?.role] || navByRole.COORDINATOR).find(([page]) => page === state.page)?.[1] || state.page;
  }
  function statCard(value, label, ico, trend, tone = '') { return `<div class="stat-card"><div class="stat-icon ${tone}">${icon(ico)}</div><div class="stat-value">${value}</div><div class="stat-name">${h(label)}</div>${trend ? `<div class="stat-trend">${trend}</div>` : ''}</div>`; }
  function noticeBody({body, params, category, quantity:count, status}) {
    if (body === 'noticeUrgentBody') return h(body, {...params, percent:percent(params.percent), site:organizationName(params.site)});
    if (body === 'noticeAllocationBody') return h(body, {quantity:quantity(params.quantity,params.unit), site:organizationName(params.site)});
    if (body === 'noticeStatusBody') return h(body, {category:categoryName(category),quantity:quantity(count,unitByCategory[category]),status:statusLabel(status)});
    return h(body, {depot:organizationName(params.depot), count:number(params.count)});
  }

  function renderOverview() {
    const supplies = visibleSupplies().filter(available);
    const demands = visibleDemands();
    const open = demands.filter(d => d.totalQuantity > d.allocatedQuantity);
    const inventory = supplies.reduce((total,supply) => total + supply.remainingQuantity,0);
    const urgent = open.filter(demand => demand.urgency === 3);
    const depots = new Set(supplies.filter(supply => supply.remainingQuantity > 0).map(supply => supply.organizationId)).size;
    const requested = demands.reduce((total,demand) => total + demand.totalQuantity,0);
    const allocated = demands.reduce((total,demand) => total + demand.allocatedQuantity,0);
    const coverageRate = requested ? Math.round(allocated / requested * 100) : 0;
    const categoryTotals = Object.keys(categoryKeys).map(category => ({
      category,
      available:supplies.filter(supply => supply.category === category).reduce((total,supply) => total + supply.remainingQuantity,0)
    }));
    const maxCategoryQuantity = Math.max(1,...categoryTotals.map(item=>item.available));
    const primaryAction = state.user.role === 'PROVIDER'
      ? `<button class="primary-button" data-action="new-supply">${icon('i-plus')} ${h('registerBatch')}</button>`
      : `<button class="primary-button" data-action="new-demand">${icon('i-plus')} ${h('newDemand')}</button>`;
    return pageHeader(pageName(),primaryAction) + `<div class="dashboard-grid">${statCard(number(open.length),'openRequests','i-pin',h('urgentOpen',{count:number(urgent.length)}))}${statCard(number(inventory),'unitsReady','i-box',h('depotCountValue',{count:number(depots)}))}${statCard(percent(coverageRate),'overallCoverage','i-spark')}${statCard(number(unreadCount()),'needsAttention','i-bell','','warn')}</div><div class="columns-2"><section class="panel"><div class="panel-header"><div><h2 class="panel-title">${h('coordinationPulse')}</h2></div><button class="text-button" data-page-link="notifications">${h('viewAll')}</button></div><div class="activity-list">${state.notices.map(n=>`<div class="activity-item"><div class="activity-marker ${n.type==='critical'?'warn':''}">${icon(n.type==='success'?'i-check':n.type==='critical'?'i-pin':'i-spark')}</div><div class="activity-copy"><strong>${h(n.title)}</strong><p>${noticeBody(n)}</p></div><div class="activity-time">${relativeTime(n.time)}</div></div>`).join('')}</div></section><section class="panel"><div class="panel-header"><h2 class="panel-title">${h('inventoryByCategory')}</h2></div><div class="category-bars">${categoryTotals.map(item=>`<div class="category-bar-row"><span>${escapeHtml(categoryName(item.category))}</span><div class="mini-progress"><span class="${categoryClass(item.category)}" style="width:${item.available/maxCategoryQuantity*100}%"></span></div><strong>${number(item.available)}</strong></div>`).join('')}</div></section></div>`;
  }
  function renderDemands() { const demands = visibleDemands(); return pageHeader(pageName(),'<button class="primary-button" data-action="new-demand">'+icon('i-plus')+' '+h('newDemand')+'</button>') + `<section class="panel"><div class="table-toolbar"><div class="search-wrap">${icon('i-search')}<input class="text-input" id="demand-search" placeholder="${h('searchDemands')}" aria-label="${h('searchDemands')}"></div><select class="select-input compact" data-filter aria-label="${h('urgency')}"><option value="">${h('allPriorities')}</option>${[3,2,1].map(n=>`<option value="${n}">${h(urgencyKey(n))}</option>`).join('')}</select></div><div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">${h('request')}</th><th scope="col">${h('need')}</th><th scope="col">${h('urgency')}</th><th scope="col">${h('coverage')}</th><th scope="col">${h('state')}</th><th scope="col"><span class="sr-only">${h('actions')}</span></th></tr></thead><tbody id="demand-rows">${demands.map(d=>demandRow(d)).join('')}</tbody></table></div></section>`; }
  function demandRow(d) { const cover = coverage(d); return `<tr data-value="${d.urgency}"><td><div class="item-name" id="demand-${escapeHtml(d.id)}"><span class="item-swatch ${categoryClass(d.category)}"></span>${escapeHtml(d.id)}<span class="muted">· ${escapeHtml(organizationName(d.organization))}</span></div><small class="muted">${formatDate(d.createdAt.slice(0,10))} · ${escapeHtml(regionName(d.region))}</small></td><td>${escapeHtml(categoryName(d.category))}<br><span class="muted">${number(d.allocatedQuantity)} / ${escapeHtml(quantity(d.totalQuantity,d.unit))}</span></td><td><span class="status-pill ${d.urgency===3?'danger':d.urgency===2?'warning':''}">${h(urgencyKey(d.urgency))}</span></td><td><div class="mini-progress"><span style="width:${cover}%"></span></div><small class="muted">${percent(cover)}</small></td><td><span class="status-pill ${cover===100?'success':'warning'}">${h(cover===100?'covered':'demandOpen')}</span></td><td><button class="text-button" data-demand-id="${d.id}" aria-describedby="demand-${escapeHtml(d.id)}">${h('openDetails')}</button></td></tr>`; }
  function renderInventory() { const supplies = visibleSupplies(); return pageHeader(pageName(),state.user.role==='PROVIDER'?'<button class="primary-button" data-action="new-supply">'+icon('i-plus')+' '+h('registerBatch')+'</button>':'') + `<section class="panel"><div class="table-toolbar"><div class="search-wrap">${icon('i-search')}<input class="text-input" id="inventory-search" placeholder="${h('searchInventory')}" aria-label="${h('searchInventory')}"></div><label class="filter-button"><input type="checkbox" data-filter value="available"> ${h('availableOnly')}</label></div><div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">${h('batch')}</th><th scope="col">${h('depot')}</th><th scope="col">${h('available')}</th><th scope="col">${h('expiry')}</th><th scope="col">${h('readiness')}</th><th scope="col"><span class="sr-only">${h('actions')}</span></th></tr></thead><tbody>${supplies.map(s=>`<tr data-value="${available(s)?'available':''}"><td><div class="item-name" id="supply-${escapeHtml(s.id)}"><span class="item-swatch ${categoryClass(s.category)}"></span>${escapeHtml(categoryName(s.category))}</div><small class="muted">#${escapeHtml(s.id)} · ${escapeHtml(unitName(s.unit))}</small></td><td>${escapeHtml(organizationName(s.organization))}<br><small class="muted">${escapeHtml(regionName(s.region))}</small></td><td><strong>${number(s.remainingQuantity)}</strong> <span class="muted">/ ${number(s.initialQuantity)}</span></td><td><span class="status-pill ${s.expiryDate < today()?'warning':''}">${formatDate(s.expiryDate)}</span></td><td><div class="mini-progress"><span style="width:${Math.round(s.remainingQuantity/s.initialQuantity*100)}%"></span></div><small class="muted">${percent(Math.round(s.remainingQuantity/s.initialQuantity*100))}</small></td><td><button class="text-button" data-supply-id="${escapeHtml(s.id)}" aria-describedby="supply-${escapeHtml(s.id)}">${h('details')}</button></td></tr>`).join('')}</tbody></table></div></section>`; }
  function renderRecommendations() {
    const result = state.comparison?.[state.compareMode === 'balanced' ? 'balanced' : 'urgencyFirst'];
    const options = [['balanced','balanced'],['urgency','urgencyFirst']];
    const choices = `<fieldset class="weight-options"><legend>${h('weightPreset')}</legend><div class="choice-grid">${options.map(([value,key])=>`<label class="choice-option"><input type="radio" name="weight-mode" value="${value}" ${state.compareMode === value ? 'checked' : ''}><span>${h(key)}</span></label>`).join('')}</div></fieldset>`;
    if (!result) return pageHeader(pageName()) + `<section class="panel">${choices}<p class="muted">${h(state.recommendationLoading ? 'loading' : 'recommendationUnavailable')}</p></section>`;
    const stats = result.categoryStats.map(item=>`<div class="stat-card"><div class="stat-value">${number(item.suggestedQuantity)} / ${number(item.suggestedQuantity + item.unmetQuantity)}</div><div class="stat-name">${h('categoryCoverage',{category:categoryName(item.category),unit:unitName(item.unit)})}</div><div class="stat-trend">${h('weightedCoverage',{score:number(item.weightedCoverageScore)})}</div></div>`).join('');
    const rows = result.suggestions.map(item=>`<article class="panel match-panel"><header class="match-header"><div><h2>${h('matchFor',{id:item.demandId,category:categoryName(state.demands.find(d=>d.id===item.demandId)?.category || 'UNKNOWN'),site:organizationName(state.demands.find(d=>d.id===item.demandId)?.organization || '')})}</h2><p>${h('batchAtDepot',{depot:organizationName(state.supplies.find(s=>s.id===item.supplyBatchId)?.organization || ''),id:item.supplyBatchId})}</p></div><span class="status-pill success">${h('recommended')}</span></header><dl class="match-summary"><div><dt>${h('recommended')}</dt><dd>${number(item.quantity)}</dd></div><div><dt>${h('score')}</dt><dd>${Number(item.score.total).toLocaleString(locale(), {maximumFractionDigits:2})}</dd></div><div><dt>${h('factor')}</dt><dd>${number(item.score.urgency)} · ${number(item.score.expiry)} · ${number(item.score.distance)}</dd></div></dl><div class="form-actions"><button type="button" class="primary-button" data-action="confirm-allocation" data-demand-id="${escapeHtml(item.demandId)}" data-supply-id="${escapeHtml(item.supplyBatchId)}" data-quantity="${item.quantity}">${h(state.compareMode === 'balanced' ? 'confirmBalanced' : 'confirmUrgency')}</button></div></article>`).join('');
    return pageHeader(pageName()) + choices + `<div class="dashboard-grid">${stats || `<div class="panel">${h('noRecommendations')}</div>`}</div><section class="recommendation-layout">${rows || `<div class="panel">${h('noRecommendations')}</div>`}</section>`;
  }
  async function refreshRecommendations() {
    const user = state.user;
    if (!user || user.role !== 'COORDINATOR' || state.recommendationLoading) return;
    state.comparison = null;
    state.recommendationLoading = true;
    if (state.page === 'recommendations') renderPage();
    try {
      const comparison = await api('recommendations/compare',{method:'POST',body:'{}'});
      if (state.user === user) state.comparison = comparison;
    } catch { if (state.user === user && state.page === 'recommendations') toast('recommendationUnavailable'); }
    finally { state.recommendationLoading = false; if (state.user === user && state.page === 'recommendations') renderPage(); }
  }
  function renderAllocations() { return pageHeader(pageName(),state.user.role==='COORDINATOR'?'<button class="primary-button" data-page-link="recommendations">'+icon('i-spark')+' '+h('openRecommendations')+'</button>':'') + `<section class="panel"><div class="table-toolbar"><div class="search-wrap">${icon('i-search')}<input class="text-input" placeholder="${h('searchAllocations')}" aria-label="${h('searchAllocations')}"></div><select class="select-input compact" data-filter aria-label="${h('status')}"><option value="">${h('allStates')}</option>${['PENDING','IN_TRANSIT','DELIVERED','CANCELLED'].map(status=>`<option value="${status}">${statusLabel(status)}</option>`).join('')}</select></div><div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">${h('allocation')}</th><th scope="col">${h('destination')}</th><th scope="col">${h('quantity')}</th><th scope="col">${h('status')}</th><th scope="col">${h('updated')}</th><th scope="col"><span class="sr-only">${h('actions')}</span></th></tr></thead><tbody>${state.allocations.map(a=>`<tr data-value="${escapeHtml(a.status)}"><td><div class="item-name" id="allocation-${escapeHtml(a.id)}">${escapeHtml(a.id)}</div><small class="muted">${escapeHtml(a.demand)} · ${escapeHtml(categoryName(a.category))}</small></td><td>${escapeHtml(organizationName(a.destination))}</td><td>${escapeHtml(quantity(a.quantity,a.unit))}</td><td><span class="status-pill ${a.status==='DELIVERED'?'success':a.status==='CANCELLED'?'danger':'warning'}">${statusLabel(a.status)}</span></td><td class="muted">${relativeTime(a.updated)}</td><td><button class="text-button" data-allocation-id="${escapeHtml(a.id)}" aria-describedby="allocation-${escapeHtml(a.id)}">${h('openDetails')}</button>${state.user.role==='COORDINATOR'&&['PENDING','IN_TRANSIT'].includes(a.status)?` <select class="select-input compact" data-status-for="${escapeHtml(a.id)}" aria-label="${h('updateStatus')}"><option value="${a.status==='PENDING'?'IN_TRANSIT':'DELIVERED'}">${h(a.status==='PENDING'?'inTransit':'delivered')}</option><option value="CANCELLED">${h('cancel')}</option></select><button class="text-button" data-update-allocation="${escapeHtml(a.id)}">${h('save')}</button>`:''}</td></tr>`).join('')}</tbody></table></div></section>`; }
  function renderNotifications() { return pageHeader(pageName(),`<button class="secondary-button" data-action="mark-read" ${unreadCount()?'':'disabled'}>${h('markAllRead')}</button>`) + `<section class="panel"><div class="panel-header"><h2 class="panel-title">${h('unreadCount',{count:number(unreadCount())})}</h2></div><div class="notice-list">${state.notices.map(n=>`<article class="notice-card ${n.unread?'unread':''}"><div class="notice-icon">${icon(n.type==='success'?'i-check':n.type==='critical'?'i-pin':'i-spark')}</div><div><strong>${h(n.title)}</strong><p>${noticeBody(n)}</p><time>${relativeTime(n.time)}</time>${n.unread?`<button class="text-button" data-read-notice="${n.id}">${h('markRead')}</button>`:''}</div></article>`).join('')}</div></section>`; }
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
  function bindPageActions() {
    $$('[data-page-link]').forEach(el => el.addEventListener('click', () => { state.page = el.dataset.pageLink; renderNav(); renderPage(); if (state.page === 'recommendations') refreshRecommendations(); }));
    $$('[data-action]', $('#page-content')).forEach(el => el.addEventListener('click', () => handleAction(el.dataset.action,el)));
    $$('.data-table [data-demand-id]').forEach(el => el.addEventListener('click', () => openDemand(el.dataset.demandId)));
    $$('.data-table [data-supply-id]').forEach(el => el.addEventListener('click', () => openSupply(el.dataset.supplyId)));
    $$('.data-table [data-allocation-id]').forEach(el => el.addEventListener('click', () => openAllocation(el.dataset.allocationId)));
    $$('[data-update-allocation]').forEach(button => button.addEventListener('click', () => updateAllocation(button.dataset.updateAllocation)));
    $$('[data-read-notice]').forEach(button => button.addEventListener('click', () => markNoticeRead(button.dataset.readNotice)));
    const search = $('.table-toolbar input.text-input');
    const filter = $('.table-toolbar [data-filter]');
    if (search && filter) {
      const update = () => {
        const term = search.value.trim().toLowerCase();
        const choice = filter.type === 'checkbox' && !filter.checked ? '' : filter.value;
        $$('.data-table tbody tr').forEach(row => {
          const matches = row.textContent.toLowerCase().includes(term) && (!choice || row.dataset.value === choice);
          row.classList.toggle('hidden', !matches);
        });
      };
      search.addEventListener('input', update);
      filter.addEventListener('change', update);
    }
  }
  async function updateAllocation(id, requestedStatus) {
    const status = requestedStatus || $(`[data-status-for="${CSS.escape(id)}"]`)?.value;
    if (!status) return;
    try { await api(`allocations/${encodeURIComponent(id)}/status`,{method:'PATCH',body:JSON.stringify({status})}); closeModal(); await refreshWorkspace(); }
    catch { if (state.user) toast('saveFailed','operationFailedBody','error'); }
  }
  async function markNoticeRead(id) {
    try { await api(`notifications/${encodeURIComponent(id)}/read`,{method:'PATCH'}); await refreshWorkspace(); }
    catch { toast('saveFailed','operationFailedBody','error'); }
  }
  function openDemand(id) { const d = state.demands.find(x=>x.id===id); showModal(`<div class="modal-eyebrow">${h('requestRef',{id:d.id})}</div><h2>${h('demandDetailTitle',{category:categoryName(d.category),site:organizationName(d.organization)})}</h2><p class="muted">${escapeHtml(regionName(d.region))} · ${h('createdDate',{date:formatDate(d.createdAt)})}</p><div class="modal-stat-grid"><div><b>${number(d.totalQuantity-d.allocatedQuantity)}</b><span>${h('stillNeeded')}</span></div><div><b>${d.urgency}/3</b><span>${h('urgencyLevel')}</span></div><div><b>${percent(coverage(d))}</b><span>${h('coveredLabel')}</span></div></div><div class="modal-actions"><button class="secondary-button" data-close-modal>${h('close')}</button>${state.user.role==='COORDINATOR'?`<button class="primary-button" data-action="recommend-from-modal">${h('findMatch')} ${icon('i-arrow')}</button>`:''}</div>`); }
  function openSupply(id) { const s = state.supplies.find(x=>String(x.id)===String(id)); showModal(`<div class="modal-eyebrow">${h('batchRef',{id:s.id})}</div><h2>${escapeHtml(categoryName(s.category))}</h2><p class="muted">${escapeHtml(organizationName(s.organization))} · ${escapeHtml(regionName(s.region))}</p><div class="modal-stat-grid"><div><b>${number(s.remainingQuantity)}</b><span>${h('availableUnits')}</span></div><div><b>${percent(Math.round(s.remainingQuantity/s.initialQuantity*100))}</b><span>${h('remaining')}</span></div><div><b>${formatDate(s.expiryDate,true)}</b><span>${h('expiryDate')}</span></div></div><div class="modal-actions"><button class="primary-button" data-close-modal>${h('done')}</button></div>`); }
  function openAllocation(id) {
    const allocation = state.allocations.find(item=>item.id===id);
    const canUpdate = state.user.role === 'COORDINATOR' && ['PENDING','IN_TRANSIT'].includes(allocation.status);
    const nextStatus = allocation.status === 'PENDING' ? 'IN_TRANSIT' : 'DELIVERED';
    const update = canUpdate ? `<label class="field-label" for="modal-allocation-status">${h('updateStatus')}</label><select class="select-input" id="modal-allocation-status"><option value="${nextStatus}">${h(nextStatus === 'IN_TRANSIT' ? 'inTransit' : 'delivered')}</option><option value="CANCELLED">${h('cancel')}</option></select>` : '';
    showModal(`<div class="modal-eyebrow">${h('allocationRef',{id:allocation.id})}</div><h2>${h('allocationDetailTitle',{category:categoryName(allocation.category),site:organizationName(allocation.destination)})}</h2><p class="muted">${escapeHtml(quantity(allocation.quantity,allocation.unit))} · ${escapeHtml(allocation.demand)}</p>${allocation.status==='CANCELLED'?`<p class="status-pill danger">${h('cancelled')}</p>`:`<div class="allocation-stepper"><div class="step active"><span>✓</span>${h('confirmed')}</div><div class="step ${allocation.status!=='PENDING'?'active':''}"><span>${allocation.status==='PENDING'?'2':'✓'}</span>${h('inTransit')}</div><div class="step ${allocation.status==='DELIVERED'?'active':''}"><span>3</span>${h('delivered')}</div></div>`}${update}<div class="modal-actions"><button class="secondary-button" data-close-modal>${h('close')}</button>${canUpdate?`<button class="primary-button" id="modal-update-allocation">${h('save')}</button>`:''}</div>`);
    $('#modal-update-allocation')?.addEventListener('click', event=>updateAllocation(allocation.id,$('#modal-allocation-status').value));
  }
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

  function showForm(type) {
    const demand = type === 'demand';
    const destination = demand && state.user.role === 'COORDINATOR' ? `<label class="field-label" for="modal-organization">${h('destination')}</label><select class="select-input" id="modal-organization" name="organizationId"><option value="shelter-01">${h('demoShelter')}</option></select>` : '';
    showModal(`<h2>${h(demand?'newDemand':'registerBatch')}</h2><form id="modal-form" novalidate>${destination}<label class="field-label" for="modal-category">${h('category')}</label><select class="select-input" id="modal-category" name="category"><option value="WATER">${h('water')}</option><option value="FOOD">${h('food')}</option><option value="BLANKET">${h('blanket')}</option></select><div class="form-grid"><div><label class="field-label" for="modal-quantity">${h('quantity')}</label><input class="text-input" id="modal-quantity" name="quantity" type="number" min="1" aria-describedby="modal-quantity-error" required><div class="field-error" id="modal-quantity-error" aria-live="polite"></div></div><div><label class="field-label" for="modal-region">${h('region')}</label><select class="select-input" id="modal-region" name="region"><option value="R1">${h('regionR1')}</option><option value="R2">${h('regionR2')}</option></select></div></div>${demand?`<div><label class="field-label" for="modal-urgency">${h('urgency')}</label><select class="select-input" id="modal-urgency" name="urgency"><option value="3">${h('urgent')}</option><option value="2">${h('high')}</option><option value="1">${h('standard')}</option></select></div>`:`<label class="field-label" for="modal-expiryDate">${h('expiryDate')}</label><input class="text-input" id="modal-expiryDate" name="expiryDate" type="date" min="${today()}" max="9999-12-31" aria-describedby="modal-expiryDate-error" required><div class="field-error" id="modal-expiryDate-error" aria-live="polite"></div>`}<div class="modal-actions"><button type="button" class="secondary-button" data-close-modal>${h('cancel')}</button><button class="primary-button" type="submit">${h('save')} ${icon('i-arrow')}</button></div></form>`);
    $('#modal-form').addEventListener('submit', async event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget));
      for (const input of $$('[aria-invalid="true"]',event.currentTarget)) { input.removeAttribute('aria-invalid'); document.getElementById(input.getAttribute('aria-describedby')).textContent = ''; }
      if (!Number.isInteger(Number(data.quantity)) || Number(data.quantity) < 1) return fieldError('modal-quantity','invalidQuantity');
      if (!demand && (!data.expiryDate || data.expiryDate < today() || $('#modal-expiryDate').validity.badInput || $('#modal-expiryDate').validity.rangeOverflow)) return fieldError('modal-expiryDate','invalidExpiry',{date:formatDate(today())});
      const unit = data.category === 'WATER' ? 'BOX' : data.category === 'FOOD' ? 'PACK' : 'PIECE';
      const payload = demand ? {organizationId:data.organizationId,category:data.category,unit,quantity:Number(data.quantity),urgency:Number(data.urgency),region:data.region} : {category:data.category,unit,quantity:Number(data.quantity),expiryDate:data.expiryDate,region:data.region};
      const submitButton = event.submitter;
      if (submitButton) submitButton.disabled = true;
      try {
        await api(demand?'demands':'supplies',{method:'POST',body:JSON.stringify(payload)});
        closeModal();
        toast(demand?'needLogged':'batchRegistered');
        state.page = demand ? 'demands' : 'inventory';
        renderNav();
        await refreshWorkspace();
      } catch { if (state.user) toast('saveFailed','operationFailedBody','error'); }
      finally { if (submitButton) submitButton.disabled = false; }
    });
  }
  async function handleAction(action, element) {
    if (action === 'new-demand') return showForm('demand');
    if (action === 'new-supply') return showForm('supply');
    if (action === 'confirm-allocation') {
      const {demandId,supplyId,quantity:amount} = element.dataset;
      const key = element.dataset.requestKey ||= crypto.randomUUID();
      const payload = {idempotencyKey:key,demandId,supplyBatchId:supplyId,quantity:Number(amount)};
      element.disabled = true;
      try {
        await api('allocations',{method:'POST',body:JSON.stringify(payload)});
        toast('allocationReady','allocationReadyBody','',{quantity:amount});
        state.page='allocations'; renderNav(); await refreshWorkspace();
      } catch { if (state.user) toast('saveFailed','operationFailedBody','error'); }
      finally { element.disabled = false; }
      return;
    }
    if (action === 'dismiss-recommendation') return;
    if (action === 'mark-read') {
      const unread = state.notices.filter(notice=>notice.unread);
      try { await Promise.all(unread.map(notice=>api(`notifications/${encodeURIComponent(notice.id)}/read`,{method:'PATCH'}))); await refreshWorkspace(); }
      catch { if (state.user) toast('saveFailed','operationFailedBody','error'); }
      return;
    }
    if (action === 'recommend-from-modal') { closeModal(); state.page='recommendations'; renderNav(); renderPage(); refreshRecommendations(); }
  }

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
  $('#refresh-button').addEventListener('click', async () => {
    const button = $('#refresh-button');
    if (button.disabled) return;
    button.disabled = true;
    button.setAttribute('aria-busy','true');
    try {
      if (await refreshWorkspace()) {
        if (state.page === 'recommendations') await refreshRecommendations();
        toast('refreshed');
      }
    }
    finally { button.disabled = false; button.removeAttribute('aria-busy'); }
  });
  $('#notification-button').addEventListener('click', async () => { state.page='notifications'; renderNav(); renderPage(); setNavOpen(false); $('#page-heading').focus({preventScroll:true}); await refreshWorkspace(); });
  $('#page-content').addEventListener('change', event => {
    const {name, value} = event.target;
    if (name === 'language') setLanguage(value);
    if (name === 'weight-mode' && ['balanced','urgency'].includes(value)) {
      state.compareMode = value;
      renderPage();
      $(`input[name="weight-mode"][value="${value}"]`).focus({preventScroll:true});
    }
  });
  $('#user-menu').addEventListener('click', () => { showModal(`<h2>${h('account')}</h2><p class="muted">${escapeHtml(state.user.username)} · ${h(roleMessage())}</p><div class="modal-actions"><button class="secondary-button" data-close-modal>${h('stayHere')}</button><button class="primary-button" data-action="logout">${h('signOut')} ${icon('i-logout')}</button></div>`); $('#modal-root [data-action="logout"]').addEventListener('click', async () => { try { await api('auth/logout',{method:'POST'}); } catch {} closeModal(); state.user=null; state.demo=false; state.accessToken=''; state.supplies=[]; state.demands=[]; state.allocations=[]; state.notices=[]; state.comparison=null; try { sessionStorage.removeItem(tokenKey); } catch { /* The page remains signed out in memory. */ } $('#workspace').classList.add('hidden'); $('#login-screen').classList.remove('hidden'); setNavOpen(false); state.page='overview'; $('#login-form').reset(); $('#username').focus(); $('#password').type = 'password'; updatePasswordToggle(); toast('signedOut'); }); });
  $$('.demo-grid button').forEach(button => button.addEventListener('click', () => {
    $('#username').value = button.dataset.demoUser;
    $('#password').value = '';
    $('#password').focus();
  }));
  renderLanguage();
  restoreSession();
})();
