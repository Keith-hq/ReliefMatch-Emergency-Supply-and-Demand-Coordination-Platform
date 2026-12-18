(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const languageKey = 'reliefmatch-language';
  const tokenKey = 'reliefmatch-token';
  const contextPath = location.pathname.replace(/\/(?:index\.html)?$/i, '').replace(/\/$/, '');
  const apiBase = `${contextPath}/api/`;
  const categoryKeys = {WATER:'water', FOOD:'food', BLANKET:'blanket'};
  const categoryUnits = {WATER:'BOX', FOOD:'PACK', BLANKET:'PIECE'};
  const regionKeys = {R1:'regionR1', R2:'regionR2'};
  const unitKeys = {BOX:['boxUnit','oneBox','boxQuantity'], PACK:['packUnit','onePack','packQuantity'], PIECE:['pieceUnit','onePiece','pieceQuantity']};
  const organizationKeys = {'shelter-01':'demoShelter', 'shelter-02':'demoNorthShelter', 'supplier-01':'demoSupplier'};
  const roles = {COORDINATOR:'roleCoordinator', SITE:'roleSite', PROVIDER:'roleProvider'};
  const navByRole = {
    COORDINATOR: [['overview','overview','i-grid'],['demands','demands','i-pin'],['recommendations','recommendations','i-spark'],['inventory','inventory','i-box'],['allocations','allocations','i-truck'],['notifications','notifications','i-bell'],['settings','settings','i-settings']],
    SITE: [['overview','siteOverview','i-grid'],['demands','siteDemands','i-pin'],['allocations','siteAllocations','i-truck'],['notifications','updates','i-bell'],['settings','settings','i-settings']],
    PROVIDER: [['overview','providerOverview','i-grid'],['inventory','providerInventory','i-box'],['allocations','allocations','i-truck'],['notifications','updates','i-bell'],['settings','settings','i-settings']]
  };
  const weightProfiles = {
    balanced: {api:'BALANCED', label:'balanced', weights:[40,30,30]},
    urgencyFirst: {api:'URGENCY_FIRST', label:'urgencyFirst', weights:[70,15,15]}
  };
  const state = {
    user:null, token:null, page:'overview', language:readLanguage(), supplies:[], demands:[], notices:[], allocations:[], organizations:[], organizationsLoaded:false,
    comparison:null, compareMode:'balanced', pendingAllocation:null, loading:false
  };

  const t = (key, params) => ReliefMatchI18n.translate(state.language, key, params);
  const h = (key, params) => escapeHtml(t(key, params));
  const locale = () => state.language === 'zh' ? 'zh-CN' : 'en-GB';
  const number = value => Number(value || 0).toLocaleString(locale());
  const percent = value => new Intl.NumberFormat(locale(), {style:'percent', maximumFractionDigits:0}).format((Number(value) || 0) / 100);
  const quantity = (count, unit) => t((Object.hasOwn(unitKeys, unit) && unitKeys[unit][count === 1 ? 1 : 2]) || 'genericUnit', {count:number(count)});
  const unitName = unit => t((Object.hasOwn(unitKeys, unit) && unitKeys[unit][0]) || 'unknown');
  const categoryName = category => t(categoryKeys[category] || 'unknown');
  const regionName = region => t(regionKeys[region] || 'unknown');
  const organizationName = id => state.organizations.find(item => item.id === id)?.name || (organizationKeys[id] ? t(organizationKeys[id]) : (id || t('unknown')));
  const urgencyKey = level => Number(level) === 3 ? 'urgent' : Number(level) === 2 ? 'high' : 'standard';
  const unreadCount = () => state.notices.filter(notice => !notice.readAt).length;
  const roleMessage = () => roles[state.user?.role] || roles.COORDINATOR;
  const userName = () => state.user?.role === 'COORDINATOR' ? t('coordinatorName') : (state.user?.username || '');
  const today = () => {
    if (state.businessDate) return state.businessDate;
    const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(part => [part.type,part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  };

  function readLanguage() {
    try { return localStorage.getItem(languageKey) === 'zh' ? 'zh' : 'en'; }
    catch { return 'en'; }
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
  }

  function icon(name) { return `<svg class="icon" aria-hidden="true"><use href="#${name}"></use></svg>`; }

  function toast(title, message, type = '', params = {}) {
    const node = document.createElement('div');
    node.className = `toast ${type}`;
    node.innerHTML = `<strong>${h(title)}</strong>${message ? `<span>${h(message,params)}</span>` : ''}`;
    $('#toast-region').append(node);
    setTimeout(() => node.remove(), 4500);
  }

  function apiErrorToast(error) {
    toast('requestProblem', 'requestProblemBody', 'error', {message:error.message || t('unknown')});
  }

  function formatDate(value, short = false) {
    const raw = String(value || '').slice(0,10);
    const date = new Date(`${raw}T00:00:00Z`);
    if (!Number.isFinite(date.getTime())) return t('unknown');
    return new Intl.DateTimeFormat(locale(), {timeZone:'UTC', day:'numeric', month:'short', ...(short ? {} : {year:'numeric'})}).format(date);
  }

  function relativeTime(value) {
    const time = new Date(value).getTime();
    if (!Number.isFinite(time)) return t('unknown');
    const delta = time - Date.now();
    const units = [['year',31536000000],['month',2592000000],['day',86400000],['hour',3600000],['minute',60000]];
    const [unit, size] = units.find(([,duration]) => Math.abs(delta) >= duration) || ['second',1000];
    return new Intl.RelativeTimeFormat(locale(), {numeric:'auto'}).format(Math.round(delta / size), unit);
  }

  function categoryClass(category) { return String(category || '').toLowerCase().replace(/[^a-z]/g, ''); }
  function coverage(demand) { return demand.quantity > 0 ? Math.min(100, Math.round((demand.allocated / demand.quantity) * 100)) : 0; }
  function statusLabel(code) {
    const labels = {PENDING_DELIVERY:'pendingReview',IN_TRANSIT:'inTransit',DELIVERED:'delivered',CANCELLED:'cancelled'};
    return label(labels, code);
  }
  function label(table, code) { return t(Object.hasOwn(table, code) ? table[code] : 'unknown'); }

  function mapUser(user) {
    if (!user) throw new Error('Login response did not include a user.');
    const role = user.role === 'SHELTER' ? 'SITE' : user.role === 'SUPPLIER' ? 'PROVIDER' : user.role;
    if (!Object.hasOwn(roles, role)) throw new Error('The signed-in role is not supported by this console.');
    return {...user, role};
  }

  async function api(path, options = {}) {
    const headers = {'Accept':'application/json', ...(options.body ? {'Content-Type':'application/json'} : {}), ...(options.headers || {})};
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    const response = await fetch(`${apiBase}${String(path).replace(/^\/+/, '')}`, {credentials:'same-origin', ...options, headers});
    if (response.status === 401 && path !== 'auth/login') {
      clearSession();
      showLogin();
      throw Object.assign(new Error(t('sessionExpired')), {status:401});
    }
    const raw = await response.text();
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
    if (!response.ok) {
      const error = new Error(data?.message || `Request failed (${response.status})`);
      error.status = response.status;
      error.code = data?.code;
      throw error;
    }
    return data;
  }

  function clearSession() {
    state.token = null;
    state.user = null;
    try { sessionStorage.removeItem(tokenKey); } catch { /* Storage can be disabled. */ }
  }

  async function login(username, password) {
    const result = await api('auth/login', {method:'POST', body:JSON.stringify({username,password})});
    if (!result?.accessToken) throw new Error('Login response did not include an access token.');
    const user = mapUser(result.user);
    state.token = result.accessToken;
    state.user = user;
    try { sessionStorage.setItem(tokenKey, state.token); } catch { /* The current page can still use the token. */ }
  }

  async function logout() {
    try { if (state.token) await api('auth/logout', {method:'POST'}); } catch { /* Clear the local session even when the server is unavailable. */ }
    clearSession();
    state.supplies = [];
    state.demands = [];
    state.allocations = [];
    state.organizations = [];
    state.organizationsLoaded = false;
    state.notices = [];
    state.comparison = null;
    state.page = 'overview';
    closeModal();
    showLogin();
    $('#login-form').reset();
    $('#username').focus();
    toast('signedOut');
  }

  function showLogin() {
    $('#workspace').classList.add('hidden');
    $('#login-screen').classList.remove('hidden');
    setNavOpen(false);
  }

  function normalizeDemand(row) {
    return {...row, organization:organizationName(row.organizationId), allocated:Number(row.allocated || 0), gap:Number(row.gap ?? row.quantity - row.allocated)};
  }

  function normalizeSupply(row) {
    return {...row, organization:organizationName(row.organizationId)};
  }

  function normalizeNotification(row) {
    return {...row, unread:!row.readAt};
  }

  function normalizeAllocation(row) {
    const demand = state.demands.find(item => item.id === row.demandId);
    const supply = state.supplies.find(item => item.id === row.supplyBatchId);
    return {
      ...row,
      demand:row.demandId,
      category:demand?.category || supply?.category || '',
      unit:demand?.unit || supply?.unit || '',
      destination:demand?.organization || '',
      updated:row.createdAt
    };
  }

  async function loadWorkspaceData() {
    const activeUser = state.user;
    if (!activeUser) return;
    const [demands, supplies, allocations, notifications, organizations, health] = await Promise.all([
      api('demands'), api('supplies'), api('allocations'), api('notifications'),
      activeUser.role === 'COORDINATOR' ? api('organizations/shelters') : Promise.resolve([]),
      api('health/ready')
    ]);
    if (state.user !== activeUser) return;
    state.businessDate = health.businessDate;
    state.organizations = organizations;
    state.demands = demands.map(normalizeDemand);
    state.supplies = supplies.map(normalizeSupply);
    state.allocations = allocations.map(normalizeAllocation);
    state.notices = notifications.map(normalizeNotification);
    state.organizationsLoaded = true;
    renderChrome();
    renderNav();
    renderPage();
  }

  async function loadComparison() {
    const activeUser = state.user;
    try {
      const result = await api('recommendations/compare', {method:'POST', body:'{}'});
      if (state.user !== activeUser || state.page !== 'recommendations') return;
      state.comparison = result;
      renderPage();
    } catch (error) {
      if (state.user) {
        state.comparison = null;
        renderPage();
        apiErrorToast(error);
      }
    }
  }

  function renderNav() {
    if (!state.user) return;
    const nav = $('#main-nav');
    const items = navByRole[state.user.role] || navByRole.COORDINATOR;
    if (!items.some(([page]) => page === state.page)) state.page = items[0][0];
    nav.innerHTML = items.map(([page,labelKey,ico]) => `<button class="nav-item ${state.page === page ? 'active' : ''}" data-page="${page}"${state.page === page ? ' aria-current="page"' : ''}>${icon(ico)}<span class="nav-label">${h(labelKey)}</span>${page === 'notifications' && unreadCount() ? `<span class="nav-count">${number(unreadCount())}</span>` : ''}</button>`).join('');
    $$('.nav-item', nav).forEach(button => button.addEventListener('click', () => activatePage(button.dataset.page)));
  }

  function renderChrome() {
    $('#user-name').textContent = userName();
    $('#user-role').textContent = t(roleMessage());
    $('#user-avatar').textContent = initials(userName());
    $('.notification-count').textContent = number(unreadCount());
    $('.notification-count').classList.toggle('hidden', !unreadCount());
    $('#notification-button').setAttribute('aria-label', unreadCount() ? t('notificationsWithUnread',{count:number(unreadCount())}) : t('notifications'));
  }

  function renderShell() {
    $('#login-screen').classList.add('hidden');
    $('#workspace').classList.remove('hidden');
    $('#demo-banner').classList.add('hidden');
    renderChrome();
    renderNav();
    renderPage();
    loadWorkspaceData().catch(apiErrorToast);
  }

  function activatePage(page) {
    state.page = page;
    setNavOpen(false);
    renderNav();
    renderPage();
    $('#page-heading')?.focus({preventScroll:true});
    if (page === 'recommendations') loadComparison();
  }

  function setLanguage(language) {
    if (!['en','zh'].includes(language) || language === state.language) return;
    state.language = language;
    try { localStorage.setItem(languageKey, language); } catch { /* The current page can still switch. */ }
    renderLanguage();
    if (state.user) {
      renderChrome();
      renderNav();
      renderPage();
      $(`[data-language="${language}"]`, $('#page-content'))?.focus({preventScroll:true});
    }
    $('#toast-region').replaceChildren();
  }

  function renderLanguage() {
    document.documentElement.lang = state.language === 'zh' ? 'zh-CN' : 'en';
    $$('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
    ['placeholder','aria-label','content'].forEach(attribute => {
      const keyAttribute = `data-i18n-${attribute}`;
      $$(`[${keyAttribute}]`).forEach(element => element.setAttribute(attribute,t(element.getAttribute(keyAttribute))));
    });
    setNavOpen($('.sidebar').classList.contains('open'));
    updatePasswordToggle();
  }

  function updatePasswordToggle() {
    const input = $('#password');
    const button = $('.password-toggle');
    if (!input || !button) return;
    const showing = input.type === 'text';
    button.setAttribute('aria-label',t(showing ? 'hidePassword' : 'showPassword'));
    button.setAttribute('aria-pressed',String(showing));
  }

  function pageHeader(title, action = '') { return `<header class="page-heading"><h1 id="page-heading" tabindex="-1">${h(title)}</h1>${action}</header>`; }
  function pageName() { return (navByRole[state.user?.role] || navByRole.COORDINATOR).find(([page]) => page === state.page)?.[1] || state.page; }
  function statCard(value, labelKey, ico, tone = '') { return `<div class="stat-card"><div class="stat-icon ${tone}">${icon(ico)}</div><div class="stat-value">${value}</div><div class="stat-name">${h(labelKey)}</div></div>`; }
  function emptyState(key) { return `<p class="empty-state">${h(key)}</p>`; }

  function notificationTitle(notification) {
    return notification.status === 'CANCELLED' ? t('noticeCancelled') : t('noticeAllocation');
  }

  function noticeBody(notification) {
    return h('notificationBody', {
      category:categoryName(notification.category), quantity:number(notification.quantity), status:t(statusKey(notification.status))
    });
  }

  function statusKey(status) {
    return ({PENDING_DELIVERY:'pendingReview',IN_TRANSIT:'inTransit',DELIVERED:'delivered',CANCELLED:'cancelled'})[status] || 'unknown';
  }

  function renderOverview() {
    const demands = state.demands;
    const open = demands.filter(demand => demand.gap > 0);
    const inventory = state.supplies.reduce((total,supply) => total + Number(supply.remainingQuantity),0);
    const urgent = open.filter(demand => demand.urgency === 3);
    const coverageTotal = demands.reduce((total,demand) => total + Number(demand.allocated),0);
    const demandTotal = demands.reduce((total,demand) => total + Number(demand.quantity),0);
    const coverageValue = demandTotal ? Math.round(coverageTotal / demandTotal * 100) : 0;
    const categories = Object.keys(categoryKeys).map(category => ({
      category,
      quantity:state.supplies.filter(supply => supply.category === category).reduce((total,supply) => total + Number(supply.remainingQuantity),0)
    }));
    const maximum = Math.max(1,...categories.map(item => item.quantity));
    const primaryAction = state.user.role === 'PROVIDER'
      ? `<button class="primary-button" data-action="new-supply">${icon('i-plus')} ${h('registerBatch')}</button>`
      : `<button class="primary-button" data-action="new-demand">${icon('i-plus')} ${h('newDemand')}</button>`;
    const activity = state.notices.length ? state.notices.slice(0,4).map(notification => `
      <div class="activity-item">
        <div class="activity-marker ${notification.status === 'CANCELLED' ? 'warn' : ''}">${icon(notification.status === 'CANCELLED' ? 'i-close' : 'i-check')}</div>
        <div class="activity-copy"><strong>${escapeHtml(notificationTitle(notification))}</strong><p>${noticeBody(notification)}</p></div>
        <div class="activity-time">${escapeHtml(relativeTime(notification.occurredAt))}</div>
      </div>`).join('') : emptyState('emptyNotifications');
    return pageHeader(pageName(),primaryAction) + `
      <div class="dashboard-grid">
        ${statCard(number(open.length),'openRequests','i-pin')}
        ${statCard(number(inventory),'unitsReady','i-box')}
        ${statCard(percent(coverageValue),'coverageActual','i-spark')}
        ${statCard(number(unreadCount()),'needsAttention','i-bell','warn')}
      </div>
      <div class="columns-2">
        <section class="panel"><div class="panel-header"><div><h2 class="panel-title">${h('coordinationPulse')}</h2></div><button class="text-button" data-page-link="notifications">${h('viewAll')}</button></div><div class="activity-list">${activity}</div></section>
        <section class="panel"><div class="panel-header"><div><h2 class="panel-title">${h('inventoryByCategory')}</h2></div></div>
          ${categories.every(item => item.quantity === 0) ? emptyState('emptySupplies') : `<div class="coverage-chart">${categories.map(item => `<div class="bar-wrap"><div class="bar" title="${number(item.quantity)}" style="height:${Math.max(4,Math.round(item.quantity / maximum * 100))}%"></div><span class="bar-label">${escapeHtml(categoryName(item.category))}</span></div>`).join('')}</div><div class="chart-caption">${h('coverageCaption',{covered:number(coverageTotal),total:number(demandTotal)})}</div>`}
        </section>
      </div>`;
  }

  function renderDemands() {
    const create = state.user.role !== 'PROVIDER' ? `<button class="primary-button" data-action="new-demand">${icon('i-plus')} ${h('newDemand')}</button>` : '';
    const rows = state.demands.length ? state.demands.map(demandRow).join('') : `<tr><td colspan="6">${emptyState('emptyDemands')}</td></tr>`;
    return pageHeader(pageName(),create) + `<section class="panel"><div class="table-toolbar"><div class="search-wrap">${icon('i-search')}<input class="text-input" id="demand-search" placeholder="${h('searchDemands')}" aria-label="${h('searchDemands')}"></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>${h('request')}</th><th>${h('need')}</th><th>${h('urgency')}</th><th>${h('coverage')}</th><th>${h('state')}</th><th><span class="sr-only">${h('actions')}</span></th></tr></thead><tbody id="demand-rows">${rows}</tbody></table></div></section>`;
  }

  function demandRow(demand) {
    const covered = coverage(demand);
    return `<tr><td><div class="item-name" id="demand-${escapeHtml(demand.id)}"><span class="item-swatch ${categoryClass(demand.category)}"></span>${escapeHtml(demand.id)}<span class="muted">· ${escapeHtml(demand.organization)}</span></div><small class="muted">${formatDate(demand.createdAt)} · ${escapeHtml(regionName(demand.region))}</small></td><td>${escapeHtml(categoryName(demand.category))}<br><span class="muted">${number(demand.allocated)} / ${escapeHtml(quantity(demand.quantity,demand.unit))}</span></td><td><span class="status-pill ${demand.urgency === 3 ? 'danger' : demand.urgency === 2 ? 'warning' : ''}">${h(urgencyKey(demand.urgency))}</span></td><td><div class="mini-progress"><span style="width:${covered}%"></span></div><small class="muted">${percent(covered)}</small></td><td><span class="status-pill ${covered === 100 ? 'success' : 'warning'}">${h(covered === 100 ? 'covered' : 'demandOpen')}</span></td><td><button class="text-button" data-demand-id="${escapeHtml(demand.id)}" aria-describedby="demand-${escapeHtml(demand.id)}">${h('openDetails')}</button></td></tr>`;
  }

  function renderInventory() {
    const create = state.user.role === 'PROVIDER' ? `<button class="primary-button" data-action="new-supply">${icon('i-plus')} ${h('registerBatch')}</button>` : '';
    const rows = state.supplies.length ? state.supplies.map(supply => {
      const ready = supply.initialQuantity ? Math.round(supply.remainingQuantity / supply.initialQuantity * 100) : 0;
      return `<tr><td><div class="item-name" id="supply-${escapeHtml(supply.id)}"><span class="item-swatch ${categoryClass(supply.category)}"></span>${escapeHtml(categoryName(supply.category))}</div><small class="muted">#${escapeHtml(supply.id)} · ${escapeHtml(unitName(supply.unit))}</small></td><td>${escapeHtml(supply.organization)}<br><small class="muted">${escapeHtml(regionName(supply.region))}</small></td><td><strong>${number(supply.remainingQuantity)}</strong> <span class="muted">/ ${number(supply.initialQuantity)}</span></td><td><span class="status-pill ${supply.expiryDate < today() ? 'danger' : ''}">${formatDate(supply.expiryDate)}</span></td><td><div class="mini-progress"><span style="width:${ready}%"></span></div><small class="muted">${percent(ready)}</small></td><td><button class="text-button" data-supply-id="${escapeHtml(supply.id)}" aria-describedby="supply-${escapeHtml(supply.id)}">${h('details')}</button></td></tr>`;
    }).join('') : `<tr><td colspan="6">${emptyState('emptySupplies')}</td></tr>`;
    return pageHeader(pageName(),create) + `<section class="panel"><div class="table-toolbar"><div class="search-wrap">${icon('i-search')}<input class="text-input" id="inventory-search" placeholder="${h('searchInventory')}" aria-label="${h('searchInventory')}"></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>${h('batch')}</th><th>${h('depot')}</th><th>${h('available')}</th><th>${h('expiry')}</th><th>${h('readiness')}</th><th><span class="sr-only">${h('actions')}</span></th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }

  function renderRecommendations() {
    if (!state.comparison) return pageHeader(pageName()) + `<section class="panel">${emptyState('loadingRecommendations')}</section>`;
    const resultKey = state.compareMode === 'balanced' ? 'balanced' : 'urgencyFirst';
    const result = state.comparison[resultKey];
    if (!result) return pageHeader(pageName()) + `<section class="panel">${emptyState('emptyRecommendations')}</section>`;
    const profile = weightProfiles[state.compareMode];
    const stats = result.categoryStats.length ? `<div class="dashboard-grid">${result.categoryStats.map(stat => statCard(`${number(stat.suggestedQuantity)} / ${number(stat.unmetQuantity)}`,'coverageAndUnmet','i-box')).join('')}</div><div class="category-stat-labels">${result.categoryStats.map(stat => `<span>${escapeHtml(categoryName(stat.category))} · ${escapeHtml(unitName(stat.unit))} · ${h('weightedCoverage',{score:number(stat.weightedCoverageScore)})}</span>`).join('')}</div>` : emptyState('emptyRecommendations');
    const suggestions = result.suggestions.length ? result.suggestions.map(suggestion => {
      const demand = state.demands.find(item => item.id === suggestion.demandId);
      const supply = state.supplies.find(item => item.id === suggestion.supplyBatchId);
      const score = suggestion.score.displayedTotal ?? suggestion.score.total;
      return `<tr><td><strong>${escapeHtml(suggestion.demandId)}</strong><br><small class="muted">${escapeHtml(demand?.organization || '')} · ${escapeHtml(categoryName(demand?.category))}</small></td><td>${escapeHtml(suggestion.supplyBatchId)}<br><small class="muted">${escapeHtml(supply?.organization || '')}</small></td><td>${escapeHtml(quantity(suggestion.quantity,demand?.unit || supply?.unit))}</td><td>${number(score)}/100</td><td>${escapeHtml(suggestion.reason)}</td><td><button class="text-button" data-allocation-suggestion="${escapeHtml(JSON.stringify(suggestion))}">${h('allocate')}</button></td></tr>`;
    }).join('') : `<tr><td colspan="6">${emptyState('emptyRecommendations')}</td></tr>`;
    const choices = Object.entries(weightProfiles).map(([value, choice]) => `<label class="choice-option"><input type="radio" name="weight-mode" value="${value}" ${state.compareMode === value ? 'checked' : ''}><span>${h(choice.label)}</span><strong>${choice.weights.map(weight => `${weight}%`).join(' · ')}</strong></label>`).join('');
    return pageHeader(pageName(),`<button class="secondary-button" data-action="refresh-recommendations">${h('refreshData')}</button>`)+`
      <section class="panel"><fieldset class="weight-options"><legend>${h('weightPreset')}</legend><div class="choice-grid">${choices}</div></fieldset>
      <h2 class="panel-title">${h(profile.label)}</h2><p class="muted">${h('recommendationSnapshot')}</p>${stats}
      <div class="table-scroll"><table class="data-table"><thead><tr><th>${h('request')}</th><th>${h('batch')}</th><th>${h('recommended')}</th><th>${h('score')}</th><th>${h('reason')}</th><th>${h('actions')}</th></tr></thead><tbody>${suggestions}</tbody></table></div>
      ${result.exclusions.length ? `<details><summary>${h('excludedPairs',{count:number(result.exclusions.length)})}</summary><ul>${result.exclusions.map(item => `<li>${escapeHtml(item.demandId)} · ${escapeHtml(item.supplyBatchId)} · ${escapeHtml(item.reason)}</li>`).join('')}</ul></details>` : ''}</section>`;
  }

  function renderAllocations() {
    const rows = state.allocations.length ? state.allocations.map(allocation => `<tr><td><div class="item-name" id="allocation-${escapeHtml(allocation.id)}">${escapeHtml(allocation.id)}</div><small class="muted">${escapeHtml(allocation.demandId)} · ${escapeHtml(categoryName(allocation.category))}</small></td><td>${escapeHtml(allocation.destination || t('unknown'))}</td><td>${escapeHtml(quantity(allocation.quantity,allocation.unit))}</td><td><span class="status-pill ${allocation.status === 'DELIVERED' ? 'success' : allocation.status === 'CANCELLED' ? 'danger' : 'warning'}">${h(statusKey(allocation.status))}</span></td><td class="muted">${escapeHtml(relativeTime(allocation.createdAt))}</td><td><button class="text-button" data-allocation-id="${escapeHtml(allocation.id)}" aria-describedby="allocation-${escapeHtml(allocation.id)}">${h('openDetails')}</button></td></tr>`).join('') : `<tr><td colspan="6">${emptyState('emptyAllocations')}</td></tr>`;
    const action = state.user.role === 'COORDINATOR' ? `<button class="primary-button" data-page-link="recommendations">${icon('i-spark')} ${h('openRecommendations')}</button>` : '';
    return pageHeader(pageName(),action) + `<section class="panel"><div class="table-toolbar"><div class="search-wrap">${icon('i-search')}<input class="text-input" id="allocation-search" placeholder="${h('searchAllocations')}" aria-label="${h('searchAllocations')}"></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>${h('allocation')}</th><th>${h('destination')}</th><th>${h('quantity')}</th><th>${h('status')}</th><th>${h('updated')}</th><th><span class="sr-only">${h('actions')}</span></th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }

  function renderNotifications() {
    const unread = state.notices.some(notice => !notice.readAt);
    const markAll = unread ? `<button class="secondary-button" data-action="mark-read">${h('markAllRead')}</button>` : '';
    const items = state.notices.length ? state.notices.map(notification => `<article class="notice-card ${notification.unread ? 'unread' : ''}"><div class="notice-icon">${icon(notification.status === 'CANCELLED' ? 'i-close' : 'i-bell')}</div><div><strong>${escapeHtml(notificationTitle(notification))}</strong><p>${noticeBody(notification)}</p><time>${escapeHtml(relativeTime(notification.occurredAt))}</time></div>${notification.unread ? `<button class="text-button" data-read-notification="${notification.id}">${h('markRead')}</button>` : ''}</article>`).join('') : emptyState('emptyNotifications');
    return pageHeader(pageName(),markAll) + `<section class="panel"><div class="panel-header"><h2 class="panel-title">${h('unreadCount',{count:number(unreadCount())})}</h2></div><div class="notice-list">${items}</div></section>`;
  }

  function renderSettings() {
    const options = [['en','en','English'],['zh','zh-CN','简体中文']];
    return pageHeader('settings') + `<fieldset class="panel settings-panel"><legend>${h('language')}</legend><div class="language-options">${options.map(([language,localeValue,name]) => `<label class="choice-option"><input type="radio" name="language" data-language="${language}" value="${language}" ${state.language === language ? 'checked' : ''}><span lang="${localeValue}">${name}</span></label>`).join('')}</div></fieldset>`;
  }

  function renderPage() {
    if (!state.user) return;
    const pages = {overview:renderOverview,demands:renderDemands,inventory:renderInventory,recommendations:renderRecommendations,allocations:renderAllocations,notifications:renderNotifications,settings:renderSettings};
    $('#page-content').innerHTML = (pages[state.page] || renderOverview)();
    bindPageActions();
  }

  function bindPageActions() {
    $$('[data-page-link]').forEach(element => element.addEventListener('click', () => activatePage(element.dataset.pageLink)));
    $$('[data-action]').forEach(element => element.addEventListener('click', () => handleAction(element.dataset.action,element)));
    $$('[data-demand-id]').forEach(element => element.addEventListener('click', () => openDemand(element.dataset.demandId)));
    $$('[data-supply-id]').forEach(element => element.addEventListener('click', () => openSupply(element.dataset.supplyId)));
    $$('[data-allocation-id]').forEach(element => element.addEventListener('click', () => openAllocation(element.dataset.allocationId)));
    $$('[data-read-notification]').forEach(element => element.addEventListener('click', () => markNotificationRead(element.dataset.readNotification)));
    $$('[data-allocation-suggestion]').forEach(element => element.addEventListener('click', () => {
      try { openAllocationForm(JSON.parse(element.dataset.allocationSuggestion)); } catch (error) { apiErrorToast(error); }
    }));
    for (const id of ['demand-search','inventory-search','allocation-search']) {
      const input = document.getElementById(id);
      if (input) input.addEventListener('input', () => filterRows(input));
    }
  }

  function filterRows(input) {
    const table = input.closest('.panel').querySelector('tbody');
    const term = input.value.trim().toLocaleLowerCase();
    $$('tr',table).forEach(row => row.classList.toggle('hidden',!row.textContent.toLocaleLowerCase().includes(term)));
  }

  function showModal(body) {
    const dialog = $('#modal-root');
    dialog.innerHTML = body;
    const heading = $('h2',dialog);
    if (heading) heading.id = 'modal-heading';
    dialog.showModal();
  }

  function closeModal() {
    const dialog = $('#modal-root');
    if (dialog.open) dialog.close();
    state.pendingAllocation = null;
  }

  function openDemand(id) {
    const demand = state.demands.find(item => item.id === id);
    if (!demand) return;
    const covered = coverage(demand);
    showModal(`<div class="modal-eyebrow">${h('requestRef',{id:demand.id})}</div><h2>${h('demandDetailTitle',{category:categoryName(demand.category),site:demand.organization})}</h2><p class="muted">${escapeHtml(regionName(demand.region))} · ${h('createdDate',{date:formatDate(demand.createdAt)})}</p><div class="modal-stat-grid"><div><b>${number(demand.gap)}</b><span>${h('stillNeeded')}</span></div><div><b>${demand.urgency}/3</b><span>${h('urgencyLevel')}</span></div><div><b>${percent(covered)}</b><span>${h('coveredLabel')}</span></div></div><div class="modal-actions"><button class="secondary-button" data-close-modal>${h('close')}</button>${state.user.role === 'COORDINATOR' ? `<button class="primary-button" data-modal-page="recommendations">${h('findMatch')} ${icon('i-arrow')}</button>` : ''}</div>`);
    $('[data-modal-page]')?.addEventListener('click', () => { closeModal(); activatePage('recommendations'); });
  }

  function openSupply(id) {
    const supply = state.supplies.find(item => item.id === id);
    if (!supply) return;
    const ready = supply.initialQuantity ? Math.round(supply.remainingQuantity / supply.initialQuantity * 100) : 0;
    showModal(`<div class="modal-eyebrow">${h('batchRef',{id:supply.id})}</div><h2>${escapeHtml(categoryName(supply.category))}</h2><p class="muted">${escapeHtml(supply.organization)} · ${escapeHtml(regionName(supply.region))}</p><div class="modal-stat-grid"><div><b>${number(supply.remainingQuantity)}</b><span>${h('availableUnits')}</span></div><div><b>${percent(ready)}</b><span>${h('remaining')}</span></div><div><b>${formatDate(supply.expiryDate,true)}</b><span>${h('expiryDate')}</span></div></div><div class="modal-actions"><button class="primary-button" data-close-modal>${h('done')}</button></div>`);
  }

  function openAllocation(id) {
    const allocation = state.allocations.find(item => item.id === id);
    if (!allocation) return;
    const options = allocation.status === 'PENDING_DELIVERY' ? [['IN_TRANSIT','inTransit'],['CANCELLED','cancelled']]
      : allocation.status === 'IN_TRANSIT' ? [['DELIVERED','delivered'],['CANCELLED','cancelled']] : [];
    const update = state.user.role === 'COORDINATOR' && options.length ? `<form id="allocation-status-form"><label class="field-label" for="allocation-status">${h('updateStatus')}</label><select class="select-input" id="allocation-status" name="status" required>${options.map(([value,key]) => `<option value="${value}">${h(key)}</option>`).join('')}</select><div class="modal-actions"><button class="secondary-button" type="button" data-close-modal>${h('close')}</button><button class="primary-button" type="submit">${h('save')}</button></div><p class="field-error" id="allocation-status-error" aria-live="polite"></p></form>` : `<div class="modal-actions"><button class="primary-button" data-close-modal>${h('close')}</button></div>`;
    showModal(`<div class="modal-eyebrow">${h('allocationRef',{id:allocation.id})}</div><h2>${h('allocationDetailTitle',{category:categoryName(allocation.category),site:allocation.destination || t('unknown')})}</h2><p class="muted">${escapeHtml(quantity(allocation.quantity,allocation.unit))} · ${escapeHtml(allocation.demandId)}</p><div class="allocation-stepper"><div class="step active"><span>✓</span>${h('confirmed')}</div><div class="step ${allocation.status !== 'PENDING_DELIVERY' ? 'active' : ''}"><span>${allocation.status === 'PENDING_DELIVERY' ? '2' : '✓'}</span>${h('inTransit')}</div><div class="step ${allocation.status === 'DELIVERED' ? 'active' : ''}"><span>${allocation.status === 'DELIVERED' ? '✓' : '3'}</span>${h('delivered')}</div></div>${update}`);
    $('#allocation-status-form')?.addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = $('button[type="submit"]',form);
      button.disabled = true;
      try {
        await api(`allocations/${encodeURIComponent(allocation.id)}/status`, {method:'PATCH',body:JSON.stringify({status:$('#allocation-status',form).value})});
        closeModal();
        toast('statusUpdated');
        await loadWorkspaceData();
      } catch (error) {
        $('#allocation-status-error').textContent = error.message;
        button.disabled = false;
      }
    });
  }

  function openAllocationForm(suggestion) {
    state.pendingAllocation = {...suggestion,idempotencyKey:crypto.randomUUID()};
    const demand = state.demands.find(item => item.id === suggestion.demandId);
    const supply = state.supplies.find(item => item.id === suggestion.supplyBatchId);
    showModal(`<div class="modal-eyebrow">${h('confirmAllocation')}</div><h2>${h('allocationDetailTitle',{category:categoryName(demand?.category || supply?.category),site:demand?.organization || t('unknown')})}</h2><p class="muted">${escapeHtml(suggestion.demandId)} · ${escapeHtml(suggestion.supplyBatchId)}</p><form id="confirm-allocation-form"><label class="field-label" for="allocation-quantity">${h('recommended')}</label><input class="text-input" id="allocation-quantity" name="quantity" type="number" min="1" max="${Number(suggestion.quantity)}" value="${Number(suggestion.quantity)}" required><p class="muted">${h('suggestedQuantityLimit',{count:number(suggestion.quantity)})}</p><p class="field-error" id="allocation-create-error" aria-live="polite"></p><div class="modal-actions"><button class="secondary-button" type="button" data-close-modal>${h('cancel')}</button><button class="primary-button" type="submit">${h('confirmAllocation')}</button></div></form>`);
  }

  async function submitAllocation(event) {
    event.preventDefault();
    const form = event.target;
    const quantityValue = Number($('#allocation-quantity',form).value);
    const pending = state.pendingAllocation;
    if (!pending || !Number.isInteger(quantityValue) || quantityValue < 1 || quantityValue > pending.quantity) return;
    const button = $('button[type="submit"]',form);
    button.disabled = true;
    try {
      await api('allocations',{method:'POST',body:JSON.stringify({
        idempotencyKey:pending.idempotencyKey,demandId:pending.demandId,supplyBatchId:pending.supplyBatchId,quantity:quantityValue
      })});
      closeModal();
      toast('allocationCreated');
      state.page = 'allocations';
      await loadWorkspaceData();
    } catch (error) {
      $('#allocation-create-error').textContent = error.message;
      button.disabled = false;
    }
  }

  function fieldError(id, key, params) {
    const input = document.getElementById(id);
    const message = document.getElementById(input.getAttribute('aria-describedby'));
    if (message) message.textContent = t(key, params);
    input.setAttribute('aria-invalid','true');
    input.focus();
  }

  function showForm(type) {
    const isDemand = type === 'demand';
    const isCoordinator = state.user.role === 'COORDINATOR';
    const categories = Object.keys(categoryKeys).map(code => `<option value="${code}">${escapeHtml(categoryName(code))}</option>`).join('');
    const regions = Object.keys(regionKeys).map(code => `<option value="${code}">${escapeHtml(regionName(code))}</option>`).join('');
    const organizationOptions = state.organizations.map(item => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)} · ${escapeHtml(regionName(item.region))}</option>`).join('');
    const organization = isDemand && isCoordinator ? `<label class="field-label" for="modal-organization">${h('destination')}</label><select class="select-input" id="modal-organization" name="organizationId" required>${organizationOptions || `<option value="" disabled selected>${h('noShelterOrganizations')}</option>`}</select>` : '';
    showModal(`<h2>${h(isDemand ? 'newDemand' : 'registerBatch')}</h2><form id="modal-form" novalidate>${organization}<label class="field-label" for="modal-category">${h('category')}</label><select class="select-input" id="modal-category" name="category">${categories}</select><div class="form-grid"><div><label class="field-label" for="modal-quantity">${h('quantity')}</label><input class="text-input" id="modal-quantity" name="quantity" type="number" min="1" aria-describedby="modal-quantity-error" required><div class="field-error" id="modal-quantity-error" aria-live="polite"></div></div><div><label class="field-label" for="modal-region">${h('region')}</label><select class="select-input" id="modal-region" name="region">${regions}</select></div></div>${isDemand ? `<div><label class="field-label" for="modal-urgency">${h('urgency')}</label><select class="select-input" id="modal-urgency" name="urgency"><option value="3">${h('urgent')}</option><option value="2">${h('high')}</option><option value="1">${h('standard')}</option></select></div>` : `<label class="field-label" for="modal-expiryDate">${h('expiryDate')}</label><input class="text-input" id="modal-expiryDate" name="expiryDate" type="date" min="${today()}" max="9999-12-31" aria-describedby="modal-expiryDate-error" required><div class="field-error" id="modal-expiryDate-error" aria-live="polite"></div>`}<p class="field-error" id="modal-api-error" aria-live="polite"></p><div class="modal-actions"><button type="button" class="secondary-button" data-close-modal>${h('cancel')}</button><button class="primary-button" type="submit">${h('save')} ${icon('i-arrow')}</button></div></form>`);
    if (isDemand && isCoordinator && !state.organizations.length) $('button[type="submit"]',$('#modal-form')).disabled = true;
    $('#modal-form').addEventListener('submit',async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = Object.fromEntries(new FormData(form));
      const quantityValue = Number(data.quantity);
      for (const input of $$('[aria-invalid="true"]',form)) {
        input.removeAttribute('aria-invalid');
        const message = document.getElementById(input.getAttribute('aria-describedby'));
        if (message) message.textContent = '';
      }
      $('#modal-api-error').textContent = '';
      if (!Number.isInteger(quantityValue) || quantityValue < 1) return fieldError('modal-quantity','invalidQuantity');
      if (isDemand && isCoordinator && !state.organizations.some(item => item.id === data.organizationId)) {
        $('#modal-api-error').textContent = t('noShelterOrganizations');
        return;
      }
      if (!isDemand && (!data.expiryDate || data.expiryDate < today())) return fieldError('modal-expiryDate','invalidExpiry',{date:today()});
      const payload = {
        ...(isDemand && isCoordinator ? {organizationId:data.organizationId} : {}),
        category:data.category,unit:categoryUnits[data.category],quantity:quantityValue,region:data.region,
        ...(isDemand ? {urgency:Number(data.urgency)} : {expiryDate:data.expiryDate})
      };
      const submit = $('button[type="submit"]',form);
      submit.disabled = true;
      try {
        await api(isDemand ? 'demands' : 'supplies',{method:'POST',body:JSON.stringify(payload)});
        closeModal();
        toast(isDemand ? 'needLogged' : 'batchRegistered');
        state.page = isDemand ? 'demands' : 'inventory';
        await loadWorkspaceData();
      } catch (error) {
        $('#modal-api-error').textContent = error.message;
        submit.disabled = false;
      }
    });
  }

  async function markNotificationRead(id) {
    try {
      await api(`notifications/${encodeURIComponent(id)}/read`,{method:'PATCH'});
      await loadWorkspaceData();
    } catch (error) { apiErrorToast(error); }
  }

  async function markAllNotificationsRead() {
    const unread = state.notices.filter(notification => !notification.readAt);
    try {
      await Promise.all(unread.map(notification => api(`notifications/${encodeURIComponent(notification.id)}/read`,{method:'PATCH'})));
      await loadWorkspaceData();
      toast('allRead');
    } catch (error) { apiErrorToast(error); }
  }

  async function handleAction(action, element) {
    if (action === 'new-demand') {
      if (state.user.role === 'COORDINATOR' && !state.organizationsLoaded) {
        const activeUser = state.user;
        try {
          const organizations = await api('organizations/shelters');
          if (state.user !== activeUser) return;
          state.organizations = organizations;
          state.organizationsLoaded = true;
        } catch (error) { apiErrorToast(error); return; }
      }
      return showForm('demand');
    }
    if (action === 'new-supply') return showForm('supply');
    if (action === 'mark-read') return markAllNotificationsRead();
    if (action === 'refresh-recommendations') return loadComparison();
    if (action === 'recommend-from-modal') { closeModal(); return activatePage('recommendations'); }
    if (action === 'refresh') {
      try { await loadWorkspaceData(); toast('refreshed'); if (state.page === 'recommendations') await loadComparison(); }
      catch (error) { apiErrorToast(error); }
    }
    if (element?.dataset.page) activatePage(element.dataset.page);
  }

  function initials(name) { return (name || 'RM').split(/\s+/).map(part => part[0]).slice(0,2).join('').toUpperCase(); }

  function setNavOpen(open) {
    const button = $('#mobile-menu');
    if (!button) return;
    $('.sidebar').classList.toggle('open',open);
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label',t(open ? 'closeNavigation' : 'openNavigation'));
  }

  $('#modal-root').addEventListener('click',event => {
    const dialog = event.currentTarget;
    const target = event.target;
    if (target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeModal();
    } else if (target.closest('[data-close-modal]')) closeModal();
    else if (target.closest('[data-action]')) handleAction(target.closest('[data-action]').dataset.action,target.closest('[data-action]'));
  });

  $('#login-form').addEventListener('submit',async event => {
    event.preventDefault();
    const username = $('#username').value.trim();
    const password = $('#password').value;
    for (const id of ['username','password']) {
      document.getElementById(id).removeAttribute('aria-invalid');
      document.getElementById(`${id}-error`).textContent = '';
    }
    if (!username) return fieldError('username','missingUsername');
    if (!password) return fieldError('password','missingPassword');
    const button = $('#login-button');
    if (button.disabled) return;
    button.disabled = true;
    button.querySelector('.spinner').hidden = false;
    try {
      await login(username,password);
      renderShell();
      $('#page-heading')?.focus({preventScroll:true});
    } catch (error) {
      const key = error.status === 401 || error.status === 403 ? 'invalidCredentials' : error.status === 400 ? 'invalidLoginInput' : 'loginUnavailable';
      fieldError('password',key);
    } finally {
      button.disabled = false;
      button.querySelector('.spinner').hidden = true;
    }
  });

  $$('.demo-grid button').forEach(button => button.addEventListener('click',() => {
    $('#username').value = button.dataset.demoUser;
    $('#password').value = '';
    $('#password').focus();
  }));

  $('.password-toggle').addEventListener('click',() => {
    const input = $('#password');
    input.type = input.type === 'password' ? 'text' : 'password';
    updatePasswordToggle();
  });

  $('#mobile-menu').addEventListener('click',() => {
    const open = $('#mobile-menu').getAttribute('aria-expanded') !== 'true';
    setNavOpen(open);
    if (open) ($('#main-nav [aria-current="page"]') || $('#main-nav button'))?.focus();
  });
  $('.sidebar').addEventListener('keydown',event => {
    if (event.key === 'Escape' && $('#mobile-menu').getAttribute('aria-expanded') === 'true') {
      setNavOpen(false);
      $('#mobile-menu').focus();
    }
  });
  $('#refresh-button').addEventListener('click',() => handleAction('refresh'));
  $('#notification-button').addEventListener('click',() => activatePage('notifications'));
  $('#page-content').addEventListener('change',event => {
    const {name,value} = event.target;
    if (name === 'language') setLanguage(value);
    if (name === 'weight-mode' && Object.hasOwn(weightProfiles,value)) {
      state.compareMode = value;
      renderPage();
      $(`input[name="weight-mode"][value="${value}"]`)?.focus({preventScroll:true});
    }
  });
  $('#user-menu').addEventListener('click',() => {
    showModal(`<h2>${h('account')}</h2><p class="muted">${escapeHtml(state.user?.username || '')} · ${h(roleMessage())}</p><div class="modal-actions"><button class="secondary-button" data-close-modal>${h('stayHere')}</button><button class="primary-button" data-action="logout">${h('signOut')} ${icon('i-logout')}</button></div>`);
    $('#modal-root [data-action="logout"]').addEventListener('click',logout);
  });

  function bindModalActions() {
    $('#modal-root').addEventListener('submit',event => {
      if (event.target.id === 'confirm-allocation-form') submitAllocation(event);
    });
  }

  function restoreSession() {
    try { state.token = sessionStorage.getItem(tokenKey); } catch { state.token = null; }
    if (!state.token) return;
    api('auth/me').then(user => {
      state.user = mapUser(user);
      renderShell();
    }).catch(() => clearSession());
  }

  renderLanguage();
  bindModalActions();
  restoreSession();
})();
