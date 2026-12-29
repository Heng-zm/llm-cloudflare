/* Clawd — floating mascot widget + decorative Clawd clan.
   - Bottom-left interactive mascot with page-aware bubbles + click hearts.
   - Decorative mini Clawds placed around each page (hero, section headings,
     feature cards, CTA, chat empty state, docs sidebar, 404, etc.).
   All decorative copies are aria-hidden and non-interactive. */
(function(){
  'use strict';

  var path = location.pathname || '/';
  var page = 'home';
  if(/^\/docs(\/|$)/.test(path)) page = 'docs';
  else if(/^\/chat(\/|$)/.test(path)) page = 'chat';
  else if(/^\/checkkey(\/|$)/.test(path)) page = 'checkkey';
  else if(/^\/admin(\/|$)/.test(path)) page = 'admin';
  else if(path !== '/'){
    var shellProbe = document.querySelector('main.shell');
    page = shellProbe ? 'error' : 'home';
  }

  var VARIANTS = ['classic', 'wink', 'cheer', 'sleepy'];
  /* Flat Claude terracotta palette (solid fills only — no gradients/gloss). */
  var CLAWD_BODY = '#d97757', CLAWD_ARM = '#c96647', CLAWD_FOOT = '#b8593c', CLAWD_LINE = '#a94d32';

  /* Inner markup for one Clawd pose (no outer <svg>, flat solid fills). */
  function sparkPaths(variant){
    if(variant === 'cheer'){
      /* Raised arms leave the top corners free, so the sparkles sit above the head. */
      return '<path class="clawd-spark" d="M70 1 l3.2 7.6 7.8 1.2 -5.6 5.4 1.3 7.8 -6.7-3.8 -6.7 3.8 1.3-7.8 -5.6-5.4 7.8-1.2z" fill="#ffd9a8"/>'
        + '<path class="clawd-spark clawd-spark--2" d="M99 10 l2 4.8 5 .8 -3.6 3.4 .8 5 -4.2-2.4 -4.2 2.4 .8-5 -3.6-3.4 5-.8z" fill="#ffc48f"/>';
    }
    return '<path class="clawd-spark" d="M120 18 l3.2 7.6 7.8 1.2 -5.6 5.4 1.3 7.8 -6.7-3.8 -6.7 3.8 1.3-7.8 -5.6-5.4 7.8-1.2z" fill="#ffd9a8"/>'
      + '<path class="clawd-spark clawd-spark--2" d="M20 24 l2 4.8 5 .8 -3.6 3.4 .8 5 -4.2-2.4 -4.2 2.4 .8-5 -3.6-3.4 5-.8z" fill="#ffc48f"/>';
  }
  function clawdMarkup(variant){
    var arms;
    if(variant === 'cheer'){
      /* Raised arms overlap the shoulders so they stay attached while they swing. */
      arms = ''
        + '<g class="clawd-arm clawd-arm--l clawd-arm--up"><rect x="16" y="22" width="20" height="42" rx="10" fill="' + CLAWD_ARM + '" stroke="' + CLAWD_LINE + '" stroke-width="2.5"/></g>'
        + '<g class="clawd-arm clawd-arm--r clawd-arm--up"><rect x="104" y="22" width="20" height="42" rx="10" fill="' + CLAWD_ARM + '" stroke="' + CLAWD_LINE + '" stroke-width="2.5"/></g>';
    } else {
      arms = ''
        + '<g class="clawd-arm clawd-arm--l"><rect x="8" y="56" width="20" height="34" rx="10" fill="' + CLAWD_ARM + '" stroke="' + CLAWD_LINE + '" stroke-width="2.5"/></g>'
        + '<g class="clawd-arm clawd-arm--r"><rect x="112" y="56" width="20" height="34" rx="10" fill="' + CLAWD_ARM + '" stroke="' + CLAWD_LINE + '" stroke-width="2.5"/></g>';
    }

    var eyes, mouth, extra = '';
    if(variant === 'sleepy'){
      eyes = '<g class="clawd-eyes">'
        + '<path d="M46 74 q7 7 14 0" fill="none" stroke="#2b1711" stroke-width="4.5" stroke-linecap="round"/>'
        + '<path d="M80 74 q7 7 14 0" fill="none" stroke="#2b1711" stroke-width="4.5" stroke-linecap="round"/>'
        + '</g>';
      mouth = '<path d="M65 90 q5 4 10 0" fill="none" stroke="#3b2018" stroke-width="3" stroke-linecap="round"/>';
      extra = '<g class="clawd-zzz" fill="none" stroke="#ffd9a8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'
        + '<path d="M112 14 h8 l-8 9 h8"/>'
        + '<path d="M127 6 h5 l-5 6 h5" opacity=".7"/>'
        + '</g>';
    } else if(variant === 'wink'){
      eyes = '<g class="clawd-eyes">'
        + '<rect x="46" y="65" width="14" height="21" rx="7" fill="#2b1711"/>'
        + '<circle cx="51" cy="71" r="3" fill="#fff" opacity=".92"/>'
        + '<path d="M80 74 q7 -8 14 0" fill="none" stroke="#2b1711" stroke-width="4.5" stroke-linecap="round"/>'
        + '</g>';
      mouth = '<path d="M60 88 q10 10 20 0" fill="none" stroke="#3b2018" stroke-width="3.2" stroke-linecap="round"/>';
    } else if(variant === 'cheer'){
      eyes = '<g class="clawd-eyes">'
        + '<path d="M47 76 q6 -10 12 0" fill="none" stroke="#2b1711" stroke-width="4.5" stroke-linecap="round"/>'
        + '<path d="M81 76 q6 -10 12 0" fill="none" stroke="#2b1711" stroke-width="4.5" stroke-linecap="round"/>'
        + '</g>';
      mouth = '<path d="M60 86 q10 13 20 0 z" fill="#3b2018"/>'
        + '<path d="M66 94 q4 3 8 0" fill="none" stroke="#ff9f87" stroke-width="2.6" stroke-linecap="round"/>';
    } else {
      eyes = '<g class="clawd-eyes">'
        + '<rect x="46" y="65" width="14" height="21" rx="7" fill="#2b1711"/>'
        + '<rect x="80" y="65" width="14" height="21" rx="7" fill="#2b1711"/>'
        + '<circle cx="51" cy="71" r="3" fill="#fff" opacity=".92"/>'
        + '<circle cx="85" cy="71" r="3" fill="#fff" opacity=".92"/>'
        + '</g>';
      mouth = '<path d="M62 89 q8 8 16 0" fill="none" stroke="#3b2018" stroke-width="3.2" stroke-linecap="round"/>';
    }

    return ''
      + '<ellipse class="clawd-shadow" cx="70" cy="134" rx="34" ry="6"/>'
      + '<g class="clawd-figure">'
      + '<rect x="30" y="99" width="16" height="24" rx="8" fill="' + CLAWD_FOOT + '"/>'
      + '<rect x="54" y="102" width="16" height="21" rx="8" fill="' + CLAWD_FOOT + '"/>'
      + '<rect x="74" y="102" width="16" height="21" rx="8" fill="' + CLAWD_FOOT + '"/>'
      + '<rect x="94" y="99" width="16" height="24" rx="8" fill="' + CLAWD_FOOT + '"/>'
      + arms
      + '<path d="M28 44 H44 Q46 33 50 33 H90 Q94 33 96 44 H112 Q122 44 122 54 V92 Q122 108 106 108 H34 Q18 108 18 92 V54 Q18 44 28 44 Z" fill="' + CLAWD_BODY + '" stroke="' + CLAWD_LINE + '" stroke-width="3" stroke-linejoin="round"/>'
      + eyes
      + '<ellipse cx="38" cy="91" rx="8" ry="4.5" fill="#ff9f87" opacity=".55"/>'
      + '<ellipse cx="102" cy="91" rx="8" ry="4.5" fill="#ff9f87" opacity=".55"/>'
      + mouth
      + '</g>'
      + sparkPaths(variant)
      + extra;
  }

  /* Single interactive widget keeps the full inline SVG (per-part animations). */
  function widgetSvg(){
    return '<svg class="clawd-svg" viewBox="0 0 140 146" aria-hidden="true" focusable="false">'
      + clawdMarkup('classic')
      + '</svg>';
  }

  /* Per-part animations for <use> clones. A <style> inside each <symbol> is
     cloned into the shadow tree, so decor keeps blink/wave/twinkle/Zzz while
     still sharing the sprite. Only the keyframes a pose uses are embedded.
     --clawd-play pauses offscreen copies and --clawd-delay staggers each mascot. */
  var KF = {
    shadow: '@keyframes clawdShadow{0%,100%{transform:scaleX(1);opacity:.52}50%{transform:scaleX(.84);opacity:.32}}',
    blink: '@keyframes clawdBlink{0%,90%,100%{transform:scaleY(1)}93%{transform:scaleY(.12)}96%{transform:scaleY(1)}}',
    sway: '@keyframes clawdSway{0%,100%{transform:rotate(3deg)}50%{transform:rotate(-5deg)}}',
    wave: '@keyframes clawdWave{0%,100%{transform:rotate(-4deg)}35%{transform:rotate(-28deg)}60%{transform:rotate(-12deg)}80%{transform:rotate(-24deg)}}',
    twinkle: '@keyframes clawdTwinkle{0%,100%{opacity:.35;transform:scale(.82) rotate(0deg)}50%{opacity:1;transform:scale(1.14) rotate(12deg)}}',
    zzz: '@keyframes clawdZzz{0%,100%{opacity:.2;transform:translate(0,2px)}50%{opacity:.95;transform:translate(3px,-4px)}}',
    cheerL: '@keyframes clawdCheerL{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(-22deg)}}',
    cheerR: '@keyframes clawdCheerR{0%,100%{transform:rotate(6deg)}50%{transform:rotate(22deg)}}',
    happy: '@keyframes clawdHappy{0%,100%{transform:scale(1)}50%{transform:scale(1.07,.92)}}'
  };
  var DECOR_BASE_CSS = ''
    + '.clawd-shadow{fill:rgba(0,0,0,.42);transform-box:fill-box;transform-origin:center;animation:clawdShadow 3.8s ease-in-out infinite;animation-delay:var(--clawd-delay,0s);animation-play-state:var(--clawd-play,running)}'
    + '.clawd-eyes{transform-box:fill-box;transform-origin:center;animation:clawdBlink 5.4s ease-in-out infinite;animation-delay:calc(var(--clawd-delay,0s) + .5s);animation-play-state:var(--clawd-play,running)}'
    + '.clawd-arm--l{transform-box:fill-box;transform-origin:88% 12%;animation:clawdSway 3.8s ease-in-out infinite;animation-delay:var(--clawd-delay,0s);animation-play-state:var(--clawd-play,running)}'
    + '.clawd-arm--r{transform-box:fill-box;transform-origin:12% 12%;animation:clawdWave 2.8s ease-in-out infinite;animation-delay:var(--clawd-delay,0s);animation-play-state:var(--clawd-play,running)}'
    + '.clawd-spark{transform-box:fill-box;transform-origin:center;animation:clawdTwinkle 2.8s ease-in-out infinite;animation-delay:var(--clawd-delay,0s);animation-play-state:var(--clawd-play,running)}'
    + '.clawd-spark--2{animation-delay:calc(var(--clawd-delay,0s) + .9s)}';
  var DECOR_VARIANT_CSS = {
    classic: { keys: ['shadow', 'blink', 'sway', 'wave', 'twinkle'], css: '' },
    wink: { keys: ['shadow', 'blink', 'sway', 'wave', 'twinkle'], css: '.clawd-eyes{animation-duration:6.8s}' },
    sleepy: { keys: ['shadow', 'sway', 'wave', 'twinkle', 'zzz'], css: '.clawd-eyes{animation:none}.clawd-arm--r{animation-duration:4.8s}.clawd-arm--l{animation-duration:5.6s}'
      + '.clawd-zzz{transform-box:fill-box;transform-origin:0 100%;animation:clawdZzz 3.8s ease-in-out infinite;animation-delay:var(--clawd-delay,0s);animation-play-state:var(--clawd-play,running)}' },
    cheer: { keys: ['shadow', 'twinkle', 'happy', 'cheerL', 'cheerR'], css: '.clawd-eyes{animation:clawdHappy 4.2s ease-in-out infinite;animation-delay:calc(var(--clawd-delay,0s) + .5s);animation-play-state:var(--clawd-play,running)}'
      + '.clawd-arm--up{transform-box:fill-box}'
      + '.clawd-arm--l.clawd-arm--up{transform-origin:88% 100%;animation:clawdCheerL 1.15s ease-in-out infinite;animation-delay:var(--clawd-delay,0s);animation-play-state:var(--clawd-play,running)}'
      + '.clawd-arm--r.clawd-arm--up{transform-origin:12% 100%;animation:clawdCheerR 1.15s ease-in-out infinite;animation-delay:var(--clawd-delay,0s);animation-play-state:var(--clawd-play,running)}' }
  };
  function symbolCss(variant){
    var def = DECOR_VARIANT_CSS[variant] || DECOR_VARIANT_CSS.classic;
    var css = '';
    for(var i = 0; i < def.keys.length; i++) css += KF[def.keys[i]];
    return css + DECOR_BASE_CSS + def.css;
  }

  /* One shared sprite: 4 animated flat symbols for every decor Clawd. */
  function ensureSprite(){
    if(document.getElementById('clawd-sprite')) return;
    var symbols = '';
    VARIANTS.forEach(function(v){
      symbols += '<symbol id="clawd-sym-' + v + '" viewBox="0 0 140 146">'
        + '<style>' + symbolCss(v) + '</style>' + clawdMarkup(v) + '</symbol>';
    });
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('id', 'clawd-sprite');
    svg.setAttribute('class', 'clawd-sprite');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.innerHTML = symbols;
    document.body.appendChild(svg);
  }

  function decorSvg(variant){
    var v = VARIANTS.indexOf(variant) >= 0 ? variant : 'classic';
    return '<svg class="clawd-svg" viewBox="0 0 140 146" aria-hidden="true" focusable="false"><use href="#clawd-sym-' + v + '"/></svg>';
  }

  /* Pause decor animations while offscreen (saves CPU/GPU on long pages). */
  var visibilityObserver = null;
  if(typeof IntersectionObserver === 'function'){
    visibilityObserver = new IntersectionObserver(function(entries){
      for(var i = 0; i < entries.length; i++){
        entries[i].target.classList.toggle('clawd-paused', !entries[i].isIntersecting);
      }
    }, { rootMargin: '80px 0px' });
  }
  function observeDecor(el){
    if(!el || el.__clawdObserved) return;
    el.__clawdObserved = true;
    if(visibilityObserver) visibilityObserver.observe(el);
  }

  /* ---------- Decorative Clawd clan ---------- */
  function qs(sel, root){ return (root || document).querySelector(sel); }
  function qsa(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function makeDecor(modifier, variant, size, opts){
    opts = opts || {};
    var el = document.createElement('span');
    el.className = 'clawd-decor clawd-decor--' + modifier + ' clawd--' + (variant || 'classic');
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-clawd-decor', opts.slot || modifier);
    el.style.setProperty('--clawd-size', (size || 48) + 'px');
    if(opts.delay) el.style.setProperty('--clawd-delay', opts.delay + 's');
    if(opts.flip) el.style.setProperty('--clawd-flip', '-1');
    el.innerHTML = decorSvg(variant);
    observeDecor(el);
    return el;
  }

  function place(parent, modifier, variant, size, opts){
    opts = opts || {};
    if(!parent) return null;
    if(qs('[data-clawd-decor="' + (opts.slot || modifier) + '"]', parent)) return null;
    var el = makeDecor(modifier, variant, size, opts);
    if(opts.before) parent.insertBefore(el, opts.before);
    else parent.appendChild(el);
    return el;
  }

  function crew(mount, items, modifier){
    if(!mount || qs('.clawd-crew[data-crew="' + modifier + '"]', mount)) return null;
    mount.appendChild(crewNode(items, modifier));
    return mount.lastChild;
  }

  function addDecor(){
    if(page === 'home'){
      var stage = qs('.console-stage');
      place(stage, 'perch', 'classic', 66, { slot: 'hero-perch' });

      var kicks = qsa('.section .section-head .kicker');
      var kickVariants = ['wink', 'classic', 'cheer', 'sleepy'];
      kicks.forEach(function(k, i){
        var d = makeDecor('kicker', kickVariants[i % kickVariants.length], 32, { delay: i * 0.3, slot: 'kicker-' + i });
        k.appendChild(d);
      });

      var cardVariants = ['classic', 'wink', 'cheer', 'sleepy', 'wink', 'classic'];
      qsa('.feature-card').forEach(function(card, i){
        place(card, 'pet', cardVariants[i % cardVariants.length], 46, { delay: (i % 4) * 0.35, slot: 'card-pet' });
      });

      var bar = qs('.endpoint-bar');
      place(bar, 'bar', 'wink', 42, { slot: 'endpoint-pet', before: qs('.endpoint-side', bar) });

      var quickCopy = qs('.quick-copy');
      place(quickCopy, 'pet clawd-decor--quick', 'cheer', 54, { slot: 'quick-pet' });

      var cta = qs('.cta-band');
      crew(cta, [['wink', 54], ['cheer', 62], ['classic', 50]], 'cta');
    }

    if(page === 'chat'){
      // Both panes (single view and split view) get their own crew.
      qsa('.chat-empty').forEach(function(empty){
        if(qs('[data-crew="chat-lead"]', empty)) return;
        var lead = crewNode([['wink', 46], ['cheer', 90], ['sleepy', 46]], 'chat-lead');
        lead.className += ' clawd-crew--chat-lead';
        var first = qs('.chat-empty-icon', empty);
        if(first) empty.insertBefore(lead, first); else empty.appendChild(lead);
      });
    }

    if(page === 'docs'){
      var side = qs('.side-panel');
      place(side, 'side-pet', 'sleepy', 58, { slot: 'side-pet' });
      var firstSection = qs('#main > section');
      if(firstSection){
        firstSection.classList.add('clawd-host');
        place(firstSection, 'section-peek', 'wink', 62, { slot: 'docs-peek' });
      }
      var docVariants = ['classic', 'wink', 'cheer', 'sleepy'];
      qsa('#main .card').slice(0, 4).forEach(function(card, i){
        place(card, 'pet clawd-decor--doc-pet', docVariants[i % docVariants.length], 38, { slot: 'doc-card-pet', delay: i * 0.3 });
      });
    }

    if(page === 'checkkey'){
      var heroWrap = qs('.page-hero');
      place(heroWrap, 'hero-sit', 'cheer', 72, { slot: 'checkkey-hero', delay: 0.1 });
      var sectionHead = qs('.console-section .panel-head');
      place(sectionHead, 'panel-peek', 'wink', 46, { slot: 'checkkey-panel' });
    }

    if(page === 'admin'){
      var inner = qs('.auth-inner');
      var authBrand = qs('.auth-brand', inner);
      place(inner, 'auth-sit', 'classic', 66, { slot: 'auth-pet', before: authBrand });
    }

    if(page === 'error'){
      var shell = qs('main.shell');
      var code = qs('.code', shell);
      place(shell, 'error-hero', 'sleepy', 94, { slot: 'error-hero', before: code });
      var hint = qs('.hint', shell);
      place(shell, 'error-mini', 'wink', 42, { slot: 'error-mini', before: hint });
    }

    // Footer companion on every page that has the shared footer.
    var footerBrand = qs('.site-footer .footer-brand');
    if(footerBrand){
      var footVariant = page === 'docs' ? 'sleepy' : page === 'chat' ? 'wink' : page === 'admin' ? 'cheer' : 'classic';
      place(footerBrand, 'footer-pet', footVariant, 46, { slot: 'footer-pet', delay: 0.25 });
    }
  }

  function crewNode(items, name){
    var row = document.createElement('span');
    row.className = 'clawd-crew clawd-crew--' + name;
    row.setAttribute('aria-hidden', 'true');
    row.setAttribute('data-crew', name);
    row.style.pointerEvents = 'none';
    items.forEach(function(item, i){
      row.appendChild(makeDecor('crew-item', item[0], item[1], { delay: (0.15 + i * 0.22), shadow: item[2] !== false }));
    });
    return row;
  }

  /* ---------- Floating interactive mascot ---------- */
  function addWidget(){
    if(qs('.clawd-widget')) return;
    var MESSAGES = {
      home: [
        "Hi, I'm Clawd! Welcome in. \uD83D\uDC4B",
        "One endpoint, every model. Let's build!",
        "Try the Chat Agent — it's pretty handy.",
        "Psst… copy-paste snippets are in the docs."
      ],
      docs: [
        "Need a hand? Search the sidebar.",
        "Copy a snippet and you're good to go.",
        "Stuck? Troubleshooting has your back."
      ],
      chat: [
        "Let's chat! What are we building today?",
        "I'll cheer you on from down here.",
        "The Chat Agent knows all the tools."
      ],
      checkkey: [
        "Paste a key and I'll take a peek.",
        "Your key stays in this tab — pinky promise.",
        "Budgets, limits, usage — all checked."
      ],
      admin: [
        "Welcome back, operator!",
        "Keys, budgets, providers — all under control.",
        "Looking good today. Ship it!"
      ],
      error: [
        "Oops! This page wandered off.",
        "Let's get you back home.",
        "404? More like 4-oh-Clawd."
      ]
    };
    var msgs = MESSAGES[page] || MESSAGES.home;

    var wrap = document.createElement('div');
    wrap.className = 'clawd-widget';
    wrap.setAttribute('data-page', page);
    wrap.innerHTML = ''
      + '<span class="clawd-aura" aria-hidden="true"></span>'
      + '<button class="clawd-btn" type="button" aria-label="Clawd the mascot — click to say hi">'
      + widgetSvg()
      + '<span class="clawd-fx" aria-hidden="true">'
      + '<span class="clawd-heart">&#9829;</span>'
      + '<span class="clawd-heart">&#10022;</span>'
      + '<span class="clawd-heart">&#9829;</span>'
      + '</span>'
      + '</button>'
      + '<div class="clawd-bubble" role="status" aria-live="polite"></div>';
    document.body.appendChild(wrap);

    var btn = wrap.querySelector('.clawd-btn');
    var bubble = wrap.querySelector('.clawd-bubble');
    var idx = 0;
    var hideTimer = 0;
    var celebrateTimer = 0;
    var leaveTimer = 0;
    var holdUntil = 0;

    function say(text, ms){
      bubble.textContent = text;
      bubble.classList.add('show');
      clearTimeout(hideTimer);
      if(ms) hideTimer = setTimeout(function(){ bubble.classList.remove('show'); }, ms);
    }
    function hide(){
      clearTimeout(hideTimer);
      bubble.classList.remove('show');
    }
    function celebrate(){
      wrap.classList.remove('is-celebrating');
      void wrap.offsetWidth;
      wrap.classList.add('is-celebrating');
      clearTimeout(celebrateTimer);
      celebrateTimer = setTimeout(function(){ wrap.classList.remove('is-celebrating'); }, 950);
    }
    function nextMessage(){
      idx = (idx + 1) % msgs.length;
      return msgs[idx];
    }

    btn.addEventListener('click', function(){
      holdUntil = Date.now() + 4800;
      say(nextMessage(), 5200);
      celebrate();
    });
    btn.addEventListener('pointerenter', function(){
      clearTimeout(leaveTimer);
      if(!bubble.classList.contains('show')) say(msgs[idx], 0);
    });
    btn.addEventListener('pointerleave', function(){
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(function(){
        if(Date.now() >= holdUntil && !wrap.matches(':focus-within')) hide();
      }, 1100);
    });
    btn.addEventListener('focus', function(){
      if(!bubble.classList.contains('show')) say(msgs[idx], 0);
    });
    btn.addEventListener('blur', function(){
      if(Date.now() >= holdUntil) hide();
    });
    wrap.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ holdUntil = 0; hide(); btn.blur(); }
    });

    // Eyes follow the pointer (skipped for touch + reduced motion).
    try {
      var reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      if(!reducedMotion || !reducedMotion.matches){
        var lookRaf = 0, lookX = 0, lookY = 0, lastEyeX = '0px', lastEyeY = '0px';
        var updateLook = function(){
          lookRaf = 0;
          if(reducedMotion && reducedMotion.matches) return;
          var rect = wrap.getBoundingClientRect();
          if(!rect.width) return;
          var cx = rect.left + rect.width / 2;
          var cy = rect.top + rect.height * 0.42;
          var dx = lookX - cx, dy = lookY - cy;
          var d = Math.sqrt(dx * dx + dy * dy) || 1;
          var m = Math.min(1, d / 260);
          var ex = ((dx / d) * 2.2 * m).toFixed(2) + 'px';
          var ey = ((dy / d) * 1.5 * m).toFixed(2) + 'px';
          /* Only touch the CSS variables when the rounded gaze actually moves. */
          if(ex === lastEyeX && ey === lastEyeY) return;
          if(ex !== lastEyeX){ wrap.style.setProperty('--clawd-eye-x', ex); lastEyeX = ex; }
          if(ey !== lastEyeY){ wrap.style.setProperty('--clawd-eye-y', ey); lastEyeY = ey; }
        };
        window.addEventListener('pointermove', function(e){
          if(e.pointerType && e.pointerType !== 'mouse') return;
          if(reducedMotion && reducedMotion.matches) return;
          lookX = e.clientX; lookY = e.clientY;
          if(!lookRaf) lookRaf = requestAnimationFrame(updateLook);
        }, { passive: true });
        var resetLook = function(){
          if(lastEyeX === '0px' && lastEyeY === '0px') return;
          lastEyeX = '0px'; lastEyeY = '0px';
          wrap.style.setProperty('--clawd-eye-x', '0px');
          wrap.style.setProperty('--clawd-eye-y', '0px');
        };
        document.documentElement.addEventListener('pointerleave', resetLook);
        window.addEventListener('blur', resetLook);
      }
    } catch(e){}

    // One gentle greeting per browser session.
    try {
      if(!sessionStorage.getItem('clawd-greeted')){
        sessionStorage.setItem('clawd-greeted', '1');
        setTimeout(function(){
          if(!bubble.classList.contains('show')) say(msgs[0], 5200);
        }, 1500);
      }
    } catch(e){}
  }

  /* Pause every animation while the tab is hidden. */
  function syncTabPause(){
    document.documentElement.classList.toggle('clawd-tab-hidden', !!document.hidden);
  }

  /* Re-attach decorative Clawds that were cloned in later (e.g. Chat pane B). */
  function refresh(root){
    qsa('.clawd-decor', root || document).forEach(function(el){
      if(!el.__clawdObserved){
        el.classList.remove('clawd-paused');
        observeDecor(el);
      }
    });
  }
  window.Clawd = { refresh: refresh };

  function init(){
    try { syncTabPause(); document.addEventListener('visibilitychange', syncTabPause); } catch(e){}
    try { ensureSprite(); addDecor(); refresh(); } catch(e){}
    addWidget();
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
