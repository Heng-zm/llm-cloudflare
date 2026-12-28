var state = { overview: null, logs: [], logsLoaded: false, filter: 'all', keyFilter: 'all', search: '', page: 1, pageSize: 50, lastKey: '', loading: false, reloadQueued: false, retryTimer: null, authUser: '', sessionExpires: '', diagView: 'latest', lastDiag: null };
var toastTimer;
function $(id){ return document.getElementById(id); }
function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function num(n){ return Number(n || 0).toLocaleString(); }
function fmtTime(s){
  if(!s) return '—';
  var d = new Date(s);
  if(isNaN(d.getTime())) return '—';
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function fmtDuration(ms){
  var n = Number(ms || 0);
  if(n < 1000) return n + ' ms';
  return (n / 1000).toFixed(2) + ' s';
}
function prefersReducedMotion(){
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function toast(message, type){
  var el = $('toast');
  el.textContent = message;
  el.className = 'toast show ' + (type || 'ok');
  void el.offsetWidth;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ el.classList.remove('show'); }, 3200);
}
function copyToClipboard(text){
  function fallbackCopy(){
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      if(ok) return Promise.resolve();
      return Promise.reject(new Error('copy failed'));
    } catch(e){ return Promise.reject(e); }
  }
  if(navigator.clipboard && window.isSecureContext){
    return navigator.clipboard.writeText(text).catch(fallbackCopy);
  }
  return fallbackCopy();
}
function flashLabel(btn, label, ms){
  if(!btn) return;
  if(!btn.dataset.label) btn.dataset.label = btn.textContent;
  var orig = btn.dataset.label;
  btn.textContent = label;
  clearTimeout(btn._flashTimer);
  btn._flashTimer = setTimeout(function(){ btn.textContent = orig; }, ms || 1600);
}
function setLoginError(message){
  var el = $('login-error');
  if(message){ el.textContent = message; el.classList.remove('hidden'); }
  else { el.textContent = ''; el.classList.add('hidden'); }
}
function setLoginBusy(busy, label){
  $('login-user').disabled = busy;
  $('login-pass').disabled = busy;
  $('pw-toggle').disabled = busy;
  $('login-submit').disabled = busy;
  $('login-submit').textContent = label || (busy ? 'Signing in…' : 'Sign in');
}
function resetProviderToggle(){
  var input = $('providerkey');
  var btn = document.querySelector('[data-toggle-secret="providerkey"]');
  if(input) input.type = 'password';
  if(btn){ btn.textContent = 'Show'; btn.setAttribute('aria-label', 'Show provider API key'); btn.setAttribute('aria-pressed', 'false'); }
}
function showLogin(message){
  if(confirmDialog && confirmDialog.open) settleConfirm(false);
  if(requestDialog && requestDialog.open) requestDialog.close();
  if(keyDialog && keyDialog.open) keyDialog.close();
  if(topupDialog && topupDialog.open) topupDialog.close();
  document.documentElement.classList.remove('dialog-open');
  if(typeof adminRealtime !== 'undefined' && adminRealtime) adminRealtime.disconnect();
  state.authUser = '';
  state.sessionExpires = '';
  state.lastKey = '';
  state.lastDiag = null;
  state.reloadQueued = false;
  pendingLiveReload = false;
  if(state.retryTimer){ clearTimeout(state.retryTimer); state.retryTimer = null; }
  state.loading = false;
  state.overview = null;
  state.logs = [];
  state.logsLoaded = false;
  var lastKeyEl = $('keyvalue');
  if(lastKeyEl) lastKeyEl.textContent = '';
  var newKeyWrap = $('newkey');
  if(newKeyWrap) newKeyWrap.classList.add('hidden');
  $('app-header').classList.add('hidden');
  $('app-subnav').classList.add('hidden');
  $('app-main').classList.add('hidden');
  $('login-view').classList.remove('hidden');
  $('login-view').removeAttribute('hidden');
  var skipToLogin = $('skip-link');
  if(skipToLogin) skipToLogin.setAttribute('href', '#login-view');
  setLoginBusy(false, 'Sign in');
  setLoginError(message || '');
  setTimeout(function(){
    if($('login-view').classList.contains('hidden')) return;
    if(!$('login-user').value.trim()) $('login-user').focus();
    else $('login-pass').focus();
  }, 0);
}
function enterDashboard(user, expiresAt){
  state.authUser = user || 'admin';
  state.sessionExpires = expiresAt || '';
  $('admin-user-label').textContent = state.authUser;
  $('admin-user').title = 'Signed in as ' + state.authUser + (state.sessionExpires ? ' · session expires ' + fmtTime(state.sessionExpires) : '');
  $('session-expires').textContent = state.sessionExpires ? fmtTime(state.sessionExpires) : '—';
  setLoginError('');
  $('login-pass').value = '';
  $('login-pass').type = 'password';
  $('pw-toggle').textContent = 'Show';
  $('pw-toggle').setAttribute('aria-label', 'Show password');
  $('pw-toggle').setAttribute('aria-pressed', 'false');
  $('login-view').classList.add('hidden');
  var skipToApp = $('skip-link');
  if(skipToApp) skipToApp.setAttribute('href', '#app-main');
  $('app-header').classList.remove('hidden');
  $('app-subnav').classList.remove('hidden');
  $('app-main').classList.remove('hidden');
  setLoginBusy(false, 'Sign in');
  try { window.scrollTo(0, 0); } catch(e){}
  window.dispatchEvent(new Event('resize'));
  if(window.__updateNav) window.__updateNav();
  load(true);
  if(typeof adminRealtime !== 'undefined' && adminRealtime) adminRealtime.connect();
}
async function checkSession(){
  try {
    var r = await fetch('/admin/api/session', { cache: 'no-store', credentials: 'same-origin' });
    var d = await r.json().catch(function(){ return null; });
    if(r.ok && d && d.authenticated){
      enterDashboard(d.user, d.expires_at);
      return;
    }
    var message = '';
    if(!r.ok && d && d.error && d.error.message) message = d.error.message;
    else if(!r.ok && r.status !== 401) message = 'Admin session check failed (' + r.status + ').';
    showLogin(message);
  } catch(e){
    showLogin('Network error — could not reach the admin API. Check that the Worker is running and try again.');
  }
}
async function api(path, opts){
  opts = opts || {};
  var headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  var r;
  try {
    r = await fetch('/admin' + path, Object.assign({ credentials: 'same-origin' }, opts, { headers: headers }));
  } catch(e){
    throw new Error('Network error — the Worker may be offline.');
  }
  var d = await r.json().catch(function(){ return null; });
  if(r.status === 401){
    var authErr = new Error('Your admin session has expired. Sign in again.');
    authErr.auth = true;
    showLogin(authErr.message);
    throw authErr;
  }
  if(r.status === 503 && d && d.error && d.error.code === 'admin_not_configured'){
    throw new Error(d.error.message || 'Admin access is not configured.');
  }
  if(!r.ok){
    var msg = d && d.error;
    if(msg && typeof msg === 'object') msg = msg.message || 'Request failed';
    var err = new Error(msg || ('Admin API error (' + r.status + ')'));
    err.status = r.status;
    throw err;
  }
  if(d == null) throw new Error('Unexpected non-JSON response from the admin API.');
  return d;
}
function renderStats(d){
  var t = d.totals || {};
  var total = Number(t.requests || 0);
  var errors = Number(t.errors || 0);
  var keys = d.keys || [];
  var activeCount = keys.filter(function(k){ return !k.revoked_at; }).length;
  $('requests').textContent = num(total);
  $('requests-sub').textContent = total ? (Math.max(0, (total - errors) / total * 100).toFixed(1) + '% success') : 'No requests yet';
  $('errors').textContent = num(errors);
  $('errors-sub').textContent = total ? (errors / total * 100).toFixed(1) + '% error rate' : 'No errors';
  $('tokens').textContent = num(t.tokens);
  $('tokens-sub').textContent = num(t.prompt_tokens) + ' prompt · ' + num(t.completion_tokens) + ' completion';
  $('active').textContent = num(activeCount);
  $('active-sub').textContent = keys.length + ' total · ' + (keys.length - activeCount) + ' revoked';
  $('avg-duration').textContent = total ? fmtDuration(t.avg_duration_ms || 0) : '—';
}
function utcDay(offset){
  var d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
function renderChart(d){
  var booted = state.chartBooted;
  var map = {};
  (d.activity || []).forEach(function(row){ map[row.day] = row; });
  var days = [];
  var totalRequests = 0, totalTokens = 0, max = 0;
  for(var i = -13; i <= 0; i++){
    var day = utcDay(i);
    var row = map[day] || {};
    var req = Number(row.requests || 0);
    var tok = Number(row.tokens || 0);
    totalRequests += req;
    totalTokens += tok;
    if(req > max) max = req;
    days.push({ day: day, requests: req, tokens: tok });
  }
  $('activity-requests').textContent = num(totalRequests);
  $('activity-tokens').textContent = num(totalTokens);
  $('chart').innerHTML = days.map(function(x, idx){
    var pct = max && x.requests ? Math.max(4, Math.round(x.requests / max * 100)) : 0;
    var cls = 'bar' + (x.requests ? '' : ' zero') + (booted ? '' : ' bar-in');
    var title = x.day + ' · ' + num(x.requests) + ' request' + (x.requests === 1 ? '' : 's') + ' · ' + num(x.tokens) + ' tokens';
    var today = idx === days.length - 1 ? ' today' : '';
    return '<div class="bar-col' + today + '" role="img" aria-label="' + esc(title) + '" title="' + esc(title) + '"><div class="bar-track"><div class="' + cls + '" style="height:' + pct + '%"></div></div><span class="bar-label">' + esc(x.day.slice(5)) + '</span></div>';
  }).join('');
  state.chartBooted = true;
}
function renderSettings(d, force){
  var s = d.settings || {};
  if(force){
    $('base').value = s.base_url || 'https://api.tokenrouter.com/v1';
    $('model').value = s.default_model || 'deepseek/deepseek-v4.1-flash-1214-free';
    $('allowedmodels').value = s.allowed_models || '';
  }
  var status = $('providerkey-status');
  status.className = 'inline-status ' + (d.provider_key_configured ? 'ok' : 'missing');
  $('providerkey-status-text').textContent = d.provider_key_configured
    ? 'Provider key configured'
    : 'Provider key not configured';
  var db = d.database || {};
  var dbChip = $('db-chip');
  var dbLabel = $('db-backend');
  if(dbLabel){
    var dbName = db.backend === 'supabase' ? 'Supabase' : db.backend === 'd1' ? 'Cloudflare D1' : '—';
    var dbFailover = Boolean(db.failover_active);
    dbLabel.textContent = dbFailover ? dbName + ' (failover)' : dbName;
    if(dbChip){
      dbChip.className = 'base-chip db-chip' + ((db.warning || dbFailover) ? ' is-warn' : '');
      var dbTitle = 'Active gateway database: ' + dbName;
      if(db.primary_backend) dbTitle += ' · primary: ' + (db.primary_backend === 'supabase' ? 'Supabase' : 'Cloudflare D1');
      if(db.override && db.override !== 'auto') dbTitle += ' · DB_BACKEND=' + db.override;
      if(db.failover_enabled && !dbFailover) dbTitle += ' · automatic D1 failover armed';
      if(db.standby_mirror_enabled) dbTitle += ' · Supabase standby mirroring active';
      if(dbFailover){
        if(db.failover_reason) dbTitle += ' · failover: ' + db.failover_reason;
        if(db.failover_since) dbTitle += ' since ' + db.failover_since;
        if(db.failover_retry_at) dbTitle += ' · retry ' + db.failover_retry_at;
        if(db.failover_message) dbTitle += ' · ' + db.failover_message;
      }
      if(db.last_recovery_at) dbTitle += ' · last recovery: ' + db.last_recovery_at;
      if(db.last_switch_migration_at) dbTitle += ' · last switch migration: ' + db.last_switch_migration_at;
      if(db.standby_sync_error) dbTitle += ' · standby sync error: ' + db.standby_sync_error;
      if(db.switch_migration_error) dbTitle += ' · switch migration error: ' + db.switch_migration_error;
      if(db.override && db.override !== 'auto' && db.configured_backend && db.configured_backend !== db.backend) dbTitle += ' · configured: ' + db.configured_backend;
      if(db.warning) dbTitle += ' — ' + db.warning;
      dbChip.title = dbTitle;
    }
  }
}
function currentPeriod(){ return new Date().toISOString().slice(0, 7); }
function fmtLimit(rpm){
  var n = Number(rpm || 0);
  return n > 0 ? num(n) + '/min' : 'Unlimited';
}
function rateLimitText(rpm){
  var n = Number(rpm || 0);
  return 'Rate: ' + (n > 0 ? num(n) + ' req/min' : 'Unlimited');
}
function budgetCell(k, showRate){
  if(showRate == null) showRate = true;
  if(k.tokens_used_month == null) return '—';
  var budget = Number(k.monthly_token_budget || 0);
  var used = k.usage_period === currentPeriod() ? Number(k.tokens_used_month || 0) : 0;
  var rate = showRate ? rateLimitText(k.rate_limit_rpm) : '';
  if(budget > 0){
    var rawPct = used / budget * 100;
    var pct = Math.min(100, Math.max(0, rawPct));
    var cls = rawPct >= 100 ? ' full' : rawPct >= 80 ? ' warn' : '';
    var label = num(used) + ' of ' + num(budget) + ' tokens used this month (UTC)';
    var pctText = rawPct > 100 ? 'Over budget' : rawPct >= 100 ? 'Budget reached' : Math.round(rawPct) + '% used';
    var pctHtml = rawPct >= 80 ? '<em class="' + (rawPct >= 100 ? 'over' : 'near') + '">' + esc(pctText) + '</em>' : esc(pctText);
    var sub = pctHtml + (rate ? ' · ' + esc(rate) : '');
    return '<div class="budget" title="' + esc(label) + '">' +
      '<span class="budget-num"><b>' + esc(num(used)) + '</b> <span class="budget-sep">/</span> ' + esc(num(budget)) + '</span>' +
      '<div class="meter' + cls + '" role="img" aria-label="' + esc(Math.round(pct) + '% of monthly token budget used') + '"><span style="width:' + pct.toFixed(1) + '%"></span></div>' +
      (showRate ? '<span class="budget-sub">' + sub + '</span>' : '') +
    '</div>';
  }
  return '<div class="budget" title="' + esc(num(used) + ' tokens used this month (UTC) · no monthly token limit') + '">' +
    '<span class="budget-num"><b>' + esc(num(used)) + '</b> tokens used</span>' +
    (showRate ? '<span class="budget-sub">' + esc(rate) + '</span>' : '') +
  '</div>';
}
var ICON_KEY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="4"/><path d="m10.3 12.7 8.2-8.2"/><path d="m16 7 2.5 2.5"/><path d="m13.5 9.5 2 2"/></svg>';
var ICON_ROTATE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
var ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';
function activityCell(k){
  var last = k.last_used_at
    ? '<span class="activity-main" title="' + esc(fmtFullTime(k.last_used_at)) + '">' + esc(fmtTime(k.last_used_at)) + '</span>'
    : '<span class="activity-main none">Never used</span>';
  return '<div class="activity">' + last +
    '<span class="activity-sub" title="' + esc(fmtFullTime(k.created_at)) + '">Created ' + esc(fmtTime(k.created_at)) + '</span></div>';
}
function keyActionsHTML(k){
  var id = esc(k.id);
  var name = esc(k.name || 'API key');
  var html = '<button type="button" class="secondary small" data-view-key="' + id + '" title="View this key and its client connections">View key</button>';
  if(k.revoked_at){
    html += '<button type="button" class="small icon-action danger-action" data-delete-key="' + id + '" aria-label="Delete key ' + name + '" title="Delete revoked key">' + ICON_TRASH + '<span class="btn-label">Delete</span></button>';
    return html;
  }
  html += '<button type="button" class="secondary small icon-action" data-rename-key="' + id + '" aria-label="Rename key ' + name + '" title="Rename this key">' + ICON_PENCIL + '<span class="btn-label">Rename</span></button>';
  if(Number(k.monthly_token_budget || 0) > 0){
    html += '<button type="button" class="small accent-btn" data-topup-key="' + id + '" title="Add tokens to this key\'s monthly budget">Add tokens</button>';
  }
  html += '<span class="action-sep" aria-hidden="true"></span>';
  html += '<button type="button" class="secondary small icon-action" data-rotate-key="' + id + '" aria-label="Rotate key ' + name + '" title="Rotate key — issue a new secret">' + ICON_ROTATE + '<span class="btn-label">Rotate</span></button>';
  html += '<button type="button" class="small icon-action danger-action" data-revoke="' + id + '" aria-label="Revoke key ' + name + '" title="Revoke key">' + ICON_TRASH + '<span class="btn-label">Revoke</span></button>';
  return html;
}
var ICON_PENCIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>';
function findKeyRow(id){
  var keys = (state.overview && state.overview.keys) || [];
  for(var i = 0; i < keys.length; i++){
    if(String(keys[i].id) === String(id)) return keys[i];
  }
  return null;
}
function startKeyRename(id){
  var k = findKeyRow(id);
  if(!k || k.revoked_at) return;
  var row = document.querySelector('#keys [data-rename-key="' + String(id).replace(/"/g, '\\"') + '"]');
  row = row ? row.closest('tr') : null;
  if(!row) return;
  var nameEl = row.querySelector('.key-name');
  if(!nameEl || row.querySelector('.key-rename-input')) return;
  var input = document.createElement('input');
  input.type = 'text';
  input.className = 'key-rename-input';
  input.value = k.name || '';
  input.maxLength = 80;
  input.setAttribute('aria-label', 'Rename key');
  nameEl.replaceWith(input);
  input.focus();
  input.select();
  var settled = false;
  async function commit(){
    if(settled) return;
    settled = true;
    var name = String(input.value || '').trim();
    if(!name || name === (k.name || '')){
      if(state.overview) renderKeys(state.overview);
      return;
    }
    input.disabled = true;
    try {
      var d = await api('/api/keys/' + encodeURIComponent(id) + '/rename', { method: 'POST', body: JSON.stringify({ name: name }) });
      toast('Key renamed to "' + (d.name || name) + '".', 'ok');
      await load(false);
    } catch(e){
      if(e && e.auth) return;
      toast(e.message || 'Could not rename key', 'err');
      input.disabled = false;
      input.focus();
    }
  }
  input.addEventListener('keydown', function(ev){
    if(ev.key === 'Enter'){ ev.preventDefault(); commit(); }
    else if(ev.key === 'Escape'){ ev.preventDefault(); settled = true; if(state.overview) renderKeys(state.overview); }
  });
  input.addEventListener('blur', function(){ if(!settled) commit(); });
}
function keyClientsMap(d){
  var map = Object.create(null);
  ((d && d.clients) || []).forEach(function(row){
    var id = String(row.api_key_id || '');
    if(!id) return;
    if(!map[id]) map[id] = [];
    map[id].push(row);
  });
  Object.keys(map).forEach(function(id){
    map[id].sort(function(a, b){
      var r = Number(b.requests || 0) - Number(a.requests || 0);
      if(r) return r;
      return String(b.last_seen || '').localeCompare(String(a.last_seen || ''));
    });
  });
  return map;
}
function clientChips(list, max){
  if(!list || !list.length) return '—';
  max = max || 2;
  var shown = list.slice(0, max);
  var extra = list.length - shown.length;
  var all = list.map(function(c){
    return (c.client_name || 'Unknown') + ' · ' + num(c.requests) + ' req · last seen ' + fmtTime(c.last_seen);
  }).join('\n');
  var html = shown.map(function(c){
    var tip = (c.client_name || 'Unknown') + ' · ' + num(c.requests) + ' request' + (Number(c.requests) === 1 ? '' : 's') + ' · last seen ' + fmtTime(c.last_seen);
    return '<span class="client-chip" title="' + esc(tip) + '">' + esc(c.client_name || 'Unknown') + '</span>';
  }).join('');
  if(extra > 0) html += '<span class="client-chip more" title="' + esc(all) + '">+' + extra + '</span>';
  return '<div class="client-chips" title="' + esc(all) + '">' + html + '</div>';
}
function renderKeys(d){
  var keys = d.keys || [];
  var clientsByKey = keyClientsMap(d);
  var active = keys.filter(function(k){ return !k.revoked_at; }).length;
  var shown = keys.filter(function(k){
    if(state.keyFilter === 'active') return !k.revoked_at;
    if(state.keyFilter === 'revoked') return !!k.revoked_at;
    return true;
  });
  var hint = keys.length + ' total · ' + active + ' active';
  if(state.keyFilter !== 'all') hint = 'Showing ' + shown.length + ' ' + state.keyFilter + ' · ' + hint;
  $('keys-hint').textContent = hint;
  $('keys').innerHTML = shown.map(function(k){
    var status = k.revoked_at ? '<span class="pill bad">Revoked</span>' : '<span class="pill">Active</span>';
    return '<tr' + (k.revoked_at ? ' class="is-revoked"' : '') + '>' +
      '<td data-label="Key"><div class="key-cell"><span class="key-avatar" aria-hidden="true">' + ICON_KEY + '</span>' +
        '<div class="key-copy"><div class="key-name-row"><span class="key-name" title="' + esc(k.name) + '">' + esc(k.name) + '</span>' + status + '</div>' +
        '<code class="key-prefix" title="' + esc(k.key_prefix + '…') + '">' + esc(k.key_prefix) + '…</code></div></div></td>' +
      '<td data-label="Clients">' + clientChips(clientsByKey[String(k.id)], 2) + '</td>' +
      '<td data-label="Usage &amp; limits">' + budgetCell(k) + '</td>' +
      '<td data-label="Activity">' + activityCell(k) + '</td>' +
      '<td data-label="Actions"><div class="row-actions">' + keyActionsHTML(k) + '</div></td></tr>';
  }).join('') || '<tr><td colspan="5" class="empty">' + (keys.length ? 'No ' + esc(state.keyFilter) + ' API keys.' : 'No API keys yet — create your first key above.') + '</td></tr>';
}
function renderClients(d){
  var rows = (d && d.clients) || [];
  var byClient = Object.create(null);
  rows.forEach(function(row){
    var name = row.client_name || 'Unknown';
    if(!byClient[name]) byClient[name] = { name: name, requests: 0, last_seen: '', keys: Object.create(null) };
    byClient[name].requests += Number(row.requests || 0);
    if(!byClient[name].last_seen || String(row.last_seen || '') > byClient[name].last_seen) byClient[name].last_seen = row.last_seen || '';
    if(row.api_key_id) byClient[name].keys[String(row.api_key_id)] = row.api_key_id;
  });
  var list = Object.keys(byClient).map(function(name){ return byClient[name]; }).sort(function(a, b){
    var r = b.requests - a.requests;
    if(r) return r;
    return String(b.last_seen || '').localeCompare(String(a.last_seen || ''));
  });
  var totalRequests = list.reduce(function(sum, c){ return sum + c.requests; }, 0);
  $('clients-summary').textContent = list.length
    ? list.length + ' client' + (list.length === 1 ? '' : 's') + ' · ' + num(totalRequests) + ' tagged request' + (totalRequests === 1 ? '' : 's')
    : 'No tagged requests yet';
  if(!list.length){
    $('clients-grid').innerHTML = '<div class="clients-empty">No client connections recorded yet. Requests are tagged from the <code>X-Gateway-Client</code> header, client <code>Originator</code> / <code>User-Agent</code> headers (Claude Code, Codex CLI, OpenCode, Cursor, SDKs, curl), or the browser page that sent them.</div>';
    return;
  }
  $('clients-grid').innerHTML = list.map(function(c){
    var keyNames = Object.keys(c.keys).map(function(id){
      var k = findKeyRow(id);
      return k ? (k.name || 'Unnamed key') : 'Deleted key';
    });
    var chips = keyNames.map(function(name){
      return '<span class="client-chip" title="' + esc(name) + '">' + esc(name) + '</span>';
    }).join('');
    return '<div class="client-card">' +
      '<div class="client-card-top"><div class="client-card-name">' + esc(c.name) + '</div><div class="client-card-count">' + esc(num(c.requests)) + ' req</div></div>' +
      '<div class="client-card-meta">Last seen ' + esc(fmtTime(c.last_seen)) + ' · ' + esc(keyNames.length) + ' key' + (keyNames.length === 1 ? '' : 's') + '</div>' +
      (chips ? '<div class="client-chips">' + chips + '</div>' : '') +
    '</div>';
  }).join('');
}
function statusPill(status){
  var s = Number(status || 0);
  var cls = s >= 500 ? 'bad' : (s >= 400 ? 'warn' : '');
  return '<span class="pill ' + cls + '">' + esc(s) + '</span>';
}
var DIAG_VIEW_HINTS = {
  latest: 'Inspect the most recent failed request.',
  recent: 'Choose any failed request from loaded logs.',
  summary: 'Group failures by upstream error code.'
};
function diagErrorsFromData(d){
  var all = state.logsLoaded ? state.logs : ((d && d.requests) || []);
  return all.filter(function(r){
    return Number(r.status || 0) >= 400 || !!(r.error_code || r.error_type || r.error_message);
  });
}
function diagErrorRow(r, sideText){
  var code = r.error_code || r.error_type || '';
  var endpoint = (String(r.method || '') + ' ' + String(r.path || '')).trim();
  var meta = [r.model || '—', fmtFullTime(r.created_at)].concat(endpoint ? [endpoint] : []).join(' · ');
  var idAttr = r.id != null && String(r.id) !== '' ? ' data-diag-open="' + esc(String(r.id)) + '"' : '';
  return '<button type="button" class="diag-row"' + idAttr + '>' +
    '<span class="diag-row-main">' +
      '<span class="diag-row-top">' + statusPill(r.status) + (code ? '<span class="diag-row-title">' + esc(code) + '</span>' : '') + '</span>' +
      '<span class="diag-row-meta">' + esc(meta) + '</span>' +
      '<span class="diag-row-msg">' + esc(r.error_message || r.hint || 'No upstream error message was stored for this request.') + '</span>' +
    '</span>' +
    '<span class="diag-row-side">' + esc(sideText) + '</span>' +
  '</button>';
}
function renderDiagnostics(d){
  if(d) state.lastDiag = d;
  var data = state.lastDiag || {};
  var x = data.last_error;
  var errors = diagErrorsFromData(data);
  $('diag-summary').textContent = x
    ? ('Latest error ' + fmtTime(x.created_at) + ' · ' + errors.length + ' error' + (errors.length === 1 ? '' : 's') + ' in loaded logs')
    : (errors.length ? (errors.length + ' error' + (errors.length === 1 ? '' : 's') + ' in loaded logs') : 'No errors logged');
  renderDiagnosticsView();
}
function renderDiagnosticsView(){
  var data = state.lastDiag || {};
  var x = data.last_error;
  var errors = diagErrorsFromData(data);
  var view = DIAG_VIEW_HINTS[state.diagView] ? state.diagView : 'latest';
  var wrap = $('diag-views');
  if(wrap){
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-diag-view]'), function(btn){
      var active = btn.getAttribute('data-diag-view') === view;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  var hint = $('diag-view-hint');
  if(hint) hint.textContent = DIAG_VIEW_HINTS[view];
  var el = $('diag-content');
  if(view === 'latest'){
    if(!x){
      el.innerHTML = '<div class="diag-empty">No failed requests have been logged yet. When the provider or gateway returns an error, its status, code, type, message and suggested action appear here.</div>';
      return;
    }
    var status = Number(x.status || 0);
    el.innerHTML =
      '<div class="diag-grid">' +
        '<div class="diag-item"><div class="diag-label">HTTP status</div><div class="diag-value">' + statusPill(status) + '</div></div>' +
        '<div class="diag-item"><div class="diag-label">Error code</div><div class="diag-value mono">' + esc(x.error_code || '—') + '</div></div>' +
        '<div class="diag-item"><div class="diag-label">Error type</div><div class="diag-value mono">' + esc(x.error_type || '—') + '</div></div>' +
        '<div class="diag-item"><div class="diag-label">Model · time</div><div class="diag-value">' + esc((x.model || '—') + ' · ' + fmtTime(x.created_at)) + '</div></div>' +
      '</div>' +
      '<div class="diag-message">' + esc(x.error_message || 'No upstream error message was stored for this request.') + '</div>' +
      (x.hint ? '<div class="diag-hint"><strong>Suggested action:</strong> ' + esc(x.hint) + '</div>' : '') +
      (x.id != null && String(x.id) !== '' ? '<div class="diag-actions"><button type="button" class="ghost small" data-diag-open="' + esc(String(x.id)) + '">Open full request detail</button></div>' : '') +
      '<p class="help">Diagnostics are stored with each failed chat request (status, code, type, and a sanitized upstream message up to 500 characters). Model, key, and provider details are never shown on the public user page.</p>';
    return;
  }
  if(!errors.length){
    el.innerHTML = '<div class="diag-empty">No failed requests are loaded yet. Once the provider or gateway returns an error, choose it here to inspect its details.</div>';
    return;
  }
  if(view === 'recent'){
    var limit = 25;
    var rows = errors.slice(0, limit).map(function(r){ return diagErrorRow(r, 'Inspect →'); }).join('');
    el.innerHTML = '<div class="diag-list">' + rows + '</div>' +
      (errors.length > limit ? '<p class="help">Showing the latest ' + limit + ' of ' + num(errors.length) + ' errors in loaded logs.</p>' : '');
    return;
  }
  var groups = Object.create(null);
  errors.forEach(function(r){
    var statusCode = Number(r.status || 0);
    var code = r.error_code || r.error_type || ('HTTP ' + (statusCode || 'error'));
    if(!groups[code]) groups[code] = { code: code, count: 0, statuses: Object.create(null), latest: r };
    var g = groups[code];
    g.count++;
    if(statusCode) g.statuses[statusCode] = (g.statuses[statusCode] || 0) + 1;
    if(String(r.created_at || '') > String(g.latest.created_at || '')) g.latest = r;
  });
  var list = Object.keys(groups).map(function(k){ return groups[k]; }).sort(function(a, b){
    return b.count - a.count || a.code.localeCompare(b.code);
  });
  el.innerHTML = '<div class="diag-list">' + list.map(function(g){
    var statuses = Object.keys(g.statuses).map(function(s){ return s + '×' + g.statuses[s]; }).join(' · ');
    var meta = [statuses || 'HTTP —', 'last ' + fmtTime(g.latest.created_at), g.latest.model || '—'].join(' · ');
    var idAttr = g.latest.id != null && String(g.latest.id) !== '' ? ' data-diag-open="' + esc(String(g.latest.id)) + '"' : '';
    return '<button type="button" class="diag-row"' + idAttr + '>' +
      '<span class="diag-row-main">' +
        '<span class="diag-row-top">' + statusPill(g.latest.status) + '<span class="diag-row-title">' + esc(g.code) + '</span></span>' +
        '<span class="diag-row-meta">' + esc(meta) + '</span>' +
        '<span class="diag-row-msg">' + esc(g.latest.error_message || g.latest.hint || 'No upstream error message was stored for this request.') + '</span>' +
      '</span>' +
      '<span class="diag-row-side">' + esc(num(g.count)) + '×</span>' +
    '</button>';
  }).join('') + '</div>' +
    '<p class="help">Select a group to open the latest request detail for that error code.</p>';
}
$('diag-views').addEventListener('click', function(ev){
  var btn = ev.target.closest ? ev.target.closest('[data-diag-view]') : null;
  if(!btn) return;
  var view = btn.getAttribute('data-diag-view');
  if(!DIAG_VIEW_HINTS[view]) return;
  state.diagView = view;
  renderDiagnosticsView();
});
$('diag-content').addEventListener('click', function(ev){
  var btn = ev.target.closest ? ev.target.closest('[data-diag-open]') : null;
  if(!btn) return;
  var id = btn.getAttribute('data-diag-open');
  if(!id) return;
  lastRequestTrigger = btn;
  requestView = 'diagnostics';
  openRequestDialog(id);
});
function filteredRequests(d){
  var fallback = d && d.requests ? d.requests : ((state.overview && state.overview.requests) || []);
  var all = state.logsLoaded ? state.logs : fallback;
  var q = state.search.trim().toLowerCase();
  return all.filter(function(x){
    if(state.filter === 'ok' && Number(x.status) >= 400) return false;
    if(state.filter === 'error' && Number(x.status) < 400) return false;
    if(!q) return true;
    var hay = [x.model, x.ip, x.client_name, x.device_name, x.user_name, requestDevice(x), requestUser(x), keyNameForRequest(x.api_key_id), x.user_agent, x.method, x.path, x.status, x.error_code, x.error_type, x.error_message, x.hint].join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  });
}
/* Request detail dialog */
var requestDialog = $('request-dialog');
var currentRequest = null;
var lastRequestId = '';
var lastRequestTrigger = null;
var pendingLiveReload = false;
/* Confirmation dialog */
var confirmDialog = $('confirm-dialog');
var confirmResolve = null;
function settleConfirm(value){
  var resolve = confirmResolve;
  confirmResolve = null;
  if(confirmDialog && confirmDialog.open) confirmDialog.close();
  if(resolve) resolve(Boolean(value));
}
function confirmAction(opts){
  opts = opts || {};
  if(!confirmDialog || typeof confirmDialog.showModal !== 'function'){
    return Promise.resolve(window.confirm(opts.fallback || opts.message || opts.title || 'Are you sure?'));
  }
  if(confirmDialog.open) return Promise.resolve(false);
  $('confirm-title').textContent = opts.title || 'Confirm action';
  var sub = $('confirm-sub');
  if(sub){
    sub.textContent = opts.subject || '';
    sub.classList.toggle('hidden', !opts.subject);
  }
  $('confirm-message').textContent = opts.message || '';
  var okBtn = $('confirm-ok');
  okBtn.textContent = opts.confirmLabel || 'Confirm';
  okBtn.disabled = false;
  confirmDialog.showModal();
  document.documentElement.classList.add('dialog-open');
  $('confirm-cancel').focus();
  return new Promise(function(resolve){ confirmResolve = resolve; });
}
if(confirmDialog){
  confirmDialog.addEventListener('cancel', function(ev){ ev.preventDefault(); settleConfirm(false); });
  confirmDialog.addEventListener('close', function(){
    if(confirmResolve){ var resolve = confirmResolve; confirmResolve = null; resolve(false); }
    if(!anyAdminDialogOpen()) document.documentElement.classList.remove('dialog-open');
  });
  confirmDialog.addEventListener('click', function(ev){
    if(ev.target === confirmDialog || ev.target.closest('#confirm-close, #confirm-cancel')){ settleConfirm(false); return; }
    if(ev.target.closest('#confirm-ok')){ settleConfirm(true); return; }
  });
}
function allRequests(){
  return state.logsLoaded ? state.logs : ((state.overview && state.overview.requests) || []);
}
function fmtFullTime(s){
  if(!s) return '—';
  var d = new Date(s);
  if(isNaN(d.getTime())) return '—';
  return d.toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function statusOutcome(status){
  var s = Number(status || 0);
  if(!s) return 'No response recorded';
  if(s === 499) return 'Client closed the request';
  if(s >= 500) return 'Server error';
  if(s >= 400) return 'Request failed';
  if(s >= 300) return 'Redirect';
  if(s >= 200) return 'Success';
  return 'Informational';
}
function keyLabelForRequest(apiKeyId){
  if(!apiKeyId) return '';
  var keys = (state.overview && state.overview.keys) || [];
  for(var i = 0; i < keys.length; i++){
    if(String(keys[i].id) === String(apiKeyId)){
      var name = keys[i].name || 'Unnamed key';
      return name + (keys[i].key_prefix ? ' · ' + keys[i].key_prefix + '…' : '');
    }
  }
  return '';
}
function keyNameForRequest(apiKeyId){
  if(!apiKeyId) return '';
  var keys = (state.overview && state.overview.keys) || [];
  for(var i = 0; i < keys.length; i++){
    if(String(keys[i].id) === String(apiKeyId)) return keys[i].name || 'Unnamed key';
  }
  return '';
}
function requestDevice(x){
  return (x && (x.device_name || x.device)) || 'Unknown device';
}
function requestUser(x){
  if(!x) return 'Unknown user';
  return x.user_name || keyNameForRequest(x.api_key_id) || (x.api_key_id ? 'Deleted key' : 'Unknown user');
}
var REQUEST_VIEW_HINTS = {
  overview: 'Summary of status, model, tokens, and client.',
  diagnostics: 'Error, network, device, and API key details.',
  raw: 'Stored request record exactly as JSON.'
};
var requestView = 'overview';
function reqCard(label, valueHtml, subHtml, opts){
  opts = opts || {};
  return '<div class="req-item' + (opts.wide ? ' wide' : '') + '">' +
    '<div class="req-label">' + esc(label) + '</div>' +
    '<div class="req-value' + (opts.mono ? ' mono' : '') + '">' + valueHtml + '</div>' +
    (subHtml ? '<div class="req-value-sub">' + subHtml + '</div>' : '') +
  '</div>';
}
function requestErrorHTML(x, always){
  var status = Number(x.status || 0);
  var hasError = status >= 400 || !!(x.error_code || x.error_type || x.error_message);
  if(!hasError && !always) return '';
  if(!hasError) return '<div class="req-empty">No error was recorded for this request.</div>';
  var parts = [];
  if(x.error_code) parts.push('<span class="req-error-code">' + esc(x.error_code) + '</span>');
  if(x.error_type) parts.push('<span class="req-error-type">' + esc(x.error_type) + '</span>');
  return '<div class="req-error">' +
    '<div class="req-error-head"><span class="req-error-title">Error details</span>' + parts.join('') + '</div>' +
    '<div class="req-error-message">' + esc(x.error_message || 'No error message was stored for this request.') + '</div>' +
    (x.hint ? '<div class="req-hint"><strong>Suggested action:</strong> ' + esc(x.hint) + '</div>' : '') +
  '</div>';
}
function requestJsonText(x){
  try { return JSON.stringify(x, null, 2); }
  catch(e){ return String(x); }
}
function requestDetailHTML(x, view){
  view = REQUEST_VIEW_HINTS[view] ? view : 'overview';
  if(view === 'raw'){
    return '<pre class="req-json" id="req-json-view" tabindex="0">' + esc(requestJsonText(x)) + '</pre>';
  }
  var status = Number(x.status || 0);
  var endpoint = (String(x.method || '') + ' ' + String(x.path || '')).trim() || '—';
  var keyLabel = keyLabelForRequest(x.api_key_id);
  var total = Number(x.total_tokens || 0);
  var prompt = Number(x.prompt_tokens || 0);
  var completion = Number(x.completion_tokens || 0);
  var created = x.created_at || '';
  var hasTokens = total || prompt || completion;
  var requestId = x.id != null ? String(x.id) : '—';
  var outcomeCard = reqCard('Outcome', statusPill(status) + ' ' + esc(statusOutcome(status)), 'HTTP ' + esc(status || '—'));
  var cards;
  if(view === 'diagnostics'){
    cards = [
      outcomeCard,
      reqCard('IP address', x.ip ? '<code>' + esc(x.ip) + '</code>' : '—'),
      reqCard('Client', esc(x.client_name || 'Unknown')),
      reqCard('Device', esc(requestDevice(x)), esc(x.user_agent || 'No user agent recorded')),
      reqCard('User', esc(requestUser(x)), esc(keyLabel || x.api_key_id || 'No API key recorded')),
      reqCard('API key', keyLabel ? esc(keyLabel) : (x.api_key_id ? '<span class="req-value-sub">' + esc(String(x.api_key_id)) + '</span>' : '—'), keyLabel && x.api_key_id ? esc(String(x.api_key_id)) : ''),
      reqCard('Endpoint', '<code>' + esc(endpoint) + '</code>'),
      reqCard('Request ID', esc(requestId), '', { wide: true, mono: true })
    ];
    return requestErrorHTML(x, true) + '<div class="req-grid">' + cards.join('') + '</div>';
  }
  cards = [
    reqCard('Time', esc(fmtFullTime(created)), esc(created || '—')),
    outcomeCard,
    reqCard('Model', x.model ? '<code>' + esc(x.model) + '</code>' : '—'),
    reqCard('Endpoint', '<code>' + esc(endpoint) + '</code>'),
    reqCard('Duration', esc(fmtDuration(x.duration_ms)), Number(x.duration_ms || 0) >= 1000 ? esc(num(x.duration_ms) + ' ms') : ''),
    reqCard('Tokens', esc(total ? num(total) : '—'), esc(hasTokens ? (num(prompt) + ' prompt · ' + num(completion) + ' completion') : 'Not reported')),
    reqCard('Client', esc(x.client_name || 'Unknown')),
    reqCard('User', esc(requestUser(x)), esc(keyLabel || x.api_key_id || 'No API key recorded')),
    reqCard('Request ID', esc(requestId), '', { wide: true, mono: true })
  ];
  return requestErrorHTML(x, false) + '<div class="req-grid">' + cards.join('') + '</div>';
}
function requestDetailText(x){
  var status = Number(x.status || 0);
  var keyLabel = keyLabelForRequest(x.api_key_id);
  var lines = [
    'LLM Gateway request detail',
    'Request ID: ' + (x.id != null ? String(x.id) : '—'),
    'Time: ' + fmtFullTime(x.created_at) + (x.created_at ? ' (' + x.created_at + ')' : ''),
    'Status: HTTP ' + (status || '—') + ' — ' + statusOutcome(status),
    'Model: ' + (x.model || '—'),
    'Endpoint: ' + ((String(x.method || '') + ' ' + String(x.path || '')).trim() || '—'),
    'IP: ' + (x.ip || '—'),
    'Client: ' + (x.client_name || 'Unknown'),
    'Device: ' + requestDevice(x),
    'User: ' + requestUser(x),
    'User agent: ' + (x.user_agent || '—'),
    'API key: ' + (keyLabel || (x.api_key_id ? String(x.api_key_id) : '—')),
    'API key ID: ' + (x.api_key_id || '—'),
    'Duration: ' + fmtDuration(x.duration_ms) + (Number(x.duration_ms || 0) >= 1000 ? ' (' + Number(x.duration_ms || 0) + ' ms)' : ''),
    'Tokens: ' + Number(x.total_tokens || 0) + ' total (' + Number(x.prompt_tokens || 0) + ' prompt, ' + Number(x.completion_tokens || 0) + ' completion)'
  ];
  if(status >= 400 || x.error_code || x.error_type || x.error_message){
    if(x.error_code) lines.push('Error code: ' + x.error_code);
    if(x.error_type) lines.push('Error type: ' + x.error_type);
    if(x.error_message) lines.push('Error message: ' + x.error_message);
    if(x.hint) lines.push('Suggested action: ' + x.hint);
  }
  return lines.join('\n');
}
function setRequestView(view){
  if(!REQUEST_VIEW_HINTS[view]) view = 'overview';
  requestView = view;
  var wrap = $('req-views');
  if(wrap){
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-req-view]'), function(btn){
      var active = btn.getAttribute('data-req-view') === view;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  var hint = $('req-view-hint');
  if(hint) hint.textContent = REQUEST_VIEW_HINTS[view];
  if(currentRequest){
    $('req-dialog-body').innerHTML = requestDetailHTML(currentRequest, view);
    $('req-dialog-body').scrollTop = 0;
  }
}
function resetReqCopyButton(btn, label){
  if(!btn) return;
  clearTimeout(btn._flashTimer);
  btn.textContent = label;
  btn.dataset.label = label;
}
function closeRequestDialog(){
  if(!requestDialog || !requestDialog.open) return;
  requestDialog.close();
}
function openRequestDialog(id){
  if(!requestDialog || typeof requestDialog.showModal !== 'function') return;
  var row = allRequests().filter(function(x){ return String(x.id) === String(id); })[0];
  if(!row) return;
  currentRequest = row;
  lastRequestId = String(id);
  $('req-dialog-status').innerHTML = statusPill(row.status);
  $('req-dialog-sub').textContent = fmtFullTime(row.created_at) + ' · ' + ((String(row.method || '') + ' ' + String(row.path || '')).trim() || 'Request');
  setRequestView(requestView);
  resetReqCopyButton($('req-copy'), 'Copy details');
  resetReqCopyButton($('req-copy-json'), 'Copy JSON');
  if(!requestDialog.open) requestDialog.showModal();
  document.documentElement.classList.add('dialog-open');
  $('req-close').focus();
}
if(requestDialog){
  requestDialog.addEventListener('close', function(){
    if(!anyAdminDialogOpen()) document.documentElement.classList.remove('dialog-open');
    currentRequest = null;
    var target = lastRequestTrigger && document.body.contains(lastRequestTrigger) ? lastRequestTrigger : null;
    if(!target && lastRequestId){
      var rows = $('logs').querySelectorAll('tr[data-log-id]');
      for(var i = 0; i < rows.length; i++){ if(rows[i].getAttribute('data-log-id') === lastRequestId){ target = rows[i]; break; } }
    }
    lastRequestTrigger = null;
    lastRequestId = '';
    if(target) target.focus();
    if(pendingLiveReload && state.authUser && typeof adminRealtime !== 'undefined' && adminRealtime){
      pendingLiveReload = false;
      adminRealtime.refresh();
    }
  });
  requestDialog.addEventListener('click', function(ev){ if(ev.target === requestDialog) closeRequestDialog(); });
  $('req-close').addEventListener('click', closeRequestDialog);
  $('req-close-foot').addEventListener('click', closeRequestDialog);
  $('req-views').addEventListener('click', function(ev){
    var btn = ev.target.closest ? ev.target.closest('[data-req-view]') : null;
    if(!btn) return;
    setRequestView(btn.getAttribute('data-req-view'));
  });
  $('req-copy').addEventListener('click', async function(){
    if(!currentRequest) return;
    try {
      await copyToClipboard(requestDetailText(currentRequest));
      flashLabel(this, 'Copied');
      toast('Request details copied.', 'ok');
    } catch(e){
      toast('Could not copy — select the details manually.', 'err');
    }
  });
  $('req-copy-json').addEventListener('click', async function(){
    if(!currentRequest) return;
    try {
      await copyToClipboard(requestJsonText(currentRequest));
      flashLabel(this, 'Copied');
      toast('Request JSON copied.', 'ok');
    } catch(e){
      toast('Could not copy — open Raw JSON and copy it manually.', 'err');
    }
  });
}
function renderRequests(d){
  var all = state.logsLoaded ? state.logs : ((d && d.requests) ? d.requests : ((state.overview && state.overview.requests) || []));
  var rows = filteredRequests(d);
  $('logs-export').disabled = rows.length === 0;
  var totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
  if(state.page > totalPages) state.page = totalPages;
  if(state.page < 1) state.page = 1;
  var start = (state.page - 1) * state.pageSize;
  var pageRows = rows.slice(start, start + state.pageSize);
  $('logs').innerHTML = pageRows.map(function(x){
    var total = Number(x.total_tokens || 0);
    var tokens = total ? num(total) : '—';
    var breakdown = total ? (num(x.prompt_tokens) + ' in / ' + num(x.completion_tokens) + ' out') : '';
    var rowAttrs = x.id != null && String(x.id) !== '' ? ' data-log-id="' + esc(String(x.id)) + '" tabindex="0" aria-haspopup="dialog" title="View request details"' : '';
    var device = requestDevice(x);
    var user = requestUser(x);
    var userCell = '<span class="client-chip" title="' + esc(keyLabelForRequest(x.api_key_id) || user) + '">' + esc(user) + '</span>';
    var clientCell = x.client_name
      ? '<span class="client-chip" title="' + esc(x.user_agent || x.client_name) + '">' + esc(x.client_name) + '</span>'
      : '—';
    return '<tr' + rowAttrs + '><td data-label="Time" title="' + esc(x.created_at || '') + '">' + esc(fmtTime(x.created_at)) + '</td><td data-label="Client">' + clientCell + '</td><td data-label="Device" title="' + esc(x.user_agent || device) + '">' + esc(device) + '</td><td data-label="User">' + userCell + '</td><td data-label="Model">' + esc(x.model || '—') + '</td><td data-label="IP">' + (x.ip ? '<code>' + esc(x.ip) + '</code>' : '—') + '</td><td data-label="Endpoint"><code>' + esc(x.method + ' ' + x.path) + '</code></td><td data-label="Status">' + statusPill(x.status) + '</td><td data-label="Duration">' + esc(fmtDuration(x.duration_ms)) + '</td><td data-label="Tokens" title="' + esc(breakdown) + '">' + esc(tokens) + '</td></tr>';
  }).join('') || '<tr><td colspan="10" class="empty">' + (!all.length ? 'No requests yet.' : 'No matching requests.') + '</td></tr>';
  $('log-count').textContent = rows.length ? ('Showing ' + (start + 1) + '–' + Math.min(start + state.pageSize, rows.length) + ' of ' + rows.length) : '0 requests';
  $('log-page-info').textContent = 'Page ' + state.page + ' of ' + totalPages;
  $('log-prev').disabled = state.page <= 1;
  $('log-next').disabled = state.page >= totalPages;
}
/* Live activity feed */
var feedSeen = Object.create(null);
var feedBooted = false;
function renderLiveFeed(){
  var el = $('feed-list'); if(!el) return;
  var items = allRequests().slice(0, 8);
  var html = items.map(function(x){
    var id = String(x.id || '');
    var fresh = feedBooted && id && !feedSeen[id];
    if(id) feedSeen[id] = true;
    var s = Number(x.status || 0);
    var bad = s >= 400;
    return '<div class="feed-row' + (fresh ? ' is-new' : '') + '">' +
      '<span class="feed-dot ' + (bad ? 'bad' : 'ok') + '" aria-hidden="true"></span>' +
      '<div class="feed-main"><span class="feed-model">' + esc(x.model || '—') + '</span>' +
      '<span class="feed-path">' + esc((x.method || '') + ' ' + (x.path || '') + (x.client_name ? ' · ' + x.client_name : '')) + '</span></div>' +
      '<div class="feed-side"><span class="feed-status ' + (bad ? 'bad' : 'ok') + '">' + esc(s) + '</span>' +
      '<span class="feed-meta">' + esc(fmtDuration(x.duration_ms)) + ' · ' + esc(num(x.total_tokens)) + ' tok · ' + esc(fmtTime(x.created_at)) + '</span></div>' +
    '</div>';
  }).join('') || '<div class="feed-empty">No requests yet — send one through the gateway and it appears here instantly.</div>';
  el.innerHTML = html;
  feedBooted = true;
  var hint = $('feed-hint');
  if(hint) hint.textContent = state.logsLoaded ? (items.length ? 'Latest ' + items.length + ' of ' + num(allRequests().length) : 'No requests in the loaded window') : 'Loading…';
}
function setConnectionError(message){
  var el = $('connection-banner');
  if(!message){
    el.classList.add('hidden');
    return;
  }
  $('connection-text').textContent = 'Cannot reach admin API: ' + message + (state.overview ? ' Showing last loaded data.' : ' Check that the Worker is running.') + ' Live updates will resume automatically.';
  el.classList.remove('hidden');
}
async function load(forceSettings){
  if(state.loading){
    state.reloadQueued = true;
    return;
  }
  state.loading = true;
  try {
    var results = await Promise.all([api('/api/overview'), api('/api/logs').catch(function(){ return null; })]);
    var d = results[0];
    if(Array.isArray(results[1])){
      state.logs = results[1];
      state.logsLoaded = true;
    }
    state.overview = d;
    renderStats(d);
    renderChart(d);
    renderSettings(d, forceSettings !== false);
    renderKeys(d);
    renderClients(d);
    renderDiagnostics(d);
    renderRequests(d);
    renderLiveFeed(d);
    setConnectionError(null);
    if(state.retryTimer){ clearTimeout(state.retryTimer); state.retryTimer = null; }
    $('last-updated').textContent = 'Updated ' + new Date().toLocaleTimeString();
  } catch(e){
    if(e && e.auth) return;
    var msg = e && e.message ? e.message : 'Failed to load dashboard';
    setConnectionError(msg);
    toast(msg, 'err');
    if(!state.retryTimer){
      state.retryTimer = setTimeout(function(){
        state.retryTimer = null;
        if(state.authUser && !state.loading) load(false);
      }, 5000);
    }
  } finally {
    state.loading = false;
    var appMain = document.getElementById('app-main');
    if(appMain) appMain.classList.remove('app-loading');
    if(state.reloadQueued && state.authUser){
      state.reloadQueued = false;
      load(false);
    }
  }
}
function updateEndpoints(){
  var base = location.origin + '/v1';
  $('api-base').textContent = base;
  $('footer-endpoint').textContent = base;
}

$('settings-form').addEventListener('submit', async function(ev){
  ev.preventDefault();
  var btn = $('save-btn');
  var input = $('providerkey');
  var payload = {
    base_url: $('base').value.trim(),
    default_model: $('model').value.trim(),
    allowed_models: $('allowedmodels').value,
    TOKENROUTER_API_KEY: input.value
  };
  btn.disabled = true;
  btn.textContent = 'Saving…';
  try {
    var d = await api('/api/settings', { method: 'PUT', body: JSON.stringify(payload) });
    input.value = '';
    resetProviderToggle();
    toast(d.provider_key_updated ? 'Settings saved; provider API key updated.' : 'Settings saved; provider API key unchanged.', 'ok');
    await load(true);
  } catch(e){
    if(e && e.auth) return;
    toast(e.message || 'Could not save settings', 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save settings';
  }
});
$('settings-reset').addEventListener('click', function(){
  if(!state.overview) return;
  renderSettings(state.overview, true);
  $('providerkey').value = '';
  resetProviderToggle();
  toast('Settings reset to saved values.', 'ok');
});
document.addEventListener('click', function(ev){
  var btn = ev.target.closest ? ev.target.closest('[data-toggle-secret]') : null;
  if(!btn) return;
  var input = $(btn.getAttribute('data-toggle-secret'));
  if(!input) return;
  var show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  btn.textContent = show ? 'Hide' : 'Show';
  btn.setAttribute('aria-label', show ? 'Hide provider API key' : 'Show provider API key');
  btn.setAttribute('aria-pressed', show ? 'true' : 'false');
  input.focus();
});
$('copy-base-btn').addEventListener('click', function(){
  var btn = this;
  var base = location.origin + '/v1';
  copyToClipboard(base).then(function(){
    flashLabel(btn, 'Copied');
    toast('Base URL copied: ' + base, 'ok');
  }).catch(function(){
    flashLabel(btn, 'Select manually', 2200);
    toast('Could not copy — select the base URL manually.', 'err');
  });
});
var KEY_CREATE_PRESETS = {
  unlimited: { rpm: '', budget: '', hint: 'No rate limit or token budget.' },
  trial: { rpm: '20', budget: '1000000', hint: '20 req/min · 1M tokens per month.' },
  standard: { rpm: '60', budget: '10000000', hint: '60 req/min · 10M tokens per month.' },
  high: { rpm: '300', budget: '100000000', hint: '300 req/min · 100M tokens per month.' },
  custom: { rpm: null, budget: null, hint: 'Custom limits — edit the fields below.' }
};
function normalizePresetNumber(value){
  var text = String(value == null ? '' : value).trim();
  if(text === '') return '0';
  var n = Number(text);
  return Number.isFinite(n) ? String(Math.trunc(n)) : text;
}
function setCreatePreset(key, applyValues){
  if(!KEY_CREATE_PRESETS[key]) key = 'custom';
  var preset = KEY_CREATE_PRESETS[key];
  var wrap = $('key-presets');
  if(wrap){
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-key-preset]'), function(btn){
      var active = btn.getAttribute('data-key-preset') === key;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  var hint = $('key-preset-hint');
  if(hint) hint.textContent = preset.hint;
  if(applyValues){
    var rpmInput = $('keyrpm');
    var budgetInput = $('keybudget');
    if(rpmInput) rpmInput.value = preset.rpm;
    if(budgetInput) budgetInput.value = preset.budget;
  }
}
function syncCreatePresetFromInputs(){
  var rpm = normalizePresetNumber($('keyrpm').value);
  var budget = normalizePresetNumber($('keybudget').value);
  var matched = 'custom';
  ['unlimited', 'trial', 'standard', 'high'].some(function(key){
    var preset = KEY_CREATE_PRESETS[key];
    if(normalizePresetNumber(preset.rpm) === rpm && normalizePresetNumber(preset.budget) === budget){
      matched = key;
      return true;
    }
    return false;
  });
  setCreatePreset(matched, false);
}
$('key-presets').addEventListener('click', function(ev){
  var btn = ev.target.closest ? ev.target.closest('[data-key-preset]') : null;
  if(!btn) return;
  var key = btn.getAttribute('data-key-preset');
  setCreatePreset(key, key !== 'custom');
});
['keyrpm', 'keybudget'].forEach(function(id){
  $(id).addEventListener('input', syncCreatePresetFromInputs);
});
$('create-form').addEventListener('submit', async function(ev){
  ev.preventDefault();
  var btn = $('create-btn');
  var nameInput = $('keyname');
  var rpmInput = $('keyrpm');
  var budgetInput = $('keybudget');
  btn.disabled = true;
  btn.textContent = 'Generating…';
  try {
    var payload = {
      name: nameInput.value,
      rate_limit_rpm: rpmInput.value === '' ? null : Number(rpmInput.value),
      monthly_token_budget: budgetInput.value === '' ? null : Number(budgetInput.value)
    };
    var d = await api('/api/keys', { method: 'POST', body: JSON.stringify(payload) });
    state.lastKey = d.api_key;
    $('keyvalue').textContent = d.api_key;
    $('newkey').classList.remove('hidden');
    var copyBtn = $('copy-btn');
    copyBtn.textContent = 'Copy';
    delete copyBtn.dataset.label;
    clearTimeout(copyBtn._flashTimer);
    nameInput.value = '';
    rpmInput.value = '';
    budgetInput.value = '';
    setCreatePreset('unlimited', true);
    toast('API key created — copy it now.', 'ok');
    await load(false);
  } catch(e){
    if(e && e.auth) return;
    toast(e.message || 'Could not create key', 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Generate key';
  }
});
$('copy-btn').addEventListener('click', function(){
  if(!state.lastKey) return;
  var btn = this;
  copyToClipboard(state.lastKey).then(function(){
    toast('Key copied to clipboard.', 'ok');
    flashLabel(btn, 'Copied');
  }).catch(function(){
    toast('Could not copy — select the key manually.', 'err');
    flashLabel(btn, 'Select manually', 2200);
  });
});
$('keys').addEventListener('click', async function(ev){
  var viewBtn = ev.target.closest('[data-view-key]');
  if(viewBtn){
    openKeyDialog(viewBtn.getAttribute('data-view-key'), viewBtn);
    return;
  }
  var topupBtn = ev.target.closest('[data-topup-key]');
  if(topupBtn){
    openTopupDialog(topupBtn.getAttribute('data-topup-key'), topupBtn);
    return;
  }
  var renameBtn = ev.target.closest('[data-rename-key]');
  if(renameBtn){
    startKeyRename(renameBtn.getAttribute('data-rename-key'));
    return;
  }
  var rotateBtn = ev.target.closest('[data-rotate-key]');
  if(rotateBtn){
    rotateKey(rotateBtn.getAttribute('data-rotate-key'), rotateBtn, false);
    return;
  }
  var deleteBtn = ev.target.closest('[data-delete-key]');
  if(deleteBtn){
    deleteRevokedKey(deleteBtn.getAttribute('data-delete-key'), deleteBtn, false);
    return;
  }
  var btn = ev.target.closest('[data-revoke]');
  if(!btn) return;
  var id = btn.getAttribute('data-revoke');
  var rk = findKeyRow(id);
  var rlabel = rk && rk.name ? rk.name : 'this key';
  var revokeOk = await confirmAction({
    title: 'Revoke API key?',
    subject: rlabel,
    message: 'Existing clients using this key will stop working immediately. You can delete the key after revoking it.',
    confirmLabel: 'Revoke key'
  });
  if(!revokeOk) return;
  btn.disabled = true;
  try {
    var d = await api('/api/keys/' + encodeURIComponent(id) + '/revoke', { method: 'POST', body: '{}' });
    toast(d.success ? 'API key revoked.' : 'Key was already revoked or not found.', d.success ? 'ok' : 'err');
    await load(false);
  } catch(e){
    if(e && e.auth) return;
    toast(e.message || 'Could not revoke key', 'err');
    btn.disabled = false;
  }
});
/* API key view / rotate / token top-up dialogs */
var keyDialog = $('key-dialog');
var topupDialog = $('topup-dialog');
var keyDialogKey = null;
var keyDialogSnippet = '';
var keyDialogTrigger = null;
var lastKeyDialogId = '';
var topupKeyId = '';
var topupMode = 'add';
var topupTrigger = null;
function refreshAfterDialog(){
  if(pendingLiveReload && state.authUser && typeof adminRealtime !== 'undefined' && adminRealtime){
    pendingLiveReload = false;
    adminRealtime.refresh();
  }
}
function anyAdminDialogOpen(){
  return !!((requestDialog && requestDialog.open) || (topupDialog && topupDialog.open) || (keyDialog && keyDialog.open) || (confirmDialog && confirmDialog.open));
}
function reqItemHTML(label, valueHtml, wide){
  return '<div class="req-item' + (wide ? ' wide' : '') + '"><div class="req-label">' + esc(label) + '</div>' + valueHtml + '</div>';
}
function keyDialogDetailHTML(info){
  var k = findKeyRow(info.id);
  var clientsByKey = keyClientsMap(state.overview || {});
  var list = clientsByKey[String(info.id)] || [];
  var html = '<div class="req-grid">' +
    reqItemHTML('Prefix', '<div class="req-value">' + (info.key_prefix ? '<code>' + esc(info.key_prefix) + '…</code>' : '—') + '</div>') +
    reqItemHTML('Created', '<div class="req-value">' + esc(fmtFullTime(info.created_at)) + '</div>') +
    reqItemHTML('Last used', '<div class="req-value">' + esc(fmtFullTime(info.last_used_at)) + '</div>') +
    reqItemHTML('Monthly tokens', '<div class="req-value">' + (k ? budgetCell(k, false) : '—') + '</div>') +
    reqItemHTML('Key ID', '<div class="req-value mono">' + esc(String(info.id)) + '</div>', true);
  var clientsHtml = list.length
    ? '<div class="client-chips">' + list.map(function(c){
        return '<span class="client-chip" title="' + esc(num(c.requests) + ' requests · last seen ' + fmtTime(c.last_seen)) + '">' + esc(c.client_name || 'Unknown') + ' · ' + esc(num(c.requests)) + '</span>';
      }).join('') + '</div>'
    : '<div class="clients-empty">No tagged client requests yet.</div>';
  html += reqItemHTML('Client connections', clientsHtml, true) + '</div>';
  return html;
}
function renderKeyDialog(info){
  $('key-dialog-title').textContent = info.name || 'API key';
  $('key-dialog-sub').textContent = (info.key_prefix ? info.key_prefix + '…' : '') + (info.created_at ? ' · created ' + fmtFullTime(info.created_at) : '');
  $('key-dialog-status').innerHTML = info.revoked_at ? '<span class="pill bad">Revoked</span>' : '<span class="pill">Active</span>';
  var body = '';
  if(info.available && info.api_key){
    keyDialogSnippet = buildSetupSnippet(info.api_key);
    body += '<div class="key-vault"><div class="notice-inline">Admin-only view — treat this key like a password.</div>' +
      '<div class="key-box"><code id="key-dialog-secret">' + esc(info.api_key) + '</code><button type="button" class="secondary small" id="key-dialog-copy">Copy</button></div></div>' +
      '<div class="setup-snippet"><div class="setup-snippet-head"><span class="setup-snippet-label">Setup snippet</span><button type="button" class="secondary small" data-key-dialog-snippet>Copy snippet</button></div>' +
      '<pre><code>' + esc(keyDialogSnippet) + '</code></pre></div>';
  } else {
    keyDialogSnippet = '';
    body += '<div class="req-error"><div class="req-error-head"><span class="req-error-title">Secret not stored for this key</span><span class="req-error-code">legacy key</span></div>' +
      '<div class="req-error-message">' + esc(info.message || 'This key was created before key recovery was enabled, so its secret cannot be shown. Rotate the key to issue a new recoverable secret.') + '</div>' +
      (info.revoked_at ? '' : '<div class="req-hint"><strong>Next step:</strong> Rotate the key to generate a new recoverable secret. The old secret stops working immediately.</div>') +
    '</div>';
  }
  body += keyDialogDetailHTML(info);
  $('key-dialog-body').innerHTML = body;
  $('key-dialog-body').scrollTop = 0;
  var foot = '';
  if(info.available && info.api_key) foot += '<button type="button" class="ghost small" id="key-dialog-copy-foot">Copy key</button>';
  if(!info.revoked_at) foot += '<button type="button" class="secondary small" data-key-dialog-rotate="' + esc(info.id) + '">Rotate key</button>';
  if(info.revoked_at) foot += '<button type="button" class="danger small" data-key-dialog-delete="' + esc(info.id) + '">Delete key</button>';
  foot += '<button type="button" class="ghost small" data-key-close>Close</button>';
  $('key-dialog-foot').innerHTML = foot;
}
function buildSetupSnippet(apiKey){
  var base = (state.overview && state.overview.settings && state.overview.settings.base_url) || (location.origin + '/v1');
  return '# OpenAI-compatible endpoint\n' +
    'export LLM_GATEWAY_BASE_URL="' + base + '"\n' +
    'export LLM_GATEWAY_API_KEY="' + apiKey + '"\n\n' +
    'curl ' + base + '/chat/completions \\\n' +
    '  -H "Authorization: Bearer $LLM_GATEWAY_API_KEY" \\\n' +
    '  -H "Content-Type: application/json" \\\n' +
    '  -d \'{"messages":[{"role":"user","content":"Hello"}]}\'';
}
async function openKeyDialog(id, trigger){
  if(!keyDialog || typeof keyDialog.showModal !== 'function') return;
  keyDialogTrigger = trigger || null;
  lastKeyDialogId = String(id);
  keyDialogKey = null;
  var k = findKeyRow(id);
  $('key-dialog-title').textContent = k && k.name ? k.name : 'API key';
  $('key-dialog-sub').textContent = 'Loading key…';
  $('key-dialog-status').innerHTML = k && k.revoked_at ? '<span class="pill bad">Revoked</span>' : '';
  $('key-dialog-body').innerHTML = '<div class="diag-empty">Fetching key from the admin vault…</div>';
  $('key-dialog-foot').innerHTML = '<button type="button" class="ghost small" data-key-close>Close</button>';
  if(!keyDialog.open){
    keyDialog.showModal();
    document.documentElement.classList.add('dialog-open');
  }
  $('key-close').focus();
  try {
    var info = await api('/api/keys/' + encodeURIComponent(id) + '/secret');
    if(lastKeyDialogId !== String(id)) return;
    keyDialogKey = info;
    renderKeyDialog(info);
  } catch(e){
    if(e && e.auth){ try { keyDialog.close(); } catch(_e){} return; }
    if(lastKeyDialogId !== String(id)) return;
    $('key-dialog-sub').textContent = 'Could not load key';
    $('key-dialog-body').innerHTML = '<div class="req-error"><div class="req-error-message">' + esc(e.message || 'Could not load API key') + '</div></div>';
  }
}
async function rotateKey(id, btn, fromDialog){
  var k = findKeyRow(id);
  var label = k && k.name ? k.name : 'this key';
  var rotateOk = await confirmAction({
    title: 'Rotate API key?',
    subject: label,
    message: 'The current secret stops working immediately and a new secret is generated.',
    confirmLabel: 'Rotate key'
  });
  if(!rotateOk) return;
  if(btn) btn.disabled = true;
  try {
    var d = await api('/api/keys/' + encodeURIComponent(id) + '/rotate', { method: 'POST', body: '{}' });
    toast('Key rotated — the previous secret no longer works.', 'ok');
    var info = {
      id: d.id, name: d.name, api_key: d.api_key, key_prefix: d.key_prefix,
      available: true, revoked_at: null,
      created_at: k ? k.created_at : null,
      last_used_at: k ? k.last_used_at : null
    };
    if(keyDialog && keyDialog.open && lastKeyDialogId === String(id)){
      keyDialogKey = info;
      renderKeyDialog(info);
      var nextRotate = keyDialog.querySelector('[data-key-dialog-rotate]');
      if(nextRotate) nextRotate.focus();
    } else {
      openKeyDialog(id, fromDialog ? null : btn);
    }
    await load(false);
  } catch(e){
    if(e && e.auth) return;
    toast(e.message || 'Could not rotate key', 'err');
    if(btn) btn.disabled = false;
  }
}
async function deleteRevokedKey(id, btn, fromDialog){
  var k = findKeyRow(id);
  var label = k && k.name ? k.name : 'this key';
  var deleteOk = await confirmAction({
    title: 'Delete revoked key?',
    subject: label,
    message: 'This cannot be undone. Past request logs are kept.',
    confirmLabel: 'Delete key'
  });
  if(!deleteOk) return;
  if(btn) btn.disabled = true;
  try {
    var d = await api('/api/keys/' + encodeURIComponent(id), { method: 'DELETE' });
    toast(d.success ? 'Revoked API key deleted.' : 'Key was not found.', d.success ? 'ok' : 'err');
    if(fromDialog && keyDialog && keyDialog.open) keyDialog.close();
    await load(false);
  } catch(e){
    if(e && e.auth) return;
    toast(e.message || 'Could not delete key', 'err');
    if(e && (e.status === 404 || e.status === 409)){
      if(fromDialog && keyDialog && keyDialog.open) keyDialog.close();
      await load(false);
      return;
    }
    if(btn) btn.disabled = false;
  }
}
function keyDialogCleanup(){
  if(!anyAdminDialogOpen()) document.documentElement.classList.remove('dialog-open');
  var target = keyDialogTrigger && document.body.contains(keyDialogTrigger) ? keyDialogTrigger : null;
  if(!target && lastKeyDialogId){
    var btns = $('keys').querySelectorAll('[data-view-key]');
    for(var i = 0; i < btns.length; i++){ if(btns[i].getAttribute('data-view-key') === lastKeyDialogId){ target = btns[i]; break; } }
  }
  keyDialogTrigger = null;
  lastKeyDialogId = '';
  keyDialogKey = null;
  if(target) target.focus();
  refreshAfterDialog();
}
if(keyDialog){
  keyDialog.addEventListener('close', keyDialogCleanup);
  keyDialog.addEventListener('click', async function(ev){
    if(ev.target === keyDialog){ keyDialog.close(); return; }
    if(ev.target.closest('[data-key-close]')){ keyDialog.close(); return; }
    var copyBtn = ev.target.closest('#key-dialog-copy, #key-dialog-copy-foot');
    if(copyBtn){
      if(!keyDialogKey || !keyDialogKey.api_key) return;
      try {
        await copyToClipboard(keyDialogKey.api_key);
        flashLabel(copyBtn, 'Copied');
        toast('API key copied to clipboard.', 'ok');
      } catch(e){
        toast('Could not copy — select the key manually.', 'err');
        flashLabel(copyBtn, 'Select manually', 2200);
      }
      return;
    }
    var rotateBtn = ev.target.closest('[data-key-dialog-rotate]');
    if(rotateBtn){
      await rotateKey(rotateBtn.getAttribute('data-key-dialog-rotate'), rotateBtn, true);
      return;
    }
    var deleteDialogBtn = ev.target.closest('[data-key-dialog-delete]');
    if(deleteDialogBtn){
      await deleteRevokedKey(deleteDialogBtn.getAttribute('data-key-dialog-delete'), deleteDialogBtn, true);
      return;
    }
    var snipBtn = ev.target.closest('[data-key-dialog-snippet]');
    if(snipBtn){
      if(!keyDialogSnippet) return;
      try {
        await copyToClipboard(keyDialogSnippet);
        flashLabel(snipBtn, 'Copied');
        toast('Setup snippet copied to clipboard.', 'ok');
      } catch(e){
        toast('Could not copy — select the snippet manually.', 'err');
        flashLabel(snipBtn, 'Select manually', 2200);
      }
    }
  });
  $('key-close').addEventListener('click', function(){ keyDialog.close(); });
}
function topupSummaryHTML(k, used){
  var budget = Number(k.monthly_token_budget || 0);
  var remaining = Math.max(0, budget - used);
  return reqItemHTML('Current budget', '<div class="req-value">' + esc(budget > 0 ? num(budget) : 'Unlimited (0)') + '</div><div class="req-value-sub">tokens / month (UTC)</div>') +
    reqItemHTML('Used this month', '<div class="req-value">' + esc(num(used)) + '</div><div class="req-value-sub">' + esc(budget > 0 ? Math.round(Math.min(100, used / budget * 100)) + '% of budget' : '') + '</div>') +
    reqItemHTML('Remaining now', '<div class="req-value">' + esc(num(remaining)) + '</div><div class="req-value-sub">' + esc(remaining > 0 ? 'available immediately' : 'budget reached') + '</div>', true);
}
function currentTopupKey(){
  var k = topupKeyId ? findKeyRow(topupKeyId) : null;
  return k;
}
function updateTopupPreview(){
  var preview = $('topup-preview');
  var input = $('topup-amount');
  var k = currentTopupKey();
  var raw = String(input.value || '').trim();
  var n = Number(raw);
  var isSet = topupMode === 'set';
  var valid = raw !== '' && Number.isFinite(n) && Math.floor(n) === n && n >= (isSet ? 0 : 1) && n <= 1e12;
  preview.classList.remove('err');
  if(!raw || !k){
    preview.innerHTML = isSet
      ? 'Enter the exact monthly token budget. 0 removes the monthly limit (unlimited).'
      : 'Enter a positive whole number of tokens. The larger budget applies immediately to this key.';
    return valid;
  }
  if(!valid){
    preview.classList.add('err');
    preview.textContent = isSet
      ? 'Enter a whole number of tokens between 0 and 1,000,000,000,000 (0 = unlimited).'
      : 'Enter a positive whole number of tokens (maximum 1,000,000,000,000).';
    return false;
  }
  if(isSet){
    var usedNow = k.usage_period === currentPeriod() ? Number(k.tokens_used_month || 0) : 0;
    var rem = Math.max(0, n - usedNow);
    preview.innerHTML = n === 0
      ? 'New monthly budget: <strong>unlimited</strong> — the monthly limit is removed.'
      : 'New monthly budget: <strong>' + esc(num(n)) + '</strong> tokens · remaining after change: <strong>' + esc(num(rem)) + '</strong>';
    return true;
  }
  var budget = Number(k.monthly_token_budget || 0);
  var used = k.usage_period === currentPeriod() ? Number(k.tokens_used_month || 0) : 0;
  var next = Math.min(budget + n, 1e12);
  var afterRemaining = Math.max(0, next - used);
  preview.innerHTML = 'New monthly budget: <strong>' + esc(num(next)) + '</strong> tokens · remaining after top-up: <strong>' + esc(num(afterRemaining)) + '</strong>';
  return true;
}
function openTopupDialog(id, trigger){
  if(!topupDialog || typeof topupDialog.showModal !== 'function') return;
  var k = findKeyRow(id);
  if(!k || k.revoked_at) return;
  var budget = Number(k.monthly_token_budget || 0);
  topupKeyId = String(id);
  topupTrigger = trigger || null;
  var used = k.usage_period === currentPeriod() ? Number(k.tokens_used_month || 0) : 0;
  setTopupMode(budget > 0 ? 'add' : 'set');
  $('topup-summary').innerHTML = topupSummaryHTML(k, used);
  $('topup-amount').value = '';
  updateTopupPreview();
  var submit = $('topup-submit');
  submit.disabled = false;
  if(!topupDialog.open){
    topupDialog.showModal();
    document.documentElement.classList.add('dialog-open');
  }
  setTimeout(function(){ try { $('topup-amount').focus(); } catch(e){} }, 30);
}
function setTopupMode(mode){
  topupMode = mode === 'set' ? 'set' : 'add';
  var k = currentTopupKey();
  var isSet = topupMode === 'set';
  var segs = document.querySelectorAll('#topup-dialog [data-topup-mode]');
  for(var i = 0; i < segs.length; i++){
    var activeSeg = segs[i].getAttribute('data-topup-mode') === topupMode;
    segs[i].classList.toggle('active', activeSeg);
    segs[i].setAttribute('aria-pressed', activeSeg ? 'true' : 'false');
  }
  $('topup-title').textContent = (isSet ? 'Set budget' : 'Add tokens') + ' · ' + (k && k.name ? k.name : 'API key');
  $('topup-sub').textContent = isSet
    ? 'Set this key\'s monthly token budget to an exact value. 0 removes the limit (unlimited).'
    : 'Increase this key\'s monthly token budget without resetting tokens already used.';
  $('topup-amount-label').textContent = isSet ? 'New monthly budget' : 'Tokens to add';
  $('topup-amount').min = isSet ? '0' : '1';
  var unlimited = document.querySelector('#topup-dialog [data-preset-unlimited]');
  if(unlimited) unlimited.hidden = !isSet;
  var presetBtns = document.querySelectorAll('#topup-dialog [data-topup-preset]');
  for(var j = 0; j < presetBtns.length; j++){
    var b = presetBtns[j];
    if(b.hasAttribute('data-preset-unlimited')) continue;
    var amt = Number(b.getAttribute('data-topup-preset') || 0);
    b.textContent = isSet ? num(amt) : '+' + num(amt);
  }
  var submit = $('topup-submit');
  submit.textContent = isSet ? 'Set budget' : 'Add tokens';
  updateTopupPreview();
}
function topupCleanup(){
  if(!anyAdminDialogOpen()) document.documentElement.classList.remove('dialog-open');
  var target = topupTrigger && document.body.contains(topupTrigger) ? topupTrigger : null;
  var id = topupKeyId;
  if(!target && id){
    var btns = $('keys').querySelectorAll('[data-topup-key]');
    for(var i = 0; i < btns.length; i++){ if(btns[i].getAttribute('data-topup-key') === id){ target = btns[i]; break; } }
  }
  topupKeyId = '';
  topupTrigger = null;
  if(target) target.focus();
  refreshAfterDialog();
}
if(topupDialog){
  topupDialog.addEventListener('close', topupCleanup);
  topupDialog.addEventListener('click', function(ev){
    if(ev.target === topupDialog || ev.target.closest('[data-topup-close], #topup-close, #topup-cancel')){ topupDialog.close(); return; }
    var preset = ev.target.closest('[data-topup-preset]');
    if(preset){
      var input = $('topup-amount');
      var amount = Number(preset.getAttribute('data-topup-preset') || 0);
      input.value = String(amount);
      updateTopupPreview();
      input.focus();
      return;
    }
    var modeBtn = ev.target.closest('[data-topup-mode]');
    if(modeBtn){
      setTopupMode(modeBtn.getAttribute('data-topup-mode'));
    }
  });
  $('topup-amount').addEventListener('input', updateTopupPreview);
  $('topup-form').addEventListener('submit', async function(ev){
    ev.preventDefault();
    if(!topupKeyId) return;
    var k = currentTopupKey();
    var amount = Number($('topup-amount').value);
    var isSet = topupMode === 'set';
    if(!updateTopupPreview() || !Number.isFinite(amount) || Math.floor(amount) !== amount || amount < (isSet ? 0 : 1) || amount > 1e12){
      $('topup-amount').focus();
      return;
    }
    var btn = $('topup-submit');
    btn.disabled = true;
    btn.textContent = isSet ? 'Setting…' : 'Adding…';
    try {
      if(isSet){
        var d2 = await api('/api/keys/' + encodeURIComponent(topupKeyId) + '/budget', { method: 'POST', body: JSON.stringify({ monthly_token_budget: amount }) });
        toast('Budget for ' + (k && k.name ? k.name : 'key') + ' set to ' + (amount > 0 ? num(amount) + ' tokens' : 'unlimited') + '.', 'ok');
      } else {
        var d = await api('/api/keys/' + encodeURIComponent(topupKeyId) + '/tokens', { method: 'POST', body: JSON.stringify({ amount: amount }) });
        toast('Added ' + num(d.amount_added) + ' tokens to ' + (k && k.name ? k.name : 'key') + ' — new budget ' + num(d.monthly_token_budget) + '.', 'ok');
      }
      if(topupDialog.open) topupDialog.close();
      await load(false);
    } catch(e){
      if(e && e.auth) return;
      toast(e.message || (isSet ? 'Could not set budget' : 'Could not add tokens'), 'err');
      btn.disabled = false;
      btn.textContent = isSet ? 'Set budget' : 'Add tokens';
      var preview = $('topup-preview');
      preview.classList.add('err');
      preview.textContent = e.message || 'Could not add tokens';
    }
  });
}
$('keys-filters').addEventListener('click', function(ev){
  var btn = ev.target.closest('[data-key-filter]');
  if(!btn) return;
  state.keyFilter = btn.getAttribute('data-key-filter');
  Array.prototype.forEach.call($('keys-filters').querySelectorAll('button'), function(b){
    b.classList.toggle('active', b === btn);
  });
  if(state.overview) renderKeys(state.overview);
});
function csvCell(value){
  var text = String(value == null ? '' : value);
  if(/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
$('logs-export').addEventListener('click', function(){
  var btn = $('logs-export');
  var rows = filteredRequests();
  if(!rows.length) return;
  var header = ['Time', 'Client', 'Device', 'User', 'User agent', 'Model', 'IP', 'Endpoint', 'Status', 'Duration (ms)', 'Prompt tokens', 'Completion tokens', 'Total tokens', 'Error code', 'Error type', 'Error message', 'Hint'];
  var lines = [header.map(csvCell).join(',')].concat(rows.map(function(x){
    return [
      x.created_at || '',
      x.client_name || '',
      requestDevice(x),
      requestUser(x),
      x.user_agent || '',
      x.model || '',
      x.ip || '',
      (String(x.method || '') + ' ' + String(x.path || '')).trim(),
      Number(x.status || 0),
      Number(x.duration_ms || 0),
      Number(x.prompt_tokens || 0),
      Number(x.completion_tokens || 0),
      Number(x.total_tokens || 0),
      x.error_code || '',
      x.error_type || '',
      x.error_message || '',
      x.hint || ''
    ].map(csvCell).join(',');
  }));
  var blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'gateway-requests-' + new Date().toISOString().slice(0, 10) + (state.filter === 'all' ? '' : '-' + state.filter) + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
  btn.textContent = 'Exported ' + rows.length;
  clearTimeout(btn._exportTimer);
  btn._exportTimer = setTimeout(function(){ btn.textContent = 'Export CSV'; }, 1600);
});
$('log-filters').addEventListener('click', function(ev){
  var btn = ev.target.closest('[data-filter]');
  if(!btn) return;
  state.filter = btn.getAttribute('data-filter');
  state.page = 1;
  Array.prototype.forEach.call($('log-filters').querySelectorAll('button'), function(b){
    b.classList.toggle('active', b === btn);
  });
  if(state.overview) renderRequests(state.overview);
});
$('log-search').addEventListener('input', function(ev){
  state.search = ev.target.value || '';
  state.page = 1;
  if(state.overview) renderRequests(state.overview);
});
$('log-prev').addEventListener('click', function(){
  if(state.page <= 1) return;
  state.page -= 1;
  if(state.overview) renderRequests(state.overview);
});
$('log-next').addEventListener('click', function(){
  state.page += 1;
  if(state.overview) renderRequests(state.overview);
});
$('logs').addEventListener('click', function(ev){
  var tr = ev.target && ev.target.closest ? ev.target.closest('tr[data-log-id]') : null;
  if(!tr) return;
  lastRequestTrigger = tr;
  requestView = 'overview';
  openRequestDialog(tr.getAttribute('data-log-id'));
});
$('logs').addEventListener('keydown', function(ev){
  if(ev.key !== 'Enter' && ev.key !== ' ') return;
  var tr = ev.target && ev.target.closest ? ev.target.closest('tr[data-log-id]') : null;
  if(!tr) return;
  ev.preventDefault();
  lastRequestTrigger = tr;
  requestView = 'overview';
  openRequestDialog(tr.getAttribute('data-log-id'));
});
// Live dashboard updates over WebSocket (auto-reconnect).
var adminRealtime = (function(){
  var ws = null, retry = 0, retryTimer = null, pingTimer = null, everConnected = false, liveTimer = null, lastLiveLoadAt = 0;
  var LIVE_MIN_INTERVAL_MS = 10000;
  function setLive(st, label){
    var el = $('admin-live');
    if(!el) return;
    el.dataset.state = st;
    var txt = $('admin-live-text');
    if(txt) txt.textContent = label;
    el.title = st === 'live' ? 'Connected — dashboard updates arrive automatically over WebSocket'
      : st === 'offline' ? 'Reconnecting — live updates resume automatically' : 'Connecting to live updates…';
  }
  function liveLoad(force){
    clearTimeout(liveTimer);
    var delay = 0;
    if(!force){
      var elapsed = Date.now() - lastLiveLoadAt;
      if(elapsed < LIVE_MIN_INTERVAL_MS) delay = LIVE_MIN_INTERVAL_MS - elapsed;
    }
    liveTimer = setTimeout(function(){
      if(document.hidden){ pendingLiveReload = true; return; }
      if(!state.authUser) return;
      if(anyAdminDialogOpen()){ pendingLiveReload = true; return; }
      if(state.loading){ liveLoad(true); return; }
      pendingLiveReload = false;
      lastLiveLoadAt = Date.now();
      load(false);
    }, delay);
  }
  function schedule(){
    clearTimeout(retryTimer);
    if(!state.authUser) return;
    var delay = Math.min(15000, 1000 * Math.pow(2, Math.min(retry, 4)));
    retry++;
    retryTimer = setTimeout(function(){ if(!document.hidden && state.authUser) connect(); }, delay);
  }
  function connect(){
    if(!state.authUser) return;
    if(!('WebSocket' in window)){ setLive('offline', 'Offline'); return; }
    if(ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    clearTimeout(retryTimer);
    setLive('connecting', 'Connecting');
    var proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    var sock;
    try { sock = new WebSocket(proto + '//' + location.host + '/realtime'); }
    catch(e){ setLive('offline', 'Retrying'); schedule(); return; }
    ws = sock;
    sock.onopen = function(){
      if(ws !== sock) return;
      retry = 0;
      setLive('live', 'Live');
      clearInterval(pingTimer);
      pingTimer = setInterval(function(){
        if(ws && ws.readyState === 1){ try { ws.send(JSON.stringify({ type: 'ping' })); } catch(e){} }
      }, 30000);
      if(everConnected || !state.overview) liveLoad();
      everConnected = true;
    };
    sock.onmessage = function(ev){
      if(ws !== sock) return;
      var m = null;
      try { m = JSON.parse(ev.data); } catch(e){ return; }
      if(!m || typeof m !== 'object') return;
      if(m.type === 'status' || m.type === 'admin') liveLoad();
    };
    sock.onclose = function(){
      if(ws !== sock) return;
      ws = null;
      clearInterval(pingTimer);
      if(!state.authUser) return;
      setLive('offline', 'Retrying');
      schedule();
    };
    sock.onerror = function(){ try { sock.close(); } catch(e){} };
  }
  function disconnect(){
    clearTimeout(retryTimer); retryTimer = null;
    clearInterval(pingTimer); pingTimer = null;
    clearTimeout(liveTimer); liveTimer = null;
    retry = 0; everConnected = false;
    var sock = ws; ws = null;
    if(sock){ try { sock.close(1000); } catch(e){} }
    setLive('connecting', 'Connecting');
  }
  function refresh(){ liveLoad(true); }
  document.addEventListener('visibilitychange', function(){
    if(document.hidden || !state.authUser) return;
    pendingLiveReload = false;
    if(!ws || ws.readyState > 1){ retry = 0; connect(); }
    liveLoad();
  });
  window.addEventListener('online', function(){
    if(!state.authUser) return;
    retry = 0; connect(); liveLoad();
  });
  return { connect: connect, disconnect: disconnect, refresh: refresh };
})();
$('pw-toggle').addEventListener('click', function(){
  var input = $('login-pass');
  var show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  this.textContent = show ? 'Hide' : 'Show';
  this.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  this.setAttribute('aria-pressed', show ? 'true' : 'false');
  input.focus();
});
$('login-form').addEventListener('submit', async function(ev){
  ev.preventDefault();
  setLoginError('');
  var user = $('login-user').value.trim();
  var pass = $('login-pass').value;
  if(!user){ setLoginError('Enter your admin username.'); $('login-user').focus(); return; }
  if(!pass){ setLoginError('Enter your admin password.'); $('login-pass').focus(); return; }
  setLoginBusy(true, 'Signing in…');
  try {
    var r = await fetch('/admin/api/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: user, password: pass })
    });
    var d = await r.json().catch(function(){ return null; });
    if(!r.ok){
      var err = d && d.error;
      var msg = err && typeof err === 'object' ? (err.message || 'Sign in failed') : (typeof err === 'string' ? err : 'Sign in failed');
      if(r.status === 429){
        var retry = d && d.retry_after ? Number(d.retry_after) : Number(r.headers.get('Retry-After') || 0);
        if(retry > 0){
          var mins = Math.ceil(retry / 60);
          msg = 'Too many failed sign-in attempts. Try again in ' + (mins > 1 ? mins + ' minutes' : 'about a minute') + '.';
        }
      }
      setLoginBusy(false, 'Sign in');
      setLoginError(msg);
      $('login-pass').value = '';
      $('login-pass').focus();
      return;
    }
    $('login-pass').value = '';
    enterDashboard((d && d.user) || user, d && d.expires_at);
  } catch(e){
    setLoginBusy(false, 'Sign in');
    setLoginError('Network error — could not reach the admin API. Check your connection and try again.');
  }
});
$('logout-btn').addEventListener('click', async function(){
  var btn = $('logout-btn');
  var label = $('logout-label');
  btn.disabled = true;
  btn.setAttribute('aria-label', 'Signing out…');
  if(label) label.textContent = 'Signing out…'; else btn.textContent = 'Signing out…';
  try {
    var r = await fetch('/admin/api/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    if(!r.ok) throw new Error('Logout failed');
    location.reload();
  } catch(e){
    btn.disabled = false;
    btn.setAttribute('aria-label', 'Sign out');
    if(label) label.textContent = 'Sign out'; else btn.textContent = 'Sign out';
    toast('Could not sign out. Check your connection and try again.', 'err');
  }
});

// Sticky header metrics + section nav scrollspy
(function(){
  var links = Array.prototype.slice.call(document.querySelectorAll('#app-subnav a[href^="#"]'));
  var header = $('app-header');
  var sub = $('app-subnav');
  var pinned = null, pinApplied = false, current = null, ticking = false;
  function syncSticky(){
    var root = document.documentElement;
    if(header && !header.classList.contains('hidden')) root.style.setProperty('--topbar-h', header.offsetHeight + 'px');
    var desktopSub = window.innerWidth > 860 && sub && !sub.classList.contains('hidden');
    root.style.setProperty('--subnav-h', (desktopSub ? sub.offsetHeight : 0) + 'px');
  }
  function update(){
    ticking = false;
    if(!state.authUser || !links.length) return;
    var hH = header ? header.offsetHeight : 58;
    var sH = window.innerWidth > 860 && sub ? sub.offsetHeight : 0;
    var offset = hH + sH + 28;
    var active = links[0], activeIdx = 0;
    for(var i = 0; i < links.length; i++){
      var target = document.querySelector(links[i].getAttribute('href'));
      if(target && target.getBoundingClientRect().top <= offset){ active = links[i]; activeIdx = i; }
    }
    // Sections that sit side by side (Provider / Create key) share a scroll
    // position: keep the row's first link active unless the user picked another.
    var activeTop = document.querySelector(active.getAttribute('href')).getBoundingClientRect().top;
    var firstIdx = activeIdx;
    while(firstIdx > 0){
      var prev = document.querySelector(links[firstIdx - 1].getAttribute('href'));
      if(!prev || Math.abs(prev.getBoundingClientRect().top - activeTop) > 6) break;
      firstIdx--;
    }
    if(pinned && links.slice(firstIdx, activeIdx + 1).indexOf(pinned) !== -1){
      active = pinned;
      pinApplied = true;
    } else {
      if(pinned && pinApplied){ pinned = null; pinApplied = false; }
      active = links[firstIdx];
    }
    if(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) active = links[links.length - 1];
    if(active === current) return;
    current = active;
    links.forEach(function(a){
      var on = a === active;
      a.classList.toggle('is-active', on);
      if(on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  links.forEach(function(a){
    a.addEventListener('click', function(){
      pinned = a;
      // Side-by-side sections share a scroll position, so a click may not move
      // the page (and fire scroll). Refresh the highlight right away.
      if(!ticking){ ticking = true; requestAnimationFrame(update); }
    });
  });
  function onScroll(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }
  function onResize(){ syncSticky(); onScroll(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('load', onResize);
  window.__updateNav = update;
})();

// Page-wide cursor spotlight (fine pointers only).
(function(){
  if(!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  if(rm && rm.matches) return;
  var el = document.getElementById('bg-spotlight');
  if(!el) return;
  var x = -400, y = -400, tx = x, ty = y, raf = 0;
  function tick(){
    raf = 0;
    if(document.hidden) return;
    x += (tx - x) * 0.16; y += (ty - y) * 0.16;
    el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    if(Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5) raf = requestAnimationFrame(tick);
  }
  function queue(){ if(!raf && !document.hidden) raf = requestAnimationFrame(tick); }
  window.addEventListener('pointermove', function(ev){
    if(document.hidden) return;
    tx = ev.clientX; ty = ev.clientY;
    el.style.opacity = '1';
    queue();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function(){ el.style.opacity = '0'; });
  window.addEventListener('blur', function(){ el.style.opacity = '0'; });
  document.addEventListener('visibilitychange', function(){
    if(!document.hidden) return;
    if(raf){ cancelAnimationFrame(raf); raf = 0; }
    el.style.opacity = '0';
  });
})();

updateEndpoints();
checkSession();
