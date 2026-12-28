(function(){
  'use strict';
  var $ = function(id){ return document.getElementById(id); };
  var root = document.documentElement;
  var reduceMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function prefersReducedMotion(){ return !!(reduceMotionQuery && reduceMotionQuery.matches); }
  var baseUrl = location.origin + '/v1';
  var host = location.host;
  var toastTimer = null;
  /* Bumped on scroll/resize so pointer effects can reuse cached bounding rects
     instead of forcing layout on every pointermove frame. */
  var layoutEpoch = 0;
  window.addEventListener('scroll', function(){ layoutEpoch++; }, { passive: true });
  window.addEventListener('resize', function(){ layoutEpoch++; }, { passive: true });
  function cachedRect(el, cache){
    if(!cache.rect || cache.epoch !== layoutEpoch){
      cache.rect = el.getBoundingClientRect();
      cache.epoch = layoutEpoch;
    }
    return cache.rect;
  }

  function showToast(message){
    var el = $('toast');
    if(!el) return;
    el.textContent = message;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    if(toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ el.classList.remove('show'); }, 3200);
  }

  function fallbackCopy(text){
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.setAttribute('aria-hidden', 'true');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    area.style.opacity = '0';
    area.style.fontSize = '12pt';
    var active = document.activeElement;
    document.body.appendChild(area);
    var ok = false;
    try {
      area.focus();
      area.select();
      if(area.setSelectionRange) area.setSelectionRange(0, area.value.length);
      ok = document.execCommand('copy');
    } catch(e) { ok = false; }
    document.body.removeChild(area);
    if(active && typeof active.focus === 'function'){
      try { active.focus({ preventScroll: true }); } catch(e) {}
    }
    return ok;
  }

  function copyText(text){
    if(navigator.clipboard && window.isSecureContext){
      return navigator.clipboard.writeText(text).then(function(){ return true; }).catch(function(){ return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function flashButton(btn, label, active){
    if(!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = active ? label : btn.dataset.label;
  }
  function flashCopied(btn, label){
    flashButton(btn, label || 'Copied', true);
    if(btn._flashTimer) clearTimeout(btn._flashTimer);
    btn._flashTimer = setTimeout(function(){
      btn._flashTimer = null;
      flashButton(btn, '', false);
    }, 1600);
  }

  // Dynamic endpoint details: always reflect the origin serving this page.
  $('endpoint-url').textContent = baseUrl;
  $('hero-endpoint').textContent = baseUrl;
  $('hero-host').textContent = host;
  Array.prototype.forEach.call(document.querySelectorAll('.api-origin'), function(el){
    el.textContent = location.origin;
  });

  // Copy buttons (base URL and code examples).
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy="base-url"]'), function(btn){
    btn.addEventListener('click', function(){
      copyText(baseUrl).then(function(ok){
        if(!ok){ showToast('Could not copy automatically. Select and copy manually.'); return; }
        flashCopied(btn, 'Copied');
        showToast('Gateway base URL copied');
      });
    });
  });

  // Code tabs.
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(tab, focus){
    tabs.forEach(function(t){
      var selected = t === tab;
      t.setAttribute('aria-selected', selected ? 'true' : 'false');
      t.tabIndex = selected ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if(panel) panel.classList.toggle('hidden', !selected);
    });
    if(focus) tab.focus();
    sseSync();
  }
  tabs.forEach(function(tab, index){
    tab.addEventListener('click', function(){ selectTab(tab, false); });
    tab.addEventListener('keydown', function(ev){
      var next = null;
      if(ev.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      else if(ev.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
      else if(ev.key === 'Home') next = tabs[0];
      else if(ev.key === 'End') next = tabs[tabs.length - 1];
      if(next){ ev.preventDefault(); selectTab(next, true); }
    });
  });
  $('copy-code').addEventListener('click', function(){
    var btn = this;
    var panel = document.querySelector('.tab-panel:not(.hidden) code');
    if(!panel) return;
    var text = panel.textContent.replace(/^\n+|\s+$/g, '');
    copyText(text).then(function(ok){
      if(!ok){ showToast('Could not copy automatically. Select and copy manually.'); return; }
      flashCopied(btn, 'Copied');
      showToast('Code example copied');
    });
  });

  // Animated SSE response demo in the hero console.
  var SSE_CHUNKS = [
    '<span class="tok-prop">data:</span> {<span class="tok-prop">"id"</span>:<span class="tok-str">"chatcmpl-gw-demo"</span>,<span class="tok-prop">"object"</span>:<span class="tok-str">"chat.completion.chunk"</span>,<span class="tok-prop">"choices"</span>:[{<span class="tok-prop">"index"</span>:<span class="tok-num">0</span>,<span class="tok-prop">"delta"</span>:{<span class="tok-prop">"role"</span>:<span class="tok-str">"assistant"</span>},<span class="tok-prop">"finish_reason"</span>:<span class="tok-kw">null</span>}]}',
    '<span class="sse-blank">&nbsp;</span>',
    '<span class="tok-prop">data:</span> {<span class="tok-prop">"choices"</span>:[{<span class="tok-prop">"delta"</span>:{<span class="tok-prop">"content"</span>:<span class="tok-str">"Hello"</span>}}]}',
    '<span class="tok-prop">data:</span> {<span class="tok-prop">"choices"</span>:[{<span class="tok-prop">"delta"</span>:{<span class="tok-prop">"content"</span>:<span class="tok-str">" from"</span>}}]}',
    '<span class="tok-prop">data:</span> {<span class="tok-prop">"choices"</span>:[{<span class="tok-prop">"delta"</span>:{<span class="tok-prop">"content"</span>:<span class="tok-str">" LLM Gateway"</span>}}]}',
    '<span class="tok-prop">data:</span> {<span class="tok-prop">"choices"</span>:[{<span class="tok-prop">"delta"</span>:{}}],<span class="tok-prop">"usage"</span>:{<span class="tok-prop">"prompt_tokens"</span>:<span class="tok-num">9</span>,<span class="tok-prop">"completion_tokens"</span>:<span class="tok-num">5</span>,<span class="tok-prop">"total_tokens"</span>:<span class="tok-num">14</span>}}',
    '<span class="sse-blank">&nbsp;</span>',
    '<span class="tok-prop">data:</span> <span class="tok-cmd">[DONE]</span>'
  ];
  var sseTimer = 0, sseReplay = 0, ssePos = 0;
  var sseCode = document.getElementById('sse-demo');
  var sseTab = document.getElementById('ctab-sse-btn');
  var SSE_CARET = '<span class="sse-caret" aria-hidden="true"></span>';
  function sseStop(){
    if(sseTimer){ clearInterval(sseTimer); sseTimer = 0; }
    if(sseReplay){ clearTimeout(sseReplay); sseReplay = 0; }
  }
  function sseRender(){
    var out = '';
    for(var i = 0; i < ssePos; i++) out += '<span class="sse-line">' + SSE_CHUNKS[i] + '</span>\n';
    sseCode.innerHTML = out + (ssePos < SSE_CHUNKS.length ? SSE_CARET : '');
  }
  function sseStart(){
    sseStop();
    if(!sseCode) return;
    if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      ssePos = SSE_CHUNKS.length;
      sseRender();
      return;
    }
    ssePos = 0;
    sseRender();
    sseTimer = setInterval(function(){
      ssePos++;
      if(ssePos >= SSE_CHUNKS.length){
        clearInterval(sseTimer); sseTimer = 0;
        sseRender();
        sseReplay = setTimeout(function(){
          if(sseTab && sseTab.getAttribute('aria-selected') === 'true' && !document.hidden) sseStart();
        }, 3400);
        return;
      }
      sseRender();
    }, 130);
  }
  function sseSync(){
    var on = sseTab && sseTab.getAttribute('aria-selected') === 'true' && !document.hidden;
    if(on) sseStart(); else sseStop();
  }
  document.addEventListener('visibilitychange', sseSync);


  // Public status hint.
  function setStatus(kind, label, hint){
    var pill = $('status-pill');
    if(!pill) return;
    pill.classList.remove('unknown', 'ok', 'degraded');
    pill.classList.add(kind === 'ok' ? 'ok' : kind === 'degraded' ? 'degraded' : 'unknown');
    var statusText = $('status-text'); if(statusText) statusText.textContent = label;
    var statusHint = $('status-hint'); if(statusHint) statusHint.textContent = hint;
  }
  var statusInFlight = false;
  function renderStatus(d){
    var provider = d && d.provider ? d.provider : {};
    var hint = typeof provider.hint === 'string' && provider.hint ? provider.hint : '';
    if(provider.status === 'ok') setStatus('ok', 'Operational', hint || 'The most recent request succeeded.');
    else if(provider.status === 'degraded') setStatus('degraded', 'Degraded', hint || 'The most recent request failed.');
    else setStatus('unknown', 'Status unknown', hint || 'No request status is available yet.');
  }
  function refreshStatus(){
    if(statusInFlight) return;
    if(typeof fetch !== 'function'){
      setStatus('unknown', 'Status unavailable', 'This browser cannot reach the gateway status endpoint.');
      return;
    }
    statusInFlight = true;
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var abortTimer = ctrl ? setTimeout(function(){ ctrl.abort(); }, 8000) : null;
    function done(){ statusInFlight = false; if(abortTimer) clearTimeout(abortTimer); }
    fetch('/status', { headers: { 'Accept': 'application/json' }, cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function(r){ if(!r.ok) throw new Error('status'); return r.json(); })
      .then(renderStatus)
      .catch(function(){
        setStatus('unknown', 'Status unavailable', 'Could not reach the gateway status endpoint.');
      })
      .then(done);
  }
  refreshStatus();

  // Live status updates over WebSocket (auto-reconnect).
  (function(){
    if(!('WebSocket' in window)) return;
    var ws = null, retry = 0, retryTimer = null, pingTimer = null, everConnected = false, liveTimer = null;
    function liveStatus(){
      clearTimeout(liveTimer);
      liveTimer = setTimeout(function(){ if(!document.hidden) refreshStatus(); }, 120);
    }
    function schedule(){
      clearTimeout(retryTimer);
      var delay = Math.min(15000, 1000 * Math.pow(2, Math.min(retry, 4)));
      retry++;
      retryTimer = setTimeout(function(){ if(!document.hidden) connect(); }, delay);
    }
    function connect(){
      if(ws && (ws.readyState === 0 || ws.readyState === 1)) return;
      var proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      var sock;
      try { sock = new WebSocket(proto + '//' + location.host + '/realtime'); }
      catch(e){ schedule(); return; }
      ws = sock;
      sock.onopen = function(){
        retry = 0;
        clearInterval(pingTimer);
        pingTimer = setInterval(function(){
          if(ws && ws.readyState === 1){ try { ws.send(JSON.stringify({ type: 'ping' })); } catch(e){} }
        }, 30000);
        if(everConnected) liveStatus();
        everConnected = true;
      };
      sock.onmessage = function(ev){
        var m = null;
        try { m = JSON.parse(ev.data); } catch(e){ return; }
        if(!m || m.type !== 'status') return;
        if(m.data) renderStatus(m.data);
        else liveStatus();
      };
      sock.onclose = function(){
        if(ws !== sock) return;
        ws = null;
        clearInterval(pingTimer);
        schedule();
      };
      sock.onerror = function(){ try { sock.close(); } catch(e){} };
    }
    document.addEventListener('visibilitychange', function(){
      if(document.hidden) return;
      refreshStatus();
      if(!ws || ws.readyState > 1){ retry = 0; connect(); }
    });
    window.addEventListener('online', function(){ retry = 0; connect(); });
    connect();
  })();

  // Typewriter headline: frame-synced timing (no timer drift), paused when hidden, offscreen, or reduced-motion.
  (function(){
    var typed = $('typed-text');
    if(!typed) return;
    var phrases = ['every LLM call.', 'every chat reply.', 'every AI request.', 'every API call.', 'every model call.'];
    var caret = document.querySelector('.caret');
    var TYPE_MS = 58, DELETE_MS = 28, HOLD_MS = 2300, GAP_MS = 340;
    var phraseIndex = 0, charIndex = phrases[0].length;
    var phase = 'hold';
    var acc = 0, lastTs = 0, rafId = 0, typingClass = false;
    var inView = true;

    function setTyping(active){
      active = !!active;
      if(typingClass === active) return;
      typingClass = active;
      if(caret) caret.classList.toggle('is-typing', active);
    }
    function frame(now){
      rafId = 0;
      if(!inView || document.hidden){ setTyping(false); return; }
      if(prefersReducedMotion()){ resetStatic(); return; }
      if(!lastTs){ lastTs = now; rafId = requestAnimationFrame(frame); return; }
      var dt = now - lastTs;
      lastTs = now;
      if(dt > 100) dt = 100;
      acc += dt;
      var phrase = phrases[phraseIndex];
      var changed = false, guard = 0;
      while(guard++ < 4){
        if(phase === 'hold'){
          if(acc < HOLD_MS) break;
          acc = 0; phase = 'delete'; setTyping(true);
        } else if(phase === 'delete'){
          if(acc < DELETE_MS) break;
          acc -= DELETE_MS;
          if(charIndex > 0) charIndex--;
          changed = true;
          if(charIndex === 0){
            acc = 0; phase = 'gap'; setTyping(false);
            break;
          }
        } else if(phase === 'gap'){
          if(acc < GAP_MS) break;
          acc = 0; phraseIndex = (phraseIndex + 1) % phrases.length;
          phrase = phrases[phraseIndex]; phase = 'type'; setTyping(true);
        } else {
          if(acc < TYPE_MS) break;
          acc -= TYPE_MS;
          if(charIndex < phrase.length) charIndex++;
          changed = true;
          if(charIndex >= phrase.length){
            acc = 0; phase = 'hold'; setTyping(false);
            break;
          }
        }
      }
      if(changed) typed.textContent = phrase.slice(0, charIndex);
      rafId = requestAnimationFrame(frame);
    }
    function stop(){
      if(rafId){ cancelAnimationFrame(rafId); rafId = 0; }
      lastTs = 0;
      setTyping(false);
    }
    function shouldRun(){ return inView && !document.hidden && !prefersReducedMotion(); }
    function sync(){
      if(!shouldRun()){
        if(prefersReducedMotion()) resetStatic();
        else stop();
        return;
      }
      if(!rafId){ lastTs = 0; acc = 0; rafId = requestAnimationFrame(frame); }
    }
    function resetStatic(){
      stop();
      phraseIndex = 0; charIndex = phrases[0].length; phase = 'hold'; acc = 0;
      if(typed.textContent !== phrases[0]) typed.textContent = phrases[0];
    }
    document.addEventListener('visibilitychange', sync);
    if(reduceMotionQuery){
      var onMotionPref = function(){
        if(prefersReducedMotion()) resetStatic();
        else sync();
      };
      if(reduceMotionQuery.addEventListener) reduceMotionQuery.addEventListener('change', onMotionPref);
      else if(reduceMotionQuery.addListener) reduceMotionQuery.addListener(onMotionPref);
    }
    if('IntersectionObserver' in window){
      try {
        new IntersectionObserver(function(entries){
          inView = entries.length ? entries[entries.length - 1].isIntersecting : true;
          sync();
        }, { threshold: 0 }).observe(typed);
      } catch(e) {}
    }
    if(prefersReducedMotion()) resetStatic();
    else sync();
  })();

  // Scroll reveal motion.
  (function(){
    if(!('IntersectionObserver' in window) || prefersReducedMotion() || !root.classList.contains('js')) return;
    var groups = [
      { sel: '.section-head', step: 0 },
      { sel: '.feature-card', step: 70 },
      { sel: '.api-panel', step: 0 },
      { sel: '.api-foot', step: 0, delay: 100 },
      { sel: '.steps li', step: 90 },
      { sel: '.quick-note', step: 0, delay: 120 },
      { sel: '.quick-links', step: 0, delay: 180 },
      { sel: '.code-window', step: 0, delay: 100, dir: 'right' },
      { sel: '.faq-item', step: 55 },
      { sel: '.cta-band', step: 0 }
    ];
    var pending = [];
    groups.forEach(function(group){
      var nodes = document.querySelectorAll(group.sel);
      Array.prototype.forEach.call(nodes, function(el, i){
        el.setAttribute('data-reveal', group.dir || 'up');
        var delay = (group.delay || 0) + i * (group.step || 0);
        if(delay) el.style.setProperty('--reveal-delay', delay + 'ms');
        pending.push(el);
      });
    });
    if(!pending.length) return;
    function finish(el){
      el.classList.remove('is-revealed');
      el.removeAttribute('data-reveal');
      el.style.removeProperty('--reveal-delay');
    }
    try {
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(!entry.isIntersecting) return;
          var el = entry.target;
          io.unobserve(el);
          el.classList.add('is-revealed');
          var delay = parseFloat(el.style.getPropertyValue('--reveal-delay')) || 0;
          setTimeout(function(){ finish(el); }, delay + 900);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
      pending.forEach(function(el){ io.observe(el); });
      // Safeguard: reveal anything already near the viewport if the observer stays silent.
      setTimeout(function(){
        pending.forEach(function(el){
          if(!el.hasAttribute('data-reveal') || el.classList.contains('is-revealed')) return;
          var rect = el.getBoundingClientRect();
          if(rect.top < window.innerHeight * 1.15 && rect.bottom > -40){
            try { io.unobserve(el); } catch(e) {}
            el.classList.add('is-revealed');
            setTimeout(function(){ finish(el); }, 1000);
          }
        });
      }, 4000);
    } catch(err) {
      pending.forEach(finish);
    }
  })();

  // Pause the client marquee while it is offscreen or the tab is hidden.
  (function(){
    var marquee = document.querySelector('.clients-marquee');
    if(!marquee) return;
    var visible = true;
    function sync(){
      marquee.classList.toggle('is-paused', document.hidden || !visible);
    }
    if('IntersectionObserver' in window){
      try {
        new IntersectionObserver(function(entries){
          var entry = entries[entries.length - 1];
          visible = !!(entry && entry.isIntersecting);
          sync();
        }, { rootMargin: '80px 0px' }).observe(marquee);
      } catch(e) {}
    }
    document.addEventListener('visibilitychange', sync);
    sync();
  })();

  // Cursor spotlight on feature cards (fine pointers only).
  (function(){
    if(!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || prefersReducedMotion()) return;
    Array.prototype.forEach.call(document.querySelectorAll('.feature-card'), function(card){
      var frame = 0, cx = 0, cy = 0, cache = { rect: null, epoch: -1 };
      function apply(){
        frame = 0;
        var rect = cachedRect(card, cache);
        card.style.setProperty('--mx', (cx - rect.left) + 'px');
        card.style.setProperty('--my', (cy - rect.top) + 'px');
      }
      card.addEventListener('pointermove', function(ev){
        if(ev.pointerType && ev.pointerType !== 'mouse' && ev.pointerType !== 'pen') return;
        cx = ev.clientX; cy = ev.clientY;
        if(!frame) frame = requestAnimationFrame(apply);
      }, { passive: true });
      card.addEventListener('pointerleave', function(){
        if(frame){ cancelAnimationFrame(frame); frame = 0; }
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
      });
    });
  })();

  // Mouse tracking: trailing spotlight, hero parallax, console spotlight.
  (function(){
    if(!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || prefersReducedMotion()) return;
    var glow = $('cursor-glow');
    var hero = document.querySelector('.hero');
    var consoleEl = document.querySelector('.console');
    var targetX = window.innerWidth / 2, targetY = window.innerHeight * 0.3;
    var curX = targetX, curY = targetY;
    var glowFrame = 0, primed = false;

    function renderGlow(){
      glowFrame = 0;
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      glow.style.transform = 'translate3d(' + curX.toFixed(1) + 'px,' + curY.toFixed(1) + 'px,0)';
      if(Math.abs(targetX - curX) > 0.4 || Math.abs(targetY - curY) > 0.4){
        glowFrame = requestAnimationFrame(renderGlow);
      }
    }
    if(glow){
      window.addEventListener('pointermove', function(ev){
        if(ev.pointerType && ev.pointerType !== 'mouse' && ev.pointerType !== 'pen') return;
        targetX = ev.clientX;
        targetY = ev.clientY;
        if(!primed){
          primed = true;
          curX = targetX;
          curY = targetY;
          glow.classList.add('is-active');
        }
        if(!glowFrame) glowFrame = requestAnimationFrame(renderGlow);
      }, { passive: true });
      document.documentElement.addEventListener('mouseleave', function(){
        glow.classList.remove('is-active');
        primed = false;
      });
      window.addEventListener('blur', function(){
        glow.classList.remove('is-active');
        primed = false;
      });
    }

    if(hero){
      var heroFrame = 0, hx = 0, hy = 0, hcx = 0, hcy = 0, heroHover = false;
      var heroCache = { rect: null, epoch: -1 };
      function applyHero(){
        heroFrame = 0;
        if(heroHover){
          var rect = cachedRect(hero, heroCache);
          if(rect.width && rect.height){
            hx = Math.max(-1, Math.min(1, ((hcx - rect.left) / rect.width) * 2 - 1));
            hy = Math.max(-1, Math.min(1, ((hcy - rect.top) / rect.height) * 2 - 1));
          }
        } else {
          hx = 0; hy = 0;
        }
        hero.style.setProperty('--px', hx.toFixed(3));
        hero.style.setProperty('--py', hy.toFixed(3));
      }
      hero.addEventListener('pointermove', function(ev){
        if(ev.pointerType && ev.pointerType !== 'mouse' && ev.pointerType !== 'pen') return;
        hcx = ev.clientX; hcy = ev.clientY; heroHover = true;
        if(!heroFrame) heroFrame = requestAnimationFrame(applyHero);
      }, { passive: true });
      hero.addEventListener('pointerleave', function(){
        heroHover = false;
        if(!heroFrame) heroFrame = requestAnimationFrame(applyHero);
      });
    }

    if(consoleEl){
      var consoleFrame = 0, cx = 0, cy = 0, ccx = 0, ccy = 0;
      var consoleCache = { rect: null, epoch: -1 };
      function applyConsole(){
        consoleFrame = 0;
        var rect = cachedRect(consoleEl, consoleCache);
        cx = ccx - rect.left;
        cy = ccy - rect.top;
        consoleEl.style.setProperty('--cx', cx + 'px');
        consoleEl.style.setProperty('--cy', cy + 'px');
      }
      consoleEl.addEventListener('pointermove', function(ev){
        if(ev.pointerType && ev.pointerType !== 'mouse' && ev.pointerType !== 'pen') return;
        ccx = ev.clientX; ccy = ev.clientY;
        if(!consoleFrame) consoleFrame = requestAnimationFrame(applyConsole);
      }, { passive: true });
      consoleEl.addEventListener('pointerleave', function(){
        if(consoleFrame){ cancelAnimationFrame(consoleFrame); consoleFrame = 0; }
        consoleEl.style.removeProperty('--cx');
        consoleEl.style.removeProperty('--cy');
      });
    }
  })();

  // Console parallax tilt (fine pointers, motion allowed).
  (function(){
    var stage = document.querySelector('.console-stage');
    if(!stage || !window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || prefersReducedMotion()) return;
    var el = stage.querySelector('.console');
    if(!el) return;
    var raf = 0, nx = 0, ny = 0, active = false, scx = 0, scy = 0;
    var stageCache = { rect: null, epoch: -1 };
    function apply(){
      raf = 0;
      var r = cachedRect(stage, stageCache);
      if(!r.width || !r.height) return;
      nx = Math.max(-1, Math.min(1, ((scx - r.left) / r.width) * 2 - 1));
      ny = Math.max(-1, Math.min(1, ((scy - r.top) / r.height) * 2 - 1));
      el.style.setProperty('--tilt-x', (-ny * 2.6).toFixed(3) + 'deg');
      el.style.setProperty('--tilt-y', (nx * 3.2).toFixed(3) + 'deg');
    }
    stage.addEventListener('pointermove', function(ev){
      if(ev.pointerType && ev.pointerType !== 'mouse' && ev.pointerType !== 'pen') return;
      scx = ev.clientX; scy = ev.clientY;
      active = true;
      if(!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });
    stage.addEventListener('pointerleave', function(){
      if(!active) return;
      active = false;
      if(raf){ cancelAnimationFrame(raf); raf = 0; }
      el.style.setProperty('--tilt-x', '0deg');
      el.style.setProperty('--tilt-y', '0deg');
    });
  })();

  // Aurora mesh reacts subtly to the pointer.
  (function(){
    var mesh = document.querySelector('.aurora-mesh');
    if(!mesh || !window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || prefersReducedMotion()) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    function tick(){
      raf = 0;
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      var nx = (cx / (window.innerWidth || 1)) * 2 - 1;
      var ny = (cy / (window.innerHeight || 1)) * 2 - 1;
      mesh.style.transform = 'translate3d(' + (nx * 18).toFixed(1) + 'px,' + (ny * 14).toFixed(1) + 'px,0)';
      if(Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5) raf = requestAnimationFrame(tick);
    }
    window.addEventListener('pointermove', function(ev){
      tx = ev.clientX; ty = ev.clientY;
      if(!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
  })();

  // Scroll progress bar + elevated header.
  (function(){
    var bar = $('scroll-progress');
    var topbar = document.querySelector('.topbar');
    var ticking = false;
    function update(){
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var y = window.scrollY || window.pageYOffset || 0;
      var progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      if(bar){
        bar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
        bar.classList.toggle('is-visible', y > 4);
      }
      if(topbar) topbar.classList.toggle('is-scrolled', y > 8);
    }
    function request(){
      if(!ticking){ ticking = true; requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request, { passive: true });
    update();
  })();

  // Topbar scroll-spy: highlight the section currently in view and keep it visible in the mobile nav row.
  (function(){
    var nav = document.querySelector('.nav');
    if(!nav) return;
    var items = [];
    Array.prototype.forEach.call(nav.querySelectorAll('a[href^="#"]'), function(a){
      var el = document.getElementById((a.getAttribute('href') || '').slice(1));
      if(el) items.push({ a: a, el: el });
    });
    if(!items.length) return;
    var current = null;
    var ticking = false;
    function pick(){
      ticking = false;
      var best = null;
      for(var i = 0; i < items.length; i++){
        if(items[i].el.getBoundingClientRect().top <= 132) best = items[i];
      }
      var id = best ? best.a.getAttribute('href').slice(1) : '';
      if(id === current) return;
      current = id;
      items.forEach(function(it){ it.a.classList.toggle('is-active', it.a.getAttribute('href') === '#' + current); });
      var active = current ? nav.querySelector('a.is-active') : null;
      if(active && nav.scrollWidth > nav.clientWidth + 1){
        var target = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
        if(Math.abs(nav.scrollLeft - target) > 8) nav.scrollLeft = target;
      }
    }
    function requestSpy(){ if(!ticking){ ticking = true; requestAnimationFrame(pick); } }
    window.addEventListener('scroll', requestSpy, { passive: true });
    window.addEventListener('resize', requestSpy, { passive: true });
    pick();
  })();
})();
