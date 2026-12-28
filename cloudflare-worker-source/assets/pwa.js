/* PWA registration: install the static-asset-only service worker after load. */
(function(){
  'use strict';
  if(!('serviceWorker' in navigator)) return;
  function register(){
    navigator.serviceWorker.register('/sw.js').catch(function(){});
  }
  if(document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
})();
