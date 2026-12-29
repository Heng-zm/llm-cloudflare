/* Clawd — floating mascot widget. Injects a cute animated Claude critter in
   the bottom-left corner, with page-aware speech bubbles and a heart burst. */
(function(){
  'use strict';
  if(document.querySelector('.clawd-widget')) return;

  var path = location.pathname || '/';
  var page = 'home';
  if(/^\/docs(\/|$)/.test(path)) page = 'docs';
  else if(/^\/chat(\/|$)/.test(path)) page = 'chat';
  else if(/^\/checkkey(\/|$)/.test(path)) page = 'checkkey';
  else if(/^\/admin(\/|$)/.test(path)) page = 'admin';
  else if(path !== '/'){
    var shell = document.querySelector('main.shell');
    page = shell ? 'error' : 'home';
  }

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

  var svg = ''
    + '<svg class="clawd-svg" viewBox="0 0 140 146" aria-hidden="true" focusable="false">'
    + '<defs>'
    + '<linearGradient id="clawdGrad" x1="0" y1="0" x2="0" y2="1">'
    + '<stop offset="0" stop-color="#f29b78"/>'
    + '<stop offset=".55" stop-color="#e07f5c"/>'
    + '<stop offset="1" stop-color="#d97757"/>'
    + '</linearGradient>'
    + '</defs>'
    + '<ellipse class="clawd-shadow" cx="70" cy="134" rx="34" ry="6"/>'
    + '<g class="clawd-figure">'
    + '<rect x="30" y="99" width="16" height="24" rx="8" fill="#b8593c"/>'
    + '<rect x="54" y="102" width="16" height="21" rx="8" fill="#b8593c"/>'
    + '<rect x="74" y="102" width="16" height="21" rx="8" fill="#b8593c"/>'
    + '<rect x="94" y="99" width="16" height="24" rx="8" fill="#b8593c"/>'
    + '<g class="clawd-arm clawd-arm--l"><rect x="8" y="56" width="20" height="34" rx="10" fill="#c96647" stroke="#a94d32" stroke-width="2.5"/></g>'
    + '<g class="clawd-arm clawd-arm--r"><rect x="112" y="56" width="20" height="34" rx="10" fill="#c96647" stroke="#a94d32" stroke-width="2.5"/></g>'
    + '<path d="M28 44 H46 V34 H94 V44 H112 Q122 44 122 54 V92 Q122 108 106 108 H34 Q18 108 18 92 V54 Q18 44 28 44 Z" fill="url(#clawdGrad)" stroke="#a94d32" stroke-width="3" stroke-linejoin="round"/>'
    + '<path d="M34 54 Q36 49 43 49 H97 Q104 49 106 54" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="4" stroke-linecap="round"/>'
    + '<g class="clawd-eyes">'
    + '<rect x="46" y="65" width="14" height="21" rx="7" fill="#2b1711"/>'
    + '<rect x="80" y="65" width="14" height="21" rx="7" fill="#2b1711"/>'
    + '<circle cx="51" cy="71" r="3" fill="#fff" opacity=".92"/>'
    + '<circle cx="85" cy="71" r="3" fill="#fff" opacity=".92"/>'
    + '</g>'
    + '<ellipse cx="38" cy="91" rx="8" ry="4.5" fill="#ff9f87" opacity=".55"/>'
    + '<ellipse cx="102" cy="91" rx="8" ry="4.5" fill="#ff9f87" opacity=".55"/>'
    + '<path d="M62 89 q8 8 16 0" fill="none" stroke="#3b2018" stroke-width="3.2" stroke-linecap="round"/>'
    + '</g>'
    + '<path class="clawd-spark" d="M120 18 l3.2 7.6 7.8 1.2 -5.6 5.4 1.3 7.8 -6.7-3.8 -6.7 3.8 1.3-7.8 -5.6-5.4 7.8-1.2z" fill="#ffd9a8"/>'
    + '<path class="clawd-spark clawd-spark--2" d="M20 24 l2 4.8 5 .8 -3.6 3.4 .8 5 -4.2-2.4 -4.2 2.4 .8-5 -3.6-3.4 5-.8z" fill="#ffc48f"/>'
    + '</svg>';

  var wrap = document.createElement('div');
  wrap.className = 'clawd-widget';
  wrap.setAttribute('data-page', page);
  wrap.innerHTML = ''
    + '<span class="clawd-aura" aria-hidden="true"></span>'
    + '<button class="clawd-btn" type="button" aria-label="Clawd the mascot — click to say hi">'
    + svg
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

  // One gentle greeting per browser session.
  try {
    if(!sessionStorage.getItem('clawd-greeted')){
      sessionStorage.setItem('clawd-greeted', '1');
      setTimeout(function(){
        if(!bubble.classList.contains('show')) say(msgs[0], 5200);
      }, 1500);
    }
  } catch(e){}
})();
