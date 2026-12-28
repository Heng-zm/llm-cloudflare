(function(){
  var baseUrl = location.origin + '/v1';
  var usageSeq = 0;
  var usageKey = '';
  var usageData = null;
  var usageSig = '';
  var usageFilter = 'all';
  var keyUsageTimer = null;
  var liveUsageMinMs = 700;
  var lastLiveUsageAt = 0;
  var rtSocket = null;
  var rtKey = '';
  var rtRetry = 0;
  var rtRetryTimer = null;
  var rtPingTimer = null;
  var rtEverConnected = false;
  var liveUsageTimer = null;
  var els = {};
  var ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var nf = null, shortTimeFmt = null, clockFmt = null, resetFmt = null, resetLabelCache = '';
  try { nf = new Intl.NumberFormat(); } catch(e){}
  try { shortTimeFmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch(e){}
  try { clockFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch(e){}
  try { resetFmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); } catch(e){}
  function $(id){ return els[id] || (els[id] = document.getElementById(id)); }
  function esc(value){
    return String(value == null ? '' : value).replace(/[&<>"']/g, function(c){ return ESC_MAP[c]; });
  }
  function num(n){ var v = Number(n || 0); return nf ? nf.format(v) : v.toLocaleString(); }
  function fmtShortTime(value){
    if(!value) return '—';
    var d = new Date(value);
    if(isNaN(d.getTime())) return '—';
    return shortTimeFmt ? shortTimeFmt.format(d) : d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function fmtDuration(ms){
    var n = Number(ms || 0);
    if(n < 1000) return n + ' ms';
    return (n / 1000).toFixed(2) + ' s';
  }
  function fmtClockNow(){
    var d = new Date();
    try { return clockFmt ? clockFmt.format(d) : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
    catch(e){ return d.toLocaleTimeString(); }
  }
  function nextBudgetResetLabel(){
    var now = new Date();
    var next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    var stamp = next.getUTCFullYear() + '-' + next.getUTCMonth();
    if(resetLabelCache && resetLabelCache.stamp === stamp) return resetLabelCache.label;
    var label;
    try { label = resetFmt ? resetFmt.format(next) : next.toISOString().slice(0, 10); }
    catch(e){ label = next.toISOString().slice(0, 10); }
    resetLabelCache = { stamp: stamp, label: label };
    return label;
  }
  function newestRequestTime(rows){
    var list = rows || [], latest = '', latestMs = -1;
    for(var i = 0; i < list.length; i++){
      var x = list[i];
      if(!x || !x.created_at) continue;
      var t = new Date(x.created_at).getTime();
      if(!isNaN(t) && t > latestMs){ latestMs = t; latest = x.created_at; }
    }
    return latest;
  }
  function setKeyFeedback(state, text){
    var el = $('key-feedback');
    var txt = $('key-feedback-text');
    if(!el || !txt) return;
    el.dataset.state = state;
    txt.innerHTML = esc(text == null ? '' : text).replace(/sk-[A-Za-z0-9-]*(?:\.{1,3})?/g, '<span class="nb">$&</span>');
  }
  function setDataState(el, state){
    if(!el) return;
    if(state) el.dataset.state = state;
    else el.removeAttribute('data-state');
  }
  function setIdleFeedback(){
    setKeyFeedback('idle', 'Paste a client API key to check it — keys start with sk-ozollm-.');
  }
  function liveUsageRefresh(){
    clearTimeout(liveUsageTimer);
    if(document.hidden) return;
    if(!/^sk-(?:ozollm|ozo|gw)-[A-Za-z0-9_-]{20,}$/.test(keyValue())) return;
    var wait = Math.max(180, liveUsageMinMs - (Date.now() - lastLiveUsageAt));
    liveUsageTimer = setTimeout(function(){
      if(document.hidden) return;
      if(!/^sk-(?:ozollm|ozo|gw)-[A-Za-z0-9_-]{20,}$/.test(keyValue())) return;
      lastLiveUsageAt = Date.now();
      loadUsage();
    }, wait);
  }
  function rtSendAuth(){
    if(!rtSocket || rtSocket.readyState !== 1) return;
    try { rtSocket.send(JSON.stringify({ type: 'auth', key: rtKey || '' })); } catch(e){}
  }
  function rtScheduleReconnect(){
    clearTimeout(rtRetryTimer);
    var delay = Math.min(15000, 1000 * Math.pow(2, Math.min(rtRetry, 4)));
    rtRetry++;
    rtRetryTimer = setTimeout(function(){ if(!document.hidden) rtConnect(); }, delay);
  }
  function rtConnect(){
    if(!('WebSocket' in window)) return;
    if(rtSocket && (rtSocket.readyState === 0 || rtSocket.readyState === 1)) return;
    var proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    var ws;
    try { ws = new WebSocket(proto + '//' + location.host + '/realtime'); }
    catch(e){ rtScheduleReconnect(); return; }
    rtSocket = ws;
    ws.onopen = function(){
      rtRetry = 0;
      rtSendAuth();
      clearInterval(rtPingTimer);
      rtPingTimer = setInterval(function(){
        if(rtSocket && rtSocket.readyState === 1){ try { rtSocket.send(JSON.stringify({ type: 'ping' })); } catch(e){} }
      }, 30000);
      if(rtEverConnected){
        if(rtKey) liveUsageRefresh();
      }
      rtEverConnected = true;
    };
    ws.onmessage = function(ev){
      var m = null;
      try { m = JSON.parse(ev.data); } catch(e){ return; }
      if(!m || !m.type) return;
      if(m.type === 'usage') liveUsageRefresh();
    };
    ws.onclose = function(){
      if(rtSocket !== ws) return;
      rtSocket = null;
      clearInterval(rtPingTimer);
      rtScheduleReconnect();
    };
    ws.onerror = function(){ try { ws.close(); } catch(e){} };
  }
  document.addEventListener('visibilitychange', function(){
    if(document.hidden) return;
    if(!rtSocket || rtSocket.readyState > 1){ rtRetry = 0; rtConnect(); }
    if(rtKey) liveUsageRefresh();
  });
  window.addEventListener('online', function(){ rtRetry = 0; rtConnect(); });
  rtConnect();

  function localHint(status, code, message){
    var s = Number(status || 0);
    var text = (String(code || '') + ' ' + String(message || '')).toLowerCase();
    if(code === 'upstream_timeout' || s === 408 || s === 504) return 'The upstream provider timed out or the stream stalled. Retry in a moment; if it persists, ask the gateway operator to check the provider.';
    if(code === 'upstream_connection_failed') return 'The gateway could not connect to the upstream provider. Retry shortly; if it persists, ask the gateway operator to check the provider base URL and provider status.';
    if(code === 'upstream_read_failed') return 'The gateway lost the upstream provider response (connection dropped or stalled mid-reply). Retry shortly; if it persists, ask the gateway operator.';
    if(code === 'upstream_response_too_large') return 'The upstream provider response was too large for the gateway. Retry with a shorter response or enable streaming.';
    if(s >= 300 && s < 400) return 'The upstream provider returned a redirect, which the gateway does not follow. Ask the gateway operator to set the provider base URL to the final endpoint.';
    if(code === 'authentication_error') return 'Your API key is missing, wrong, or revoked. Ask the gateway operator for a valid sk-ozollm-... key.';
    if(code === 'model_not_allowed') return 'Use a model ID from GET /v1/models, or ask the gateway operator which model IDs are allowed.';
    if(code === 'provider_key_not_configured') return 'The gateway operator needs to configure the provider API key in Admin Provider settings or as the PROVIDER_API_KEY Worker secret.';
    if(s === 413 || code === 'payload_too_large') return 'The request is too large. Shorten the conversation or reduce attachments.';
    if(code === 'insufficient_quota') return 'This key reached its monthly token budget. Wait for the monthly reset shown by Retry-After, or ask the operator to raise the budget.';
    if(code === 'rate_limit_exceeded') return 'This key reached its per-minute request limit. Wait for the seconds shown by Retry-After, or ask the operator to raise the limit.';
    if(s === 402 || /insufficient.*(balance|quota)|payment required|insufficient_balance|billing/.test(text)) return 'The upstream provider account has insufficient balance or billing is inactive. Ask the gateway operator to top up the provider account.';
    if(s === 401 || s === 403) return 'The upstream provider rejected the gateway\'s provider API key or permissions. Ask the gateway operator to check the provider key.';
    if(s === 404) return 'The provider could not find the requested model or endpoint. Check the model ID and provider base URL.';
    if(s === 429) return 'The upstream provider is rate-limiting requests. Wait a moment and retry, or ask the gateway operator to review provider limits.';
    if(s === 503 || /maintenance|overloaded|temporarily unavailable|service unavailable/.test(text)) return 'The upstream provider is unavailable or under maintenance. Retry later; if it persists, ask the gateway operator to check provider status.';
    if(s === 400 || s === 422) return 'The provider rejected the request. Check the model ID and request parameters; if it persists, ask the gateway operator.';
    if(s >= 500) return 'The upstream provider returned a server error. Retry in a moment; if it persists, ask the gateway operator to check provider status.';
    return 'Check the error details above. If the problem continues, send the status, code, and time to the gateway operator.';
  }
  function describeError(status, data, fallback){
    var err = data && data.error;
    var message = '', code = '', type = '', hint = '';
    if(typeof err === 'string') message = err;
    else if(err && typeof err === 'object'){
      message = err.message || ''; code = err.code || ''; type = err.type || ''; hint = err.hint || '';
    }
    if(!message) message = fallback || ('Request failed (HTTP ' + status + ')');
    if(!hint) hint = status ? localHint(status, code, message) : 'Enter a client API key (sk-ozollm-...) from the gateway operator, then try again.';
    return { status: status, message: message, code: code, type: type, hint: hint };
  }
  async function gatewayFetch(path, options, fallback){
    var res;
    try {
      res = await fetch(baseUrl + path, options);
    } catch(e){
      return { ok: false, network: true, error: { status: 0, message: 'Network error — could not reach the gateway. Check the base URL and your connection.', hint: 'Confirm the gateway URL is correct and the service is running.' } };
    }
    var text;
    try {
      text = await res.text();
    } catch(e){
      return { ok: false, network: true, error: { status: 0, message: 'Network error — could not reach the gateway. Check the base URL and your connection.', hint: 'Confirm the gateway URL is correct and the service is running.' } };
    }
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch(e){}
    if(!res.ok) return { ok: false, error: describeError(res.status, data, fallback) };
    return { ok: true, status: res.status, data: data, text: text };
  }
  function keyValue(){ return $('key').value.trim(); }
  function applyFilterButtons(){
    ['all','ok','error'].forEach(function(f){
      var btn = $('usage-filter-' + f);
      if(!btn) return;
      var active = usageFilter === f;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  function hideUsage(){
    clearTimeout(liveUsageTimer);
    usageKey = '';
    usageData = null;
    usageSig = '';
    if(usageFilter !== 'all'){ usageFilter = 'all'; applyFilterButtons(); }
    var panel = $('usage-panel');
    if(panel.classList.contains('hidden')) return;
    panel.classList.add('hidden');
    $('usage-budget').classList.add('hidden');
    $('usage-body').classList.add('hidden');
    $('usage-message').classList.add('hidden');
    $('usage-export').disabled = true;
    $('usage-updated').textContent = '';
    var alertEl = $('usage-alert');
    if(alertEl.innerHTML || alertEl.className !== 'usage-alert hidden'){
      alertEl.className = 'usage-alert hidden';
      alertEl.innerHTML = '';
    }
    setDataState(alertEl, '');
    setDataState($('budget-note'), '');
  }
  function showUsageError(err){
    $('usage-panel').classList.remove('hidden');
    $('usage-budget').classList.add('hidden');
    $('usage-export').disabled = true;
    $('usage-updated').textContent = '';
    $('usage-alert').className = 'usage-alert hidden';
    setDataState($('usage-alert'), '');
    $('usage-alert').innerHTML = '';
    var el = $('usage-message');
    el.className = 'result bad';
    el.innerHTML =
      '<div class="result-head"><span class="pill bad">' + esc(err.status || 'Error') + '</span><span class="result-title">Usage unavailable</span></div>' +
      '<p class="result-message">' + esc(err.message || 'Could not load usage') + '</p>' +
      '<div class="result-hint"><strong>What to do:</strong> ' + esc(err.hint || 'Check the API key and try again.') + '</div>';
  }
  function filteredUsageRows(){
    var rows = (usageData && Array.isArray(usageData.requests)) ? usageData.requests : [];
    if(usageFilter === 'ok') return rows.filter(function(x){ return Number(x.status || 0) < 400; });
    if(usageFilter === 'error') return rows.filter(function(x){ return Number(x.status || 0) >= 400; });
    return rows;
  }
  function renderUsageTable(){
    var allRows = (usageData && Array.isArray(usageData.requests)) ? usageData.requests : [];
    var rows = filteredUsageRows();
    var emptyMsg = 'No logged requests for this key yet. Chat and API calls appear here; page reader calls are not logged.';
    if(allRows.length && usageFilter === 'ok') emptyMsg = 'No successful requests in the newest rows.';
    else if(allRows.length && usageFilter === 'error') emptyMsg = 'No failed requests in the newest rows.';
    $('usage-logs').innerHTML = rows.map(function(x){
      var status = Number(x.status || 0);
      var statusClass = status >= 500 ? 'bad' : (status >= 400 ? 'warn' : '');
      var tokenTotal = Number(x.total_tokens || 0);
      var breakdown = tokenTotal ? (num(x.prompt_tokens) + ' prompt · ' + num(x.completion_tokens) + ' completion') : '';
      var endpoint = (String(x.method || '') + ' ' + String(x.path || '')).trim();
      return '<tr>' +
        '<td data-label="Time" title="' + esc(x.created_at || '') + '">' + esc(fmtShortTime(x.created_at)) + '</td>' +
        '<td data-label="Model">' + esc(x.model || '—') + '</td>' +
        '<td data-label="Endpoint"><code>' + esc(endpoint || '—') + '</code></td>' +
        '<td data-label="Status"><span class="pill ' + statusClass + '">' + esc(status) + '</span></td>' +
        '<td data-label="Duration">' + esc(fmtDuration(x.duration_ms)) + '</td>' +
        '<td data-label="Tokens"' + (tokenTotal ? '' : ' class="no-tokens"') + ' title="' + esc(breakdown) + '">' + esc(tokenTotal ? num(tokenTotal) : '—') + (tokenTotal ? '<span class="cell-unit"> tokens</span>' : '') + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="6" class="empty">' + esc(emptyMsg) + '</td></tr>';
  }
  function setUsageFilter(filter){
    usageFilter = filter;
    applyFilterButtons();
    if(usageData) renderUsageTable();
  }
  function renderUsage(data){
    usageData = data || {};
    var totals = usageData.totals || {};
    var key = usageData.key || {};
    var allRows = Array.isArray(usageData.requests) ? usageData.requests : [];
    var total = Number(totals.requests || 0);
    var errors = Number(totals.errors || 0);
    var okRows = allRows.filter(function(x){ return Number(x.status || 0) < 400; }).length;
    var successRate = total ? Math.max(0, (total - errors) / total * 100) : 0;
    var errorRate = total ? errors / total * 100 : 0;
    $('usage-requests').textContent = num(total);
    $('usage-requests-sub').textContent = total ? successRate.toFixed(1) + '% success' : 'No requests yet';
    $('usage-errors').textContent = num(errors);
    $('usage-errors-sub').textContent = total ? errorRate.toFixed(1) + '% error rate' : '0.0% error rate';
    $('usage-tokens').textContent = num(totals.tokens);
    $('usage-tokens-sub').textContent = num(totals.prompt_tokens) + ' prompt · ' + num(totals.completion_tokens) + ' completion';
    $('usage-duration').textContent = total ? fmtDuration(totals.avg_duration_ms) : '—';
    $('usage-duration-sub').textContent = total ? 'Across all logged requests' : 'No requests yet';
    var budget = Number(key.monthly_token_budget || 0);
    var used = Number(key.tokens_used_month || 0);
    var rpm = Number(key.rate_limit_rpm || 0);
    var pct = budget > 0 ? Math.max(0, Math.min(100, used / budget * 100)) : 0;
    var bState = budget > 0 ? (used >= budget ? 'bad' : (pct >= 80 ? 'warn' : '')) : '';
    var resetLabel = nextBudgetResetLabel();
    var alertEl = $('usage-alert');
    if(budget > 0){
      $('usage-budget').classList.remove('hidden');
      $('budget-fill').style.width = pct.toFixed(1) + '%';
      setDataState($('budget-fill'), bState);
      $('budget-track').setAttribute('aria-valuenow', String(Math.round(pct)));
      $('budget-value').textContent = pct.toFixed(1) + '% used';
      $('budget-note').textContent = num(used) + ' of ' + num(budget) + ' tokens used this month · ' + num(Math.max(0, budget - used)) + ' remaining · resets ' + resetLabel + ' (UTC)';
      setDataState($('budget-note'), bState);
      if(used >= budget){
        alertEl.className = 'usage-alert';
        alertEl.dataset.state = 'bad';
        alertEl.innerHTML = '<span><strong>Monthly token budget reached.</strong> Chat and API requests with this key will fail with <code>429 insufficient_quota</code> until the gateway operator adds tokens or the budget resets on ' + esc(resetLabel) + ' (UTC).</span>';
      } else if(pct >= 80){
        alertEl.className = 'usage-alert';
        alertEl.dataset.state = 'warn';
        alertEl.innerHTML = '<span><strong>Budget nearly used.</strong> This key has used ' + esc(pct.toFixed(1)) + '% of its monthly token budget; ' + esc(num(Math.max(0, budget - used))) + ' tokens remain before the reset on ' + esc(resetLabel) + ' (UTC).</span>';
      } else {
        alertEl.className = 'usage-alert hidden';
        setDataState(alertEl, '');
        alertEl.innerHTML = '';
      }
    } else {
      $('usage-budget').classList.add('hidden');
      setDataState($('budget-note'), '');
      alertEl.className = 'usage-alert hidden';
      setDataState(alertEl, '');
      alertEl.innerHTML = '';
    }
    var keyName = key.name ? String(key.name) : 'API key';
    var keyPrefix = key.prefix ? String(key.prefix) + '…' : '';
    $('fact-key').innerHTML = 'Key: <b>' + esc(keyName) + '</b>' + (keyPrefix ? ' <code>' + esc(keyPrefix) + '</code>' : '');
    $('fact-rate').innerHTML = 'Rate limit: <b>' + (rpm > 0 ? esc(num(rpm)) + ' req/min' : 'none') + '</b>';
    $('fact-budget').innerHTML = 'Monthly budget: <b>' + (budget > 0 ? esc(num(used)) + ' / ' + esc(num(budget)) + ' tokens' : 'no limit') + '</b>';
    setDataState($('fact-budget'), bState);
    var lastAt = newestRequestTime(allRows);
    $('fact-last').innerHTML = 'Last request: <b>' + (lastAt ? esc(fmtShortTime(lastAt)) : 'none yet') + '</b>';
    var meta = total > allRows.length
      ? ('Showing newest ' + num(allRows.length) + ' of ' + num(total) + ' logged requests')
      : ('Showing ' + num(allRows.length) + ' logged ' + (allRows.length === 1 ? 'request' : 'requests'));
    $('usage-meta').textContent = meta;
    $('filter-count-all').textContent = num(allRows.length);
    $('filter-count-ok').textContent = num(okRows);
    $('filter-count-error').textContent = num(allRows.length - okRows);
    renderUsageTable();
    $('usage-export').disabled = false;
    $('usage-updated').textContent = 'Updated ' + fmtClockNow();
  }
  function activeFeedbackText(data){
    var total = Number((data && data.totals && data.totals.requests) || 0);
    return total > 0 ? 'Key active — usage loaded.' : 'Key active — no logged requests yet.';
  }
  async function loadUsage(){
    var key = keyValue();
    var seq = ++usageSeq;
    if(!key){ hideUsage(); return; }
    if(key !== usageKey){
      $('usage-body').classList.add('hidden');
      $('usage-message').classList.add('hidden');
      setKeyFeedback('pending', 'Checking key…');
    }
    var skEl = $('usage-skeleton');
    var showSkeleton = key !== usageKey && !(usageData && usageKey === key);
    if(skEl){
      skEl.classList.toggle('hidden', !showSkeleton);
      if(showSkeleton){
        $('usage-panel').classList.remove('hidden');
        $('usage-message').classList.add('hidden');
      }
    }
    var r = await gatewayFetch('/usage', { headers: { 'Authorization': 'Bearer ' + key }, cache: 'no-store' }, 'Could not load usage');
    if(seq !== usageSeq) return;
    if(skEl) skEl.classList.add('hidden');
    if(!r.ok){
      usageKey = '';
      usageData = null;
      usageSig = '';
      $('usage-body').classList.add('hidden');
      showUsageError(r.error);
      if(Number((r.error || {}).status || 0) === 401) setKeyFeedback('bad', 'This key was rejected — it may be wrong, revoked, or removed. Check the key or ask the operator.');
      else setKeyFeedback('bad', 'Could not check this key right now — see the details in the usage panel below.');
      return;
    }
    var data = r.data || {};
    var sig = JSON.stringify(data);
    var same = !!(usageData && usageKey === key && sig === usageSig);
    usageKey = key;
    $('usage-panel').classList.remove('hidden');
    $('usage-message').classList.add('hidden');
    $('usage-message').className = 'result hidden';
    if(same){
      $('usage-updated').textContent = 'Updated ' + fmtClockNow();
      if($('key-feedback').dataset.state !== 'ok') setKeyFeedback('ok', activeFeedbackText(data));
      return;
    }
    usageSig = sig;
    renderUsage(data);
    $('usage-body').classList.remove('hidden');
    setKeyFeedback('ok', activeFeedbackText(data));
  }
  $('toggle-key').addEventListener('click', function(){
    var input = $('key');
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    this.textContent = show ? 'Hide' : 'Show';
    this.setAttribute('aria-label', show ? 'Hide API key' : 'Show API key');
    this.setAttribute('aria-pressed', show ? 'true' : 'false');
    input.focus();
  });
  function queueUsageCheck(){
    clearTimeout(keyUsageTimer);
    var key = keyValue();
    var valid = /^sk-(?:ozollm|ozo|gw)-[A-Za-z0-9_-]{20,}$/.test(key);
    var nextAuth = valid ? key : '';
    if(nextAuth !== rtKey){ rtKey = nextAuth; rtSendAuth(); }
    if(key !== usageKey){ usageSeq++; hideUsage(); }
    if(!key){ setIdleFeedback(); return; }
    if(!valid){
      if(!/^sk-(?:ozollm|ozo|gw)-/.test(key) && /^sk-(?:ozollm|ozo|gw)-/i.test(key)){
        setKeyFeedback('warn', 'Client keys start with lowercase sk-ozollm- — check for autocapitalization.');
      } else if(!/^sk-(?:ozollm|ozo|gw)-/.test(key) && key.length >= 3 && !/^sk-(?:ozollm|ozo|g|gw)/i.test(key)){
        setKeyFeedback('warn', 'That doesn\'t look like a gateway key — client keys start with sk-ozollm-.');
      } else {
        setKeyFeedback('idle', 'Keep typing — the key check starts automatically once the key is complete.');
      }
      return;
    }
    if(key === usageKey && usageData){
      if($('key-feedback').dataset.state !== 'ok') setKeyFeedback('ok', activeFeedbackText(usageData));
      return;
    }
    setKeyFeedback('pending', 'Checking key…');
    keyUsageTimer = setTimeout(function(){ loadUsage(); }, 450);
  }
  $('key').addEventListener('input', queueUsageCheck);
  $('key').addEventListener('change', queueUsageCheck);
  ['all','ok','error'].forEach(function(f){
    $('usage-filter-' + f).addEventListener('click', function(){ setUsageFilter(f); });
  });
  function csvCell(value){
    var text = String(value == null ? '' : value);
    if(/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  $('usage-export').addEventListener('click', function(){
    var btn = $('usage-export');
    var rows = filteredUsageRows();
    if(!rows.length){
      btn.textContent = 'No rows to export';
      setTimeout(function(){ btn.textContent = 'Export CSV'; }, 1600);
      return;
    }
    var header = ['Time', 'Model', 'Endpoint', 'Status', 'Duration (ms)', 'Prompt tokens', 'Completion tokens', 'Total tokens'];
    var lines = [header.map(csvCell).join(',')].concat(rows.map(function(x){
      return [
        x.created_at || '',
        x.model || '',
        (String(x.method || '') + ' ' + String(x.path || '')).trim(),
        Number(x.status || 0),
        Number(x.duration_ms || 0),
        Number(x.prompt_tokens || 0),
        Number(x.completion_tokens || 0),
        Number(x.total_tokens || 0)
      ].map(csvCell).join(',');
    }));
    var blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'gateway-usage-' + new Date().toISOString().slice(0, 10) + (usageFilter === 'all' ? '' : '-' + usageFilter) + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    btn.textContent = 'Exported ' + rows.length;
    setTimeout(function(){ btn.textContent = 'Export CSV'; }, 1600);
  });
  $('clear-all').addEventListener('click', function(){
    clearTimeout(keyUsageTimer);
    usageSeq++;
    $('key').value = '';
    rtKey = '';
    rtSendAuth();
    $('key').type = 'password';
    $('toggle-key').textContent = 'Show';
    $('toggle-key').setAttribute('aria-label', 'Show API key');
    $('toggle-key').setAttribute('aria-pressed', 'false');
    $('usage-message').className = 'result hidden';
    $('usage-message').innerHTML = '';
    hideUsage();
    setIdleFeedback();
    $('key').focus();
  });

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
})();
