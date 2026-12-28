/* LLM Gateway service worker: caches immutable static assets only.
   HTML, API responses, admin pages, and live endpoints always go straight to the network. */
var CACHE_NAME = 'llm-gateway-static-v1';
var MAX_ENTRIES = 96;
var STATIC_PATHS = [
  /^\/assets\//,
  /^\/fonts\//,
  /^\/vendor\//,
  /^\/icons\//,
  /^\/(?:docs\.css|docs\.client\.js|bg3d\.js|fonts\.css)$/
];

function isCacheable(url) {
  if (url.origin !== self.location.origin) return false;
  if (!STATIC_PATHS.some(function(re){ return re.test(url.pathname); })) return false;
  // Versioned assets are immutable; icons keep fixed names and are content-stable.
  return url.searchParams.has('v') || url.pathname.indexOf('/icons/') === 0;
}

async function trimCache(cache) {
  var keys = await cache.keys();
  if (keys.length <= MAX_ENTRIES) return;
  var extra = keys.length - MAX_ENTRIES;
  for (var i = 0; i < extra; i++) await cache.delete(keys[i]);
}

self.addEventListener('install', function(){
  self.skipWaiting();
});

self.addEventListener('activate', function(event){
  event.waitUntil((async function(){
    var keys = await caches.keys();
    await Promise.all(keys.map(function(key){
      return key === CACHE_NAME ? Promise.resolve() : caches.delete(key);
    }));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function(event){
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (!isCacheable(url)) return;
  event.respondWith((async function(){
    var cache = await caches.open(CACHE_NAME);
    var hit = await cache.match(req);
    if (hit) return hit;
    var res = await fetch(req);
    if (res && res.ok && res.type === 'basic') {
      await cache.put(req, res.clone());
      trimCache(cache).catch(function(){});
    }
    return res;
  })());
});
