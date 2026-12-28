/* Landing page 3D backdrop: orbital rocket in open space.
   Realistic PBR spacecraft with procedural paint/carbon/engine textures,
   starfield shader and sun glare.
   Falls back to the SVG rocket if WebGL or module loading is unavailable. */
(function(){
  'use strict';
  var mount = document.getElementById('bg-rocket3d');
  if (!mount) return;
  var conn = navigator.connection || navigator.webkitConnection || navigator.mozConnection;
  if (conn && (conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g')) return;
  var assetQuery = '';
  try { if (document.currentScript && document.currentScript.src) assetQuery = new URL(document.currentScript.src).search; } catch (e) {}
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var booted = false;

  function boot(){
    if (booted) return; booted = true;
    import('/vendor/three.module.min.js' + assetQuery).then(init).catch(function(){ /* keep the SVG fallback */ });
  }

  function init(T){
    var W = Math.max(320, window.innerWidth);
    var H = Math.max(320, window.innerHeight);
    /* backdrop layer: cap resolution on HiDPI screens and skip MSAA there
       (the higher pixel density already antialiases the soft background) */
    var DPR0 = Math.min(window.devicePixelRatio || 1, 1.25);
    var renderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: DPR0 <= 1.01, alpha: true, powerPreference: 'low-power', stencil: false });
    } catch (e) { return; }
    renderer.setPixelRatio(DPR0);
    renderer.setSize(W, H);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.outputColorSpace = T.SRGBColorSpace;
    var rcs = renderer.domElement.style;
    rcs.width = '100%'; rcs.height = '100%'; rcs.display = 'block';
    mount.appendChild(renderer.domElement);
    var raf = 0, last = performance.now(), lastDraw = 0, live = false, glLost = false, inView = true, drawGap = 15;
    var ft = 0, fn = 0, wt = 0, prevDrawNow = 0, animT = 0, dprNow = DPR0, warmup = 1, resizeRaf = 0;
    var winStart = performance.now();
    /* Resolution ladder: a full 60fps backdrop is the target, but each slow sample
       window steps the render scale down so weaker GPUs stay smooth instead of stuttering. */
    var DPR_STEPS = DPR0 > 1.01 ? [DPR0, 1, 0.8, 0.65] : [DPR0, 0.8, 0.65];
    var dprStep = 0;

    var maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(45, W / H, 0.1, 400);
    cam.position.set(0, 0, 10);
    var BB = { hh: 4.14, hw: 5.98 };
    var sunDir = new T.Vector3(0.76, 0.40, 0.50).normalize();

    renderer.domElement.addEventListener('webglcontextlost', function(ev){
      ev.preventDefault();
      glLost = true; stopLoop();
    }, false);
    renderer.domElement.addEventListener('webglcontextrestored', function(){
      glLost = false; startLoop();
    }, false);

    /* ================= small maths / canvas helpers ================= */
    function mulberry32(a){
      return function(){
        a |= 0; a = a + 0x6D2B79F5 | 0;
        var t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    function hash2(ix, iy, seed){
      var h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      h = h ^ (h >>> 16);
      return (h >>> 0) / 4294967295;
    }
    function vnoise(x, y, seed){
      var xi = Math.floor(x), yi = Math.floor(y);
      var xf = x - xi, yf = y - yi;
      var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      var a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    function fbm(x, y, seed, oct){
      var s = 0, a = 0.5, n = 0;
      for (var i = 0; i < oct; i++) {
        s += a * vnoise(x, y, seed + i * 131); n += a;
        x *= 2.03; y *= 2.03; a *= 0.5;
      }
      return s / n;
    }
    function wrapFbm(u, v, fx, fy, seed, oct){
      var a = fbm(u * fx, v * fy, seed, oct);
      var b = fbm((u - 1) * fx, v * fy, seed, oct);
      return a * (1 - u) + b * u;
    }
    function mkCanvas(w, h){
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      return c;
    }
    function noiseCanvas(w, h, seed, o){
      o = o || {};
      var c = mkCanvas(w, h), g = c.getContext('2d');
      var img = g.createImageData(w, h), d = img.data;
      var fx = o.fx || 6, fy = o.fy || 3, oct = o.oct || 4;
      var lo = o.lo == null ? 0 : o.lo, hi = o.hi == null ? 255 : o.hi;
      var wrapX = o.wrapX !== false;
      for (var y = 0; y < h; y++) {
        var v = y / Math.max(1, h - 1);
        for (var x = 0; x < w; x++) {
          var u = x / w;
          var n = wrapX ? wrapFbm(u, v, fx, fy, seed, oct) : fbm(u * fx, v * fy, seed, oct);
          var val = lo + (hi - lo) * n;
          var i = (y * w + x) * 4;
          d[i] = d[i + 1] = d[i + 2] = val; d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      return c;
    }
    function normalCanvas(heightCanvas, strength, wrapX){
      /* half-resolution normal map: samples the height canvas at 2px steps,
         4x fewer per-pixel ops and a smaller texture upload for a subtle bump map */
      var sw = heightCanvas.width, sh = heightCanvas.height;
      var w = sw >> 1, h = sh >> 1;
      var src = heightCanvas.getContext('2d').getImageData(0, 0, sw, sh).data;
      var out = mkCanvas(w, h), octx = out.getContext('2d');
      var img = octx.createImageData(w, h), d = img.data;
      strength *= 0.5;
      function HH(x, y){
        if (wrapX) x = (x + w) % w; else x = Math.max(0, Math.min(w - 1, x));
        y = Math.max(0, Math.min(h - 1, y));
        return src[(((y << 1) * sw) + (x << 1)) * 4] / 255;
      }
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          var nx = (HH(x - 1, y) - HH(x + 1, y)) * strength;
          var ny = (HH(x, y + 1) - HH(x, y - 1)) * strength;
          var nz = 1;
          var il = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
          nx *= il; ny *= il; nz *= il;
          var i = (y * w + x) * 4;
          d[i] = (nx * 0.5 + 0.5) * 255;
          d[i + 1] = (ny * 0.5 + 0.5) * 255;
          d[i + 2] = (nz * 0.5 + 0.5) * 255;
          d[i + 3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);
      return out;
    }
    function texFrom(canvas, srgb, repeat){
      var t = new T.CanvasTexture(canvas);
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = maxAniso;
      t.wrapS = T.RepeatWrapping;
      t.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping;
      t.needsUpdate = true;
      return t;
    }
    function tileTex(tex, rx, ry){
      var c = tex.clone();
      c.wrapS = T.RepeatWrapping; c.wrapT = T.RepeatWrapping;
      c.repeat.set(rx, ry);
      c.needsUpdate = true;
      return c;
    }
    function label(g, text, x, y, font, color, spacing, align){
      g.save();
      g.font = font; g.fillStyle = color; g.textAlign = align || 'left'; g.textBaseline = 'alphabetic';
      if (spacing && 'letterSpacing' in g) g.letterSpacing = spacing;
      g.fillText(text, x, y);
      g.restore();
    }

    /* ================= procedural paint / carbon / engine textures ================= */
    function seamRivetAlbedo(g, w, y, every, alpha){
      for (var x = 6; x < w; x += every) {
        g.fillStyle = 'rgba(54,60,76,' + alpha + ')';
        g.beginPath(); g.arc(x, y + 2.6, 0.9, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.beginPath(); g.arc(x - 0.4, y + 2.1, 0.6, 0, Math.PI * 2); g.fill();
      }
    }
    function buildPaintMaps(kind){
      var fairing = kind === 'fairing';
      var w = 512, h = fairing ? 512 : 1024;
      var seed = fairing ? 311 : 197;

      /* ---- albedo ---- */
      var ac = mkCanvas(w, h), g = ac.getContext('2d');
      g.fillStyle = '#e2e4e6'; g.fillRect(0, 0, w, h);
      var mott = noiseCanvas(96, 96, seed, { fx: 4, fy: 3, oct: 3, lo: 214, hi: 255, wrapX: false });
      g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.85;
      g.drawImage(mott, 0, 0, w, h);
      g.globalAlpha = 1;
      var patch = noiseCanvas(64, 64, seed + 53, { fx: 2.5, fy: 2, oct: 2, lo: 150, hi: 255, wrapX: false });
      g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.42;
      g.drawImage(patch, 0, 0, w, h);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

      var hc = mkCanvas(w, h), hg = hc.getContext('2d');
      hg.fillStyle = '#808080'; hg.fillRect(0, 0, w, h);
      var hn = noiseCanvas(64, 64, seed + 9, { fx: 8, fy: 6, oct: 2, lo: 120, hi: 138, wrapX: false });
      hg.globalAlpha = 0.55; hg.drawImage(hn, 0, 0, w, h); hg.globalAlpha = 1;

      var rc = mkCanvas(w, h), rg = rc.getContext('2d');
      rg.fillStyle = '#7c7c7c'; rg.fillRect(0, 0, w, h);
      var rn = noiseCanvas(64, 64, seed + 17, { fx: 5, fy: 4, oct: 3, lo: 100, hi: 168, wrapX: false });
      rg.globalCompositeOperation = 'soft-light'; rg.globalAlpha = 0.6;
      rg.drawImage(rn, 0, 0, w, h);
      rg.globalCompositeOperation = 'source-over'; rg.globalAlpha = 1;

      function hSeam(y, alpha, dark, light){
        y = Math.round(y);
        g.fillStyle = 'rgba(28,32,44,' + alpha + ')'; g.fillRect(0, y, w, 1);
        g.fillStyle = 'rgba(255,255,255,' + (alpha * 1.05) + ')'; g.fillRect(0, y + 1, w, 1);
        g.fillStyle = 'rgba(30,34,46,' + (alpha * 0.45) + ')'; g.fillRect(0, y + 4, w, 2);
        hg.fillStyle = dark || '#5c5c5c'; hg.fillRect(0, y, w, 2);
        hg.fillStyle = light || '#9c9c9c'; hg.fillRect(0, y + 2, w, 1);
        rg.fillStyle = 'rgba(196,196,196,' + Math.min(0.85, alpha * 2.2) + ')'; rg.fillRect(0, y, w, 2);
      }
      function vSeam(x, y0, y1, alpha){
        x = Math.round(x);
        g.fillStyle = 'rgba(34,38,52,' + alpha + ')'; g.fillRect(x, y0, 1, y1 - y0);
        g.fillStyle = 'rgba(255,255,255,' + (alpha * 0.85) + ')'; g.fillRect(x + 1, y0, 1, y1 - y0);
        hg.fillStyle = '#646464'; hg.fillRect(x, y0, 2, y1 - y0);
        hg.fillStyle = '#989898'; hg.fillRect(x + 2, y0, 1, y1 - y0);
      }

      if (!fairing) {
        /* weathered first-stage tank: canvas top = top of tank (interstage), bottom = engines */
        var sootG = g.createLinearGradient(0, h * 0.70, 0, h);
        sootG.addColorStop(0, 'rgba(36,32,29,0)');
        sootG.addColorStop(0.62, 'rgba(34,30,27,0.26)');
        sootG.addColorStop(1, 'rgba(24,21,19,0.62)');
        g.fillStyle = sootG; g.fillRect(0, h * 0.70, w, h * 0.30);
        var rndS = mulberry32(seed + 5);
        for (var st = 0; st < 58; st++) {
          var sx = rndS() * w, sh = 26 + rndS() * 190, sw = 1.5 + rndS() * 6;
          var sg = g.createLinearGradient(0, h, 0, h - sh);
          var sa = 0.05 + rndS() * 0.13;
          sg.addColorStop(0, 'rgba(20,18,17,' + sa + ')');
          sg.addColorStop(0.55, 'rgba(32,29,26,' + (sa * 0.6) + ')');
          sg.addColorStop(1, 'rgba(32,29,26,0)');
          g.fillStyle = sg; g.fillRect(sx, h - sh, sw, sh);
        }
        var rs = rg.createLinearGradient(0, h * 0.72, 0, h);
        rs.addColorStop(0, 'rgba(205,205,205,0)');
        rs.addColorStop(1, 'rgba(205,205,205,0.75)');
        rg.fillStyle = rs; rg.fillRect(0, h * 0.72, w, h * 0.28);

        /* panel seams + rivets */
        var seams = [0.066, 0.245, 0.43, 0.615, 0.70, 0.795, 0.925];
        for (var si = 0; si < seams.length; si++) {
          hSeam(h * seams[si], 0.24);
          seamRivetAlbedo(g, w, h * seams[si], 11, 0.36);
        }
        var vseams = [0.055, 0.318, 0.575, 0.832];
        for (var vi = 0; vi < vseams.length; vi++) vSeam(w * vseams[vi], h * 0.066, h * 0.925, 0.17);

        /* brand accent band near top */
        var bandY = Math.round(h * 0.128), bandH = Math.round(h * 0.034);
        var bandG = g.createLinearGradient(0, bandY, 0, bandY + bandH);
        bandG.addColorStop(0, '#8475ff'); bandG.addColorStop(0.5, '#7465f2'); bandG.addColorStop(1, '#6759e6');
        g.fillStyle = bandG; g.fillRect(0, bandY, w, bandH);
        var rndB = mulberry32(seed + 21);
        for (var bi = 0; bi < 90; bi++) {
          g.fillStyle = 'rgba(232,232,255,' + (0.03 + rndB() * 0.05) + ')';
          g.fillRect(rndB() * w, bandY + rndB() * bandH, 1 + rndB() * 5, 1);
        }
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, bandY, w, 1);
        g.fillStyle = 'rgba(20,22,40,0.3)'; g.fillRect(0, bandY + bandH - 1, w, 1);
        hg.fillStyle = '#8a8a8a'; hg.fillRect(0, bandY, w, bandH);
        rg.fillStyle = '#5f5f5f'; rg.fillRect(0, bandY, w, bandH);

        /* paint wear / scuffs */
        var rndW = mulberry32(seed + 41);
        for (var wi = 0; wi < 70; wi++) {
          var wx = rndW() * w, wy = rndW() * h, wl = 4 + rndW() * 26, wa = rndW() * Math.PI;
          g.strokeStyle = (rndW() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(80,84,98,0.10)');
          g.lineWidth = 0.6 + rndW() * 0.8;
          g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + Math.cos(wa) * wl, wy + Math.sin(wa) * wl); g.stroke();
        }

        /* vertical hull lettering + roundel */
        var tx = Math.round(w * 0.315), ty = Math.round(h * 0.845);
        g.save(); g.translate(tx, ty); g.rotate(-Math.PI / 2);
        label(g, 'LLM GATEWAY', 0, 0, '800 58px Inter, Arial, sans-serif', '#222735', '4px');
        g.restore();
        g.save(); g.translate(tx + 30, ty); g.rotate(-Math.PI / 2);
        label(g, 'ORBITAL LAUNCH SYSTEM', 4, 0, '600 13px Inter, Arial, sans-serif', 'rgba(38,43,60,0.78)', '3px');
        g.restore();
        /* roundel above lettering */
        var cx = tx - 36, cy = Math.round(h * 0.405), cr = Math.round(h * 0.043);
        g.strokeStyle = '#7768f2'; g.lineWidth = Math.max(5, w * 0.014); g.lineCap = 'round';
        g.beginPath(); g.arc(cx, cy, cr, -Math.PI * 0.34, Math.PI * 0.98); g.stroke();
        g.beginPath(); g.moveTo(cx + cr * 0.16, cy); g.lineTo(cx + cr * 0.96, cy); g.stroke();
        g.lineCap = 'butt';

        /* designation near top */
        label(g, 'LLM-01', Math.round(w * 0.50), Math.round(h * 0.205), '800 25px Inter, Arial, sans-serif', '#2a2f3e', '1.5px');
        label(g, 'TWO-STAGE LAUNCH VEHICLE', Math.round(w * 0.50), Math.round(h * 0.228), '600 9.5px Inter, Arial, sans-serif', 'rgba(46,51,68,0.72)', '1.8px');

        /* small stencil blocks / access panels */
        function panel(x, y, pw, ph){
          x = Math.round(x); y = Math.round(y);
          g.fillStyle = 'rgba(58,64,82,0.34)'; g.fillRect(x, y, pw, ph);
          g.strokeStyle = 'rgba(34,39,54,0.55)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
          g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x + 2, y + 2, pw - 4, 1);
          hg.fillStyle = '#6e6e6e'; hg.fillRect(x, y, pw, ph);
          rg.fillStyle = '#6a6a6a'; rg.fillRect(x, y, pw, ph);
        }
        panel(w * 0.47, h * 0.30, 22, 12);
        panel(w * 0.665, h * 0.49, 26, 15);
        panel(w * 0.815, h * 0.655, 18, 22);
        panel(w * 0.135, h * 0.575, 16, 30);
        /* warning stripe */
        label(g, 'NO STEP', Math.round(w * 0.665 + 2), Math.round(h * 0.49 + 11), '700 7px Inter, Arial, sans-serif', 'rgba(26,30,42,0.82)', '0.6px');
      } else {
        /* fairing: clamshell split lines, brand accents, large vertical LLM lettering */
        var mSeams = [0.16, 0.80];
        for (var mi = 0; mi < mSeams.length; mi++) {
          hSeam(h * mSeams[mi], 0.22);
        }
        vSeam(w * 0.25, 0, h, 0.30);
        vSeam(w * 0.75, 0, h, 0.30);
        /* rivets along vertical split */
        for (var ry = 10; ry < h; ry += 11) {
          g.fillStyle = 'rgba(54,60,76,0.32)';
          g.beginPath(); g.arc(w * 0.25 + 4, ry, 0.9, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(w * 0.75 - 4, ry, 0.9, 0, Math.PI * 2); g.fill();
        }
        /* accent stripes near base */
        var fbY = Math.round(h * 0.742), fbH = Math.round(h * 0.013);
        g.fillStyle = '#7f70f5'; g.fillRect(0, fbY, w, fbH);
        g.fillStyle = '#6fc8ff'; g.fillRect(0, fbY + fbH + 5, w, Math.max(2, Math.round(fbH * 0.32)));
        hg.fillStyle = '#888888'; hg.fillRect(0, fbY, w, fbH + 8);
        rg.fillStyle = '#676767'; rg.fillRect(0, fbY, w, fbH + 8);

        /* vertical LLM / GATEWAY lettering */
        var ftx = Math.round(w * 0.118), fty = Math.round(h * 0.635);
        g.save(); g.translate(ftx, fty); g.rotate(-Math.PI / 2);
        label(g, 'LLM', 0, 0, '800 64px Inter, Arial, sans-serif', '#222735', '4px');
        g.restore();
        g.save(); g.translate(ftx + 31, fty); g.rotate(-Math.PI / 2);
        label(g, 'GATEWAY', 2, 0, '700 27px Inter, Arial, sans-serif', '#2e3548', '4px');
        g.restore();
        /* roundel above lettering */
        var fcx = ftx - 23, fcy = Math.round(h * 0.30), fcr = Math.round(h * 0.058);
        g.strokeStyle = '#7768f2'; g.lineWidth = Math.max(5, w * 0.014); g.lineCap = 'round';
        g.beginPath(); g.arc(fcx, fcy, fcr, -Math.PI * 0.34, Math.PI * 0.98); g.stroke();
        g.beginPath(); g.moveTo(fcx + fcr * 0.16, fcy); g.lineTo(fcx + fcr * 0.96, fcy); g.stroke();
        g.lineCap = 'butt';

        label(g, 'LLM-01', Math.round(w * 0.62), Math.round(h * 0.705), '800 15px Inter, Arial, sans-serif', 'rgba(40,45,62,0.82)', '1px');
        label(g, 'PAYLOAD FAIRING', Math.round(w * 0.62), Math.round(h * 0.724), '600 7px Inter, Arial, sans-serif', 'rgba(46,51,68,0.65)', '1px');

        /* subtle scuffs */
        var rndF = mulberry32(seed + 41);
        for (var fi = 0; fi < 34; fi++) {
          var fx = rndF() * w, fy = rndF() * h, fl = 3 + rndF() * 16, fa = rndF() * Math.PI;
          g.strokeStyle = (rndF() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(80,84,98,0.08)');
          g.lineWidth = 0.6 + rndF() * 0.6;
          g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); g.stroke();
        }
      }

      return {
        map: texFrom(ac, true, false),
        normalMap: texFrom(normalCanvas(hc, 2.4, true), false, false),
        roughnessMap: texFrom(rc, false, false)
      };
    }

    function buildStageMaps(){
      /* short upper stage between interstage and fairing: clean paint, seam rings, purple band, LLM mark */
      var w = 512, h = 256, seed = 733;
      var ac = mkCanvas(w, h), g = ac.getContext('2d');
      g.fillStyle = '#e4e6e8'; g.fillRect(0, 0, w, h);
      var mott = noiseCanvas(96, 96, seed, { fx: 4, fy: 3, oct: 3, lo: 218, hi: 255, wrapX: false });
      g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.85; g.drawImage(mott, 0, 0, w, h);
      g.globalAlpha = 1;
      var patch = noiseCanvas(64, 64, seed + 53, { fx: 2.5, fy: 2, oct: 2, lo: 170, hi: 255, wrapX: false });
      g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.35; g.drawImage(patch, 0, 0, w, h);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

      var hc = mkCanvas(w, h), hg = hc.getContext('2d');
      hg.fillStyle = '#808080'; hg.fillRect(0, 0, w, h);
      var hn = noiseCanvas(64, 64, seed + 9, { fx: 8, fy: 6, oct: 2, lo: 122, hi: 136, wrapX: false });
      hg.globalAlpha = 0.5; hg.drawImage(hn, 0, 0, w, h); hg.globalAlpha = 1;
      var rc = mkCanvas(w, h), rg = rc.getContext('2d');
      rg.fillStyle = '#7a7a7a'; rg.fillRect(0, 0, w, h);
      var rn = noiseCanvas(64, 64, seed + 17, { fx: 5, fy: 4, oct: 3, lo: 104, hi: 166, wrapX: false });
      rg.globalCompositeOperation = 'soft-light'; rg.globalAlpha = 0.55; rg.drawImage(rn, 0, 0, w, h);
      rg.globalCompositeOperation = 'source-over'; rg.globalAlpha = 1;

      function hSeam(y, alpha){
        y = Math.round(y);
        g.fillStyle = 'rgba(30,34,46,' + alpha + ')'; g.fillRect(0, y, w, 1);
        g.fillStyle = 'rgba(255,255,255,' + (alpha * 1.1) + ')'; g.fillRect(0, y + 1, w, 1);
        g.fillStyle = 'rgba(34,38,50,' + (alpha * 0.4) + ')'; g.fillRect(0, y + 5, w, 2);
        hg.fillStyle = '#5e5e5e'; hg.fillRect(0, y, w, 2);
        hg.fillStyle = '#a0a0a0'; hg.fillRect(0, y + 2, w, 1);
        rg.fillStyle = 'rgba(198,198,198,' + Math.min(0.85, alpha * 2) + ')'; rg.fillRect(0, y, w, 2);
      }
      hSeam(h * 0.16, 0.24);
      hSeam(h * 0.62, 0.20);

      var bandY = Math.round(h * 0.72), bandH = Math.round(h * 0.085);
      var bandG = g.createLinearGradient(0, bandY, 0, bandY + bandH);
      bandG.addColorStop(0, '#8475ff'); bandG.addColorStop(0.5, '#7465f2'); bandG.addColorStop(1, '#6759e6');
      g.fillStyle = bandG; g.fillRect(0, bandY, w, bandH);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, bandY, w, 1);
      g.fillStyle = 'rgba(20,22,40,0.3)'; g.fillRect(0, bandY + bandH - 1, w, 1);
      hg.fillStyle = '#8a8a8a'; hg.fillRect(0, bandY, w, bandH);
      rg.fillStyle = '#5f5f5f'; rg.fillRect(0, bandY, w, bandH);

      var tx = Math.round(w * 0.285), ty = Math.round(h * 0.60);
      g.save(); g.translate(tx, ty); g.rotate(-Math.PI / 2);
      label(g, 'LLM', 0, 0, '800 40px Inter, Arial, sans-serif', '#262b3a', '3px');
      g.restore();
      g.save(); g.translate(tx + 25, ty); g.rotate(-Math.PI / 2);
      label(g, 'UPPER STAGE', 1, 0, '600 11px Inter, Arial, sans-serif', 'rgba(44,49,66,0.72)', '2px');
      g.restore();

      /* subtle scuffs */
      var rnd = mulberry32(seed + 41);
      for (var i = 0; i < 22; i++) {
        var sx = rnd() * w, sy = rnd() * h, sl = 3 + rnd() * 12, sa = rnd() * Math.PI;
        g.strokeStyle = (rnd() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(80,84,98,0.08)');
        g.lineWidth = 0.6 + rnd() * 0.6;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(sa) * sl, sy + Math.sin(sa) * sl); g.stroke();
      }
      return {
        map: texFrom(ac, true, false),
        normalMap: texFrom(normalCanvas(hc, 2.0, true), false, false),
        roughnessMap: texFrom(rc, false, false)
      };
    }

    function buildCarbonMaps(){
      var s = 256;
      var ac = mkCanvas(s, s), g = ac.getContext('2d');
      g.fillStyle = '#101217'; g.fillRect(0, 0, s, s);
      var hc = mkCanvas(s, s), hg = hc.getContext('2d');
      hg.fillStyle = '#7c7c7c'; hg.fillRect(0, 0, s, s);
      var cell = 16, n = s / cell;
      for (var cy = 0; cy < n; cy++) {
        for (var cx = 0; cx < n; cx++) {
          var horiz = ((cx + cy) % 4) < 2;
          var x = cx * cell, y = cy * cell;
          var gr;
          if (horiz) {
            gr = g.createLinearGradient(x, y, x, y + cell);
            gr.addColorStop(0, '#1f232c'); gr.addColorStop(0.5, '#0d0f14'); gr.addColorStop(1, '#232733');
          } else {
            gr = g.createLinearGradient(x, y, x + cell, y);
            gr.addColorStop(0, '#1b1f27'); gr.addColorStop(0.5, '#0b0d12'); gr.addColorStop(1, '#20242e');
          }
          g.fillStyle = gr; g.fillRect(x, y, cell, cell);
          /* fine filament lines along the fibre direction */
          g.fillStyle = 'rgba(255,255,255,0.035)';
          if (horiz) { for (var k = 2; k < cell; k += 4) g.fillRect(x, y + k, cell, 1); }
          else { for (var k2 = 2; k2 < cell; k2 += 4) g.fillRect(x + k2, y, 1, cell); }
          g.fillStyle = 'rgba(0,0,0,0.55)';
          g.fillRect(x, y, cell, 1); g.fillRect(x, y, 1, cell);
          hg.fillStyle = horiz ? '#8e8e8e' : '#767676';
          hg.fillRect(x, y, cell, cell);
          hg.fillStyle = '#5c5c5c'; hg.fillRect(x, y, cell, 1); hg.fillRect(x, y, 1, cell);
        }
      }
      /* resin sheen variation */
      var rn = noiseCanvas(48, 48, 77, { fx: 3, fy: 3, oct: 2, lo: 96, hi: 170, wrapX: false });
      g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.35; g.drawImage(rn, 0, 0, s, s);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      return {
        map: texFrom(ac, true, true),
        normalMap: texFrom(normalCanvas(hc, 1.6, true), false, true),
        roughnessMap: texFrom(noiseCanvas(64, 64, 53, { fx: 4, fy: 4, oct: 3, lo: 86, hi: 150 }), false, true)
      };
    }

    function buildEngineMap(){
      var c = mkCanvas(64, 256), g = c.getContext('2d');
      var gr = g.createLinearGradient(0, 256, 0, 0);
      gr.addColorStop(0.0, '#2a2521');
      gr.addColorStop(0.2, '#4b4036');
      gr.addColorStop(0.45, '#8d7457');
      gr.addColorStop(0.66, '#a68a67');
      gr.addColorStop(0.8, '#7c6c72');
      gr.addColorStop(0.92, '#55588a');
      gr.addColorStop(1.0, '#383b62');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
      var rnd = mulberry32(909);
      for (var i = 0; i < 120; i++) {
        g.fillStyle = (rnd() > 0.5 ? 'rgba(255,240,220,0.07)' : 'rgba(10,8,8,0.10)');
        g.fillRect(rnd() * 64, rnd() * 256, 1 + rnd() * 3, 2 + rnd() * 22);
      }
      return texFrom(c, true, false);
    }

    function buildPanelMap(){
      var c = mkCanvas(256, 128), g = c.getContext('2d');
      g.fillStyle = '#060b1c'; g.fillRect(0, 0, 256, 128);
      var cols = 10, rows = 4, cw = 256 / cols, ch = 128 / rows;
      var rnd = mulberry32(404);
      for (var r = 0; r < rows; r++) {
        for (var q = 0; q < cols; q++) {
          var x = q * cw + 1.2, y = r * ch + 1.2, w2 = cw - 2.4, h2 = ch - 2.4;
          var gr = g.createLinearGradient(x, y, x + w2, y + h2);
          var t = 0.75 + rnd() * 0.5;
          gr.addColorStop(0, 'rgb(' + Math.round(22 * t) + ',' + Math.round(52 * t) + ',' + Math.round(118 * t) + ')');
          gr.addColorStop(1, 'rgb(' + Math.round(9 * t) + ',' + Math.round(24 * t) + ',' + Math.round(64 * t) + ')');
          g.fillStyle = gr; g.fillRect(x, y, w2, h2);
          g.strokeStyle = 'rgba(154,170,200,0.55)'; g.lineWidth = 0.6;
          g.strokeRect(x + 0.5, y + 0.5, w2 - 1, h2 - 1);
          g.fillStyle = 'rgba(170,186,214,0.35)';
          g.fillRect(x, y + h2 * 0.5, w2, 0.5);
        }
      }
      return texFrom(c, true, false);
    }

    function buildFoilNormal(){
      var hc = noiseCanvas(64, 64, 612, { fx: 4, fy: 4, oct: 3, lo: 90, hi: 170, wrapX: false });
      return texFrom(normalCanvas(hc, 2.6, false), false, false);
    }

    /* ================= environment (PMREM) & lights ================= */
    (function buildEnvironment(){
      var ew = 256, eh = 128;
      var c = mkCanvas(ew, eh), g = c.getContext('2d');
      var lg = g.createLinearGradient(0, 0, 0, eh);
      lg.addColorStop(0, '#04060d');
      lg.addColorStop(0.38, '#0a1020');
      lg.addColorStop(0.5, '#1b2350');
      lg.addColorStop(0.56, '#243069');
      lg.addColorStop(0.68, '#131d3e');
      lg.addColorStop(1, '#03050a');
      g.fillStyle = lg; g.fillRect(0, 0, ew, eh);
      /* equirect-direction helper */
      function dirToPx(x, y, z){
        var d = new T.Vector3(x, y, z).normalize();
        var u = Math.atan2(d.z, d.x) / (Math.PI * 2) + 0.5;
        var v = Math.asin(Math.max(-1, Math.min(1, d.y))) / Math.PI + 0.5;
        return [u * ew, (1 - v) * eh];
      }
      function blob(sp, r, stops){
        var sx = sp[0], sy = Math.max(4, Math.min(eh - 4, sp[1]));
        for (var k = -1; k <= 1; k++) {
          var gr = g.createRadialGradient(sx + k * ew, sy, 0, sx + k * ew, sy, r);
          for (var i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
          g.fillStyle = gr;
          g.fillRect(sx + k * ew - r, 0, r * 2, eh);
        }
      }
      /* the sun: hot core + warm halo */
      var sunPx = dirToPx(sunDir.x, sunDir.y, sunDir.z);
      g.globalCompositeOperation = 'lighter';
      blob(sunPx, 46, [[0, 'rgba(255,250,238,0.95)'], [0.06, 'rgba(255,240,214,0.85)'], [0.18, 'rgba(255,214,170,0.38)'], [0.5, 'rgba(160,140,255,0.10)'], [1, 'rgba(0,0,0,0)']]);
      blob(sunPx, 14, [[0, 'rgba(255,255,250,1)'], [0.35, 'rgba(255,246,224,0.9)'], [1, 'rgba(255,230,190,0)']]);
      g.globalCompositeOperation = 'source-over';
      var envTex = new T.CanvasTexture(c);
      envTex.mapping = T.EquirectangularReflectionMapping;
      envTex.colorSpace = T.SRGBColorSpace;
      var pmrem = new T.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      var rt = pmrem.fromEquirectangular(envTex);
      scene.environment = rt.texture;
      envTex.dispose();
      pmrem.dispose();
    })();

    scene.add(new T.HemisphereLight(0x9db3ff, 0x090c16, 0.42));
    var sunLight = new T.DirectionalLight(0xfff0dc, 3.6);
    sunLight.position.copy(sunDir).multiplyScalar(12);
    scene.add(sunLight);
    /* cool fill from below keeps the shaded side of the rocket readable against space */
    var fillLight = new T.DirectionalLight(0x6f9cff, 0.62);
    fillLight.position.set(4, -6, -5);
    scene.add(fillLight);
    var rimLight = new T.DirectionalLight(0xb8a8ff, 0.5);
    rimLight.position.set(-8, 3, -4);
    scene.add(rimLight);

    /* ================= materials & model ================= */
    var tankPaint = buildPaintMaps('tank');
    var fairingPaint = buildPaintMaps('fairing');
    var stagePaint = buildStageMaps();
    var carbonMaps = buildCarbonMaps();
    var engineMap = buildEngineMap();
    var foilNormal = buildFoilNormal();

    var M = {};
    /* MeshStandard (not Physical/clearcoat): same paint sheen from the rmap + envmap at a lower per-pixel cost */
    M.tank = new T.MeshStandardMaterial({
      map: tankPaint.map, normalMap: tankPaint.normalMap, normalScale: new T.Vector2(0.85, 0.85),
      roughnessMap: tankPaint.roughnessMap, roughness: 0.84, metalness: 0.08, envMapIntensity: 1.18
    });
    M.fairing = new T.MeshStandardMaterial({
      map: fairingPaint.map, normalMap: fairingPaint.normalMap, normalScale: new T.Vector2(0.75, 0.75),
      roughnessMap: fairingPaint.roughnessMap, roughness: 0.84, metalness: 0.08, envMapIntensity: 1.22
    });
    M.upper = new T.MeshStandardMaterial({
      map: stagePaint.map, normalMap: stagePaint.normalMap, normalScale: new T.Vector2(0.7, 0.7),
      roughnessMap: stagePaint.roughnessMap, roughness: 0.82, metalness: 0.08, envMapIntensity: 1.22
    });
    M.collar = M.fairing;
    var spin0 = 0.42;
    /* rotate the painted cylinders so the branding faces the camera in the opening view */
    var artFacing = -(spin0 + 0.28);
    function faceArt(mesh, uCenter){ mesh.rotation.y = artFacing - Math.PI * 2 * uCenter; }
    M.trim = new T.MeshStandardMaterial({ color: 0xd4d6da, metalness: 0.35, roughness: 0.42, envMapIntensity: 0.9 });
    M.carbonInter = new T.MeshStandardMaterial({
      map: tileTex(carbonMaps.map, 18, 9), normalMap: tileTex(carbonMaps.normalMap, 18, 9), normalScale: new T.Vector2(0.9, 0.9),
      roughnessMap: tileTex(carbonMaps.roughnessMap, 18, 9), roughness: 0.82, metalness: 0.36, envMapIntensity: 1.32
    });
    M.carbonSkirt = new T.MeshStandardMaterial({
      map: tileTex(carbonMaps.map, 16, 7), normalMap: tileTex(carbonMaps.normalMap, 16, 7), normalScale: new T.Vector2(0.9, 0.9),
      roughnessMap: tileTex(carbonMaps.roughnessMap, 16, 7), roughness: 0.86, metalness: 0.36, envMapIntensity: 1.26
    });
    M.carbonLeg = new T.MeshStandardMaterial({
      map: tileTex(carbonMaps.map, 3, 16), normalMap: tileTex(carbonMaps.normalMap, 3, 16), normalScale: new T.Vector2(0.9, 0.9),
      roughnessMap: tileTex(carbonMaps.roughnessMap, 3, 16), roughness: 0.88, metalness: 0.34, envMapIntensity: 1.26
    });
    M.metal = new T.MeshStandardMaterial({ color: 0xa9adb6, metalness: 1.0, roughness: 0.3, envMapIntensity: 1.25 });
    M.darkMetal = new T.MeshStandardMaterial({ color: 0x3b3f49, metalness: 0.9, roughness: 0.42, envMapIntensity: 1.0 });
    M.titan = new T.MeshStandardMaterial({ color: 0x565b66, metalness: 0.95, roughness: 0.38, envMapIntensity: 1.15 });
    M.bell = new T.MeshStandardMaterial({
      map: engineMap, color: 0xffffff, metalness: 1.0, roughness: 0.34, envMapIntensity: 1.35, side: T.DoubleSide,
      emissive: 0xff5a1c, emissiveMap: engineMap, emissiveIntensity: 0.16
    });
    M.ring = new T.MeshStandardMaterial({ color: 0x8a8f9c, metalness: 0.95, roughness: 0.3, envMapIntensity: 1.15 });

    var R = 0.5;
    var rocketRoot = new T.Group();
    var model = new T.Group();
    rocketRoot.add(model);
    scene.add(rocketRoot);

    /* repeated parts share one InstancedMesh per part type (xform: [x, y, z, rotY?]) */
    function addInstanced(geo, mat, xforms){
      var im = new T.InstancedMesh(geo, mat, xforms.length);
      var m4 = new T.Matrix4(), q = new T.Quaternion(), p3 = new T.Vector3(), s3 = new T.Vector3(1, 1, 1), e = new T.Euler();
      for (var i = 0; i < xforms.length; i++) {
        var xf = xforms[i];
        p3.set(xf[0], xf[1], xf[2]);
        if (xf[3]) q.setFromEuler(e.set(0, xf[3], 0)); else q.identity();
        m4.compose(p3, q, s3);
        im.setMatrixAt(i, m4);
      }
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
      model.add(im);
      return im;
    }

    /* --- first stage tank --- */
    var tank = new T.Mesh(new T.CylinderGeometry(R, R, 4.3, 80, 1, true), M.tank);
    tank.position.y = -1.10;
    faceArt(tank, 0.31);
    model.add(tank);

    /* --- carbon interstage --- */
    var interstage = new T.Mesh(new T.CylinderGeometry(R, R, 0.95, 80, 1, true), M.carbonInter);
    interstage.position.y = 1.525;
    model.add(interstage);

    /* --- separation / joint rings --- */
    function addRing(y, radius, tube, mat){
      var m = new T.Mesh(new T.TorusGeometry(radius, tube, 6, 96), mat);
      m.rotation.x = Math.PI / 2; m.position.y = y;
      model.add(m);
    }
    addRing(1.05, R + 0.002, 0.014, M.ring);
    addRing(2.0, R + 0.002, 0.016, M.ring);
    addRing(2.95, R + 0.004, 0.011, M.ring);
    addRing(-3.25, R + 0.002, 0.012, M.ring);

    /* --- upper stage --- */
    var upper = new T.Mesh(new T.CylinderGeometry(R, R, 0.95, 80, 1, true), M.upper);
    upper.position.y = 2.475;
    faceArt(upper, 0.285);
    model.add(upper);

    /* --- fairing collar + ogive fairing --- */
    var collar = new T.Mesh(new T.CylinderGeometry(0.512, 0.512, 0.2, 80, 1, true), M.collar);
    collar.position.y = 3.06;
    faceArt(collar, 0.135);
    model.add(collar);
    function ogivePoints(baseR, baseY, length, steps){
      var rho = (baseR * baseR + length * length) / (2 * baseR);
      var pts = [];
      for (var i = 0; i <= steps; i++) {
        var y = baseY + (i / steps) * length;
        var dy = y - baseY;
        var r = Math.sqrt(Math.max(0, rho * rho - dy * dy)) + baseR - rho;
        pts.push(new T.Vector2(Math.max(0.006, r), y));
      }
      return pts;
    }
    var fairingGeo = new T.LatheGeometry(ogivePoints(0.512, 3.16, 1.8, 44), 80);
    var fairing = new T.Mesh(fairingGeo, M.fairing);
    faceArt(fairing, 0.135);
    model.add(fairing);
    /* fairing tip sensor cap */
    var tipCap = new T.Mesh(new T.SphereGeometry(0.017, 12, 8), M.metal);
    tipCap.position.y = 4.45; tipCap.scale.y = 1.6;
    model.add(tipCap);

    /* --- engine skirt (boat-tail) --- */
    var skirtPts = [];
    for (var sk = 0; sk <= 10; sk++) {
      var st = sk / 10;
      skirtPts.push(new T.Vector2(0.442 + 0.058 * Math.pow(st, 0.72), -3.96 + st * 0.72));
    }
    var skirt = new T.Mesh(new T.LatheGeometry(skirtPts, 80), M.carbonSkirt);
    model.add(skirt);
    var heatShieldGeo = new T.CircleGeometry(0.445, 48);
    heatShieldGeo.rotateX(Math.PI / 2);
    addInstanced(heatShieldGeo, M.darkMetal, [[0, -3.94, 0]]);

    /* --- nine engine bells (octaweb) --- */
    var bellProfile = [
      [0.062, 0], [0.066, -0.05], [0.074, -0.12], [0.092, -0.22],
      [0.118, -0.34], [0.146, -0.47], [0.163, -0.56], [0.174, -0.62]
    ];
    var bellGeo = new T.LatheGeometry(bellProfile.map(function(p){ return new T.Vector2(p[0], p[1]); }), 30);
    var engineY = -3.77;
    var engineXf = [[0, engineY, 0]];
    for (var ei = 1; ei < 9; ei++) {
      var ea = (ei - 1) * Math.PI / 4 + 0.2;
      engineXf.push([Math.cos(ea) * 0.262, engineY, Math.sin(ea) * 0.262]);
    }
    addInstanced(bellGeo, M.bell, engineXf);
    /* combustion chamber stubs behind bells */
    var chamberGeo = new T.CylinderGeometry(0.06, 0.075, 0.12, 14, 1, true);
    var chamberMat = new T.MeshStandardMaterial({ color: 0x5f574d, metalness: 1, roughness: 0.45 });
    addInstanced(chamberGeo, chamberMat, engineXf.map(function(p){ return [p[0], p[1] + 0.06, p[2]]; }));

    /* ================= engine exhaust flames (additive plume + jets + embers) ================= */
    var exhaust = (function buildExhaust(){
      var plumeVert = [
        'uniform float uTime;',
        'uniform float uPhase;',
        'varying vec2 vUv;',
        'varying float vNdv;',
        'varying float vPhase;',
        'void main(){',
        '  vUv = uv;',
        '  vPhase = uPhase;',
        '  vec3 p = position;',
        '  float t = clamp(uv.y, 0.0, 1.0);',
        '  float ang = uv.x * 6.2831853;',
        '  float wob = 1.0 + (0.03 * sin(t * 17.0 - uTime * 12.0 + sin(ang * 3.0 + uTime * 1.4) * 1.6) + 0.016 * sin(t * 31.0 - uTime * 20.0 + ang * 2.0)) * smoothstep(0.02, 0.35, t);',
        '  p.xz *= wob;',
        '  p.x += sin(t * 12.0 - uTime * 8.0) * 0.02 * t;',
        '  p.z += cos(t * 10.0 - uTime * 7.0) * 0.016 * t;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  vec3 vn = normalize(normalMatrix * normal);',
        '  vNdv = abs(dot(vn, normalize(-mv.xyz)));',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n');
      var jetVert = [
        'attribute float aPhase;',
        'uniform float uTime;',
        'varying vec2 vUv;',
        'varying float vNdv;',
        'varying float vPhase;',
        'void main(){',
        '  vUv = uv;',
        '  vPhase = aPhase;',
        '  vec3 p = position;',
        '  float t = clamp(uv.y, 0.0, 1.0);',
        '  float ang = uv.x * 6.2831853;',
        '  float wob = 1.0 + (0.06 * sin(t * 15.0 - uTime * 15.0 + aPhase * 17.0) + 0.03 * sin(t * 29.0 - uTime * 23.0 + ang * 2.0 + aPhase * 9.0)) * smoothstep(0.0, 0.3, t);',
        '  p.xz *= wob;',
        '  vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);',
        '  vec3 vn = normalize(normalMatrix * mat3(instanceMatrix) * normal);',
        '  vNdv = abs(dot(vn, normalize(-mv.xyz)));',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n');
      var plumeFrag = [
        'uniform float uTime;',
        'uniform vec3 uColHot;',
        'uniform vec3 uColMid;',
        'uniform vec3 uColTail;',
        'uniform vec3 uColEdge;',
        'uniform float uIntensity;',
        'uniform float uFade;',
        'uniform float uTurb;',
        'varying vec2 vUv;',
        'varying float vNdv;',
        'varying float vPhase;',
        'void main(){',
        '  float t = clamp(vUv.y, 0.0, 1.0);',
        '  float ang = vUv.x * 6.2831853;',
        '  float tm = uTime + vPhase * 2.0;',
        '  float n1 = sin(t * 21.0 - tm * 17.0 + sin(ang * 3.0 + tm * 2.1) * 1.7);',
        '  float n2 = sin(t * 43.0 - tm * 29.0 + ang * 5.0 + tm * 1.4);',
        '  float n3 = sin(t * 9.0 - tm * 7.5 + ang * 2.0 + 1.1);',
        '  float turb = 0.5 + 0.5 * (n1 * 0.5 + n2 * 0.28 + n3 * 0.22);',
        '  float axial = pow(max(0.0, 1.0 - t), uFade);',
        '  float soft = pow(clamp(vNdv, 0.0, 1.0), 1.3);',
        '  float hot = exp(-t * 5.0);',
        '  float flick = mix(1.0, 0.5 + 0.8 * turb, uTurb);',
        '  float a = axial * soft * flick * (0.45 + 1.65 * hot) * smoothstep(0.0, 0.035, t);',
        '  vec3 col = mix(uColHot, uColMid, smoothstep(0.0, 0.3, t));',
        '  col = mix(col, uColTail, smoothstep(0.3, 0.92, t));',
        '  col = mix(col, uColEdge, (1.0 - smoothstep(0.1, 0.85, vNdv)) * 0.45);',
        '  gl_FragColor = vec4(col * uIntensity, clamp(a, 0.0, 1.0));',
        '}'
      ].join('\n');

      function makePlume(profile, len, o){
        var pts = [];
        for (var i = 0; i < profile.length; i++) pts.push(new T.Vector2(profile[i][0], -profile[i][1] * len));
        var geo = new T.LatheGeometry(pts, 28);
        var mat = new T.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 }, uPhase: { value: o.phase || 0 },
            uColHot: { value: new T.Color(o.hot[0], o.hot[1], o.hot[2]) },
            uColMid: { value: new T.Color(o.mid[0], o.mid[1], o.mid[2]) },
            uColTail: { value: new T.Color(o.tail[0], o.tail[1], o.tail[2]) },
            uColEdge: { value: new T.Color(o.edge[0], o.edge[1], o.edge[2]) },
            uIntensity: { value: o.intensity }, uFade: { value: o.fade }, uTurb: { value: o.turb }
          },
          vertexShader: plumeVert, fragmentShader: plumeFrag,
          transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
        });
        var m = new T.Mesh(geo, mat);
        m.position.y = engineY - 0.60;
        m.frustumCulled = false;
        model.add(m);
        return mat;
      }

      var plumeMats = [];
      /* wide translucent vacuum plume with a cool violet fringe */
      plumeMats.push(makePlume(
        [[0.40, 0], [0.39, 0.1], [0.54, 0.28], [0.78, 0.54], [1.02, 0.8], [1.22, 1]], 3.6,
        { hot: [1.0, 0.72, 0.42], mid: [1.0, 0.45, 0.18], tail: [0.72, 0.22, 0.28], edge: [0.36, 0.42, 0.95], intensity: 0.34, fade: 1.45, turb: 0.95, phase: 0.0 }
      ));
      /* main amber flame body */
      plumeMats.push(makePlume(
        [[0.33, 0], [0.30, 0.1], [0.42, 0.28], [0.60, 0.55], [0.76, 0.8], [0.84, 1]], 3.0,
        { hot: [1.0, 0.94, 0.78], mid: [1.0, 0.56, 0.16], tail: [0.92, 0.21, 0.04], edge: [1.0, 0.36, 0.12], intensity: 0.78, fade: 1.5, turb: 0.85, phase: 0.37 }
      ));
      /* white-hot inner jet */
      plumeMats.push(makePlume(
        [[0.22, 0], [0.18, 0.15], [0.22, 0.42], [0.27, 0.72], [0.31, 1]], 1.75,
        { hot: [0.90, 0.96, 1.0], mid: [1.0, 0.88, 0.66], tail: [1.0, 0.5, 0.18], edge: [0.42, 0.56, 1.0], intensity: 1.05, fade: 1.35, turb: 0.45, phase: 0.71 }
      ));

      /* nine individual nozzle jets (single instanced draw call) */
      var jetProfile = [[0.135, 0], [0.125, 0.1], [0.15, 0.32], [0.19, 0.62], [0.24, 1.0]];
      var jetPts = [];
      for (var jp = 0; jp < jetProfile.length; jp++) jetPts.push(new T.Vector2(jetProfile[jp][0], -jetProfile[jp][1] * 0.9));
      var jetGeo = new T.LatheGeometry(jetPts, 16);
      var phases = new Float32Array(engineXf.length);
      for (var jph = 0; jph < engineXf.length; jph++) phases[jph] = jph * 0.37 + (jph % 3) * 0.11;
      jetGeo.setAttribute('aPhase', new T.InstancedBufferAttribute(phases, 1));
      var jetMat = new T.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColHot: { value: new T.Color(0.92, 0.97, 1.0) },
          uColMid: { value: new T.Color(1.0, 0.63, 0.24) },
          uColTail: { value: new T.Color(0.95, 0.24, 0.05) },
          uColEdge: { value: new T.Color(0.46, 0.6, 1.0) },
          uIntensity: { value: 0.95 }, uFade: { value: 1.15 }, uTurb: { value: 0.6 }
        },
        vertexShader: jetVert, fragmentShader: plumeFrag,
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
      });
      var jets = new T.InstancedMesh(jetGeo, jetMat, engineXf.length);
      var jm = new T.Matrix4();
      for (var jj = 0; jj < engineXf.length; jj++) {
        jm.makeTranslation(engineXf[jj][0], engineY - 0.60, engineXf[jj][2]);
        jets.setMatrixAt(jj, jm);
      }
      jets.instanceMatrix.needsUpdate = true;
      jets.frustumCulled = false;
      model.add(jets);

      /* soft thermal glow at each nozzle exit */
      var flameTex = radialTex(128, [
        [0, 'rgba(255,250,236,1)'], [0.16, 'rgba(255,220,160,0.85)'],
        [0.42, 'rgba(255,140,56,0.30)'], [0.72, 'rgba(255,80,24,0.06)'], [1, 'rgba(255,60,10,0)']
      ]);
      var glowPos = new Float32Array(engineXf.length * 3);
      for (var gi = 0; gi < engineXf.length; gi++) {
        glowPos[gi * 3] = engineXf[gi][0]; glowPos[gi * 3 + 1] = engineY - 0.63; glowPos[gi * 3 + 2] = engineXf[gi][2];
      }
      var glowGeo = new T.BufferGeometry();
      glowGeo.setAttribute('position', new T.BufferAttribute(glowPos, 3));
      var glowMat = new T.PointsMaterial({
        map: flameTex, color: 0xffd2a0, size: 0.46, sizeAttenuation: true,
        transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
      });
      var nozzleGlow = new T.Points(glowGeo, glowMat);
      nozzleGlow.frustumCulled = false;
      model.add(nozzleGlow);

      var halo = new T.Sprite(new T.SpriteMaterial({
        map: flameTex, color: 0xffb066, transparent: true, opacity: 0.45, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
      }));
      halo.position.set(0, engineY - 0.95, 0);
      halo.scale.set(2.0, 2.0, 1);
      model.add(halo);

      /* embers drifting down the plume */
      var sparkCount = 64, srnd = mulberry32(901);
      var sPos = new Float32Array(sparkCount * 3), sVel = new Float32Array(sparkCount * 3), sDat = new Float32Array(sparkCount * 3);
      for (var si = 0; si < sparkCount; si++) {
        var sa = srnd() * Math.PI * 2, srad = Math.sqrt(srnd()) * 0.34;
        var ex = Math.cos(sa) * srad, ez = Math.sin(sa) * srad;
        sPos[si * 3] = ex; sPos[si * 3 + 1] = engineY - 0.62 - srnd() * 0.18; sPos[si * 3 + 2] = ez;
        sVel[si * 3] = (srnd() - 0.5) * 1.15 + (ex / 0.34) * 0.42;
        sVel[si * 3 + 1] = -(1.8 + srnd() * 1.7);
        sVel[si * 3 + 2] = (srnd() - 0.5) * 1.15 + (ez / 0.34) * 0.42;
        sDat[si * 3] = srnd();
        sDat[si * 3 + 1] = 0.026 + srnd() * 0.04;
        sDat[si * 3 + 2] = 0.85 + srnd() * 0.9;
      }
      var sparkGeo = new T.BufferGeometry();
      sparkGeo.setAttribute('position', new T.BufferAttribute(sPos, 3));
      sparkGeo.setAttribute('aVel', new T.BufferAttribute(sVel, 3));
      sparkGeo.setAttribute('aDat', new T.BufferAttribute(sDat, 3));
      var sparkMat = new T.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uPointScale: { value: H * dprNow * 1.207 } },
        vertexShader: [
          'attribute vec3 aVel;',
          'attribute vec3 aDat;',
          'uniform float uTime;',
          'uniform float uPointScale;',
          'varying vec3 vColor;',
          'varying float vAlpha;',
          'void main(){',
          '  float life = fract(aDat.x + uTime * aDat.z);',
          '  vec3 p = position + aVel * life;',
          '  p.x += sin(life * 6.0 + aDat.x * 43.0) * 0.055 * life;',
          '  p.z += cos(life * 5.0 + aDat.x * 29.0) * 0.055 * life;',
          '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
          '  gl_Position = projectionMatrix * mv;',
          '  gl_PointSize = aDat.y * uPointScale / max(1.0, -mv.z) * (1.0 - 0.45 * life);',
          '  vec3 c0 = vec3(1.0, 0.92, 0.74);',
          '  vec3 c1 = vec3(1.0, 0.42, 0.10);',
          '  vColor = mix(c0, c1, smoothstep(0.0, 0.85, life)) * (0.75 + 0.25 * sin(uTime * 37.0 + aDat.x * 80.0));',
          '  vAlpha = smoothstep(0.0, 0.05, life) * pow(1.0 - life, 1.5);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'varying vec3 vColor;',
          'varying float vAlpha;',
          'void main(){',
          '  vec2 c = gl_PointCoord - 0.5;',
          '  float d = length(c);',
          '  if (d > 0.5) discard;',
          '  float a = pow(smoothstep(0.5, 0.0, d), 2.0);',
          '  gl_FragColor = vec4(vColor, a * vAlpha);',
          '}'
        ].join('\n'),
        transparent: true, depthWrite: false, blending: T.AdditiveBlending
      });
      var sparks = new T.Points(sparkGeo, sparkMat);
      sparks.frustumCulled = false;
      model.add(sparks);

      /* warm bounce light on the skirt, legs and lower tank */
      var fireLight = new T.PointLight(0xff8a42, 1.8, 4.5, 2);
      fireLight.position.set(0, engineY - 1.15, 0);
      model.add(fireLight);

      return { plumeMats: plumeMats, jetMat: jetMat, sparkMat: sparkMat, glowMat: glowMat, halo: halo, light: fireLight };
    })();
    /* --- grid fins (instanced lattice) --- */
    (function buildGridFins(){
      var parts = [
        [0.765, 0.315, 0.53, 0.045], [0.765, -0.315, 0.53, 0.045],
        [1.025, 0.0, 0.045, 0.675], [0.505, 0.0, 0.045, 0.675]
      ];
      for (var vx = 0; vx < 4; vx++) parts.push([0.60 + vx * 0.10, 0.0, 0.018, 0.61]);
      for (var hy = 0; hy < 4; hy++) parts.push([0.765, -0.186 + hy * 0.124, 0.49, 0.018]);
      var angles = [0.55, 0.55 + Math.PI / 2, 0.55 + Math.PI, 0.55 + Math.PI * 1.5];
      var geo = new T.BoxGeometry(1, 1, 1);
      var mesh = new T.InstancedMesh(geo, M.titan, parts.length * angles.length);
      var m4 = new T.Matrix4(), q = new T.Quaternion(), p3 = new T.Vector3(), s3 = new T.Vector3(), e = new T.Euler();
      var idx = 0;
      for (var ai = 0; ai < angles.length; ai++) {
        var ang = angles[ai];
        for (var pi = 0; pi < parts.length; pi++) {
          var part = parts[pi];
          var rad = part[0];
          p3.set(Math.cos(ang) * rad, part[1] + 0.80, -Math.sin(ang) * rad);
          q.setFromEuler(e.set(0, ang, 0));
          s3.set(part[2], part[3], 0.07);
          m4.compose(p3, q, s3);
          mesh.setMatrixAt(idx++, m4);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
      model.add(mesh);
    })();

    /* --- folded landing legs + feet + hinges --- */
    (function buildLegs(){
      var legGeo = new T.CylinderGeometry(0.515, 0.515, 1.9, 6, 1, true, -0.185, 0.37);
      var footGeo = new T.BoxGeometry(0.14, 0.09, 0.10);
      var hingeGeo = new T.BoxGeometry(0.11, 0.12, 0.07);
      var legAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
      var legXf = [], footXf = [], hingeXf = [];
      for (var li = 0; li < legAngles.length; li++) {
        var ang = legAngles[li];
        legXf.push([0, -2.23, 0, ang]);
        footXf.push([Math.sin(ang) * 0.532, -3.17, Math.cos(ang) * 0.532, ang]);
        hingeXf.push([Math.sin(ang) * 0.522, -1.3, Math.cos(ang) * 0.522, ang]);
      }
      addInstanced(legGeo, M.carbonLeg, legXf);
      addInstanced(footGeo, M.darkMetal, footXf);
      addInstanced(hingeGeo, M.darkMetal, hingeXf);
    })();

    /* --- cable raceway with clamps --- */
    (function buildRaceway(){
      var race = new T.Mesh(new T.BoxGeometry(0.05, 4.2, 0.058), M.trim);
      race.position.set(0.503, -1.12, 0);
      model.add(race);
      var clampGeo = new T.BoxGeometry(0.075, 0.042, 0.078);
      var clampXf = [];
      for (var ci = 0; ci < 6; ci++) clampXf.push([0.506, -3.0 + ci * 0.72, 0]);
      addInstanced(clampGeo, M.darkMetal, clampXf);
      /* small RCS thruster pods on upper stage */
      var podGeo = new T.BoxGeometry(0.07, 0.11, 0.09);
      var podAngles = [0.95, 0.95 + Math.PI / 2, 0.95 + Math.PI, 0.95 + Math.PI * 1.5];
      var podXf = [];
      for (var pi = 0; pi < podAngles.length; pi++) {
        var pa = podAngles[pi];
        podXf.push([Math.cos(pa) * 0.515, 2.62, -Math.sin(pa) * 0.515, pa]);
      }
      addInstanced(podGeo, M.darkMetal, podXf);
      /* umbilical / vent ports on tank */
      var portGeo = new T.BoxGeometry(0.03, 0.16, 0.11);
      var portAngles = [-0.55, 1.65];
      var portXf = [];
      for (var qi = 0; qi < portAngles.length; qi++) {
        var qa = portAngles[qi];
        portXf.push([Math.cos(qa) * 0.508, 0.28, Math.sin(qa) * 0.508, -qa]);
      }
      addInstanced(portGeo, M.darkMetal, portXf);
    })();

    /* ================= starfield + band ================= */
    function makeStars(count, band, seed){
      var rnd = mulberry32(seed);
      var pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
      var siz = new Float32Array(count), pha = new Float32Array(count);
      var palette = [
        [0.78, 0.86, 1.0], [0.88, 0.93, 1.0], [1.0, 0.99, 0.95],
        [1.0, 0.93, 0.82], [1.0, 0.84, 0.68], [0.72, 0.80, 1.0]
      ];
      var nrm, b1, b2;
      if (band) {
        nrm = new T.Vector3(0.28, 0.78, 0.36).normalize();
        b1 = new T.Vector3().crossVectors(nrm, new T.Vector3(0, 1, 0)).normalize();
        b2 = new T.Vector3().crossVectors(nrm, b1).normalize();
      }
      function gauss(){
        var u = Math.max(1e-6, rnd()), v = rnd();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(Math.PI * 2 * v);
      }
      for (var i = 0; i < count; i++) {
        var dx, dy, dz;
        if (band) {
          var a = rnd() * Math.PI * 2;
          var off = gauss() * 0.115;
          dx = Math.cos(a) * b1.x + Math.sin(a) * b2.x + nrm.x * off;
          dy = Math.cos(a) * b1.y + Math.sin(a) * b2.y + nrm.y * off;
          dz = Math.cos(a) * b1.z + Math.sin(a) * b2.z + nrm.z * off;
          var l = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
          dx *= l; dy *= l; dz *= l;
        } else {
          var th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1);
          dx = Math.sin(ph) * Math.cos(th); dy = Math.cos(ph); dz = Math.sin(ph) * Math.sin(th);
        }
        var rad = band ? 84 : 78;
        pos[i * 3] = dx * rad; pos[i * 3 + 1] = dy * rad; pos[i * 3 + 2] = dz * rad;
        var pc = palette[Math.floor(rnd() * palette.length)];
        var bright;
        if (band) bright = 0.20 + Math.pow(rnd(), 2.0) * 0.75;
        else bright = 0.55 + Math.pow(rnd(), 2.6) * 1.45;
        col[i * 3] = pc[0] * bright; col[i * 3 + 1] = pc[1] * bright; col[i * 3 + 2] = pc[2] * bright;
        var sz;
        if (band) sz = 0.8 + Math.pow(rnd(), 2.0) * 1.0;
        else {
          var pick = rnd();
          sz = pick > 0.985 ? 3.0 + rnd() * 1.0 : pick > 0.9 ? 1.8 + rnd() * 0.9 : 1.0 + rnd() * 0.9;
        }
        siz[i] = sz;
        pha[i] = rnd();
      }
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('aColor', new T.BufferAttribute(col, 3));
      geo.setAttribute('aSize', new T.BufferAttribute(siz, 1));
      geo.setAttribute('aPhase', new T.BufferAttribute(pha, 1));
      var mat = new T.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uPixelRatio: { value: dprNow } },
        vertexShader: [
          'attribute float aSize;',
          'attribute vec3 aColor;',
          'attribute float aPhase;',
          'uniform float uTime;',
          'uniform float uPixelRatio;',
          'varying vec3 vColor;',
          'void main(){',
          '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
          '  gl_Position = projectionMatrix * mv;',
          '  float tw = 0.86 + 0.14 * sin(uTime * (0.5 + aPhase * 1.2) + aPhase * 31.0);',
          '  vColor = aColor * tw;',
          '  gl_PointSize = aSize * uPixelRatio;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'varying vec3 vColor;',
          'void main(){',
          '  vec2 c = gl_PointCoord - 0.5;',
          '  float d = length(c);',
          '  if (d > 0.5) discard;',
          '  float a = pow(smoothstep(0.5, 0.0, d), 2.0);',
          '  gl_FragColor = vec4(vColor, a);',
          '}'
        ].join('\n'),
        transparent: true, depthWrite: false, blending: T.AdditiveBlending
      });
      var pts = new T.Points(geo, mat);
      pts.frustumCulled = false;
      return { points: pts, material: mat };
    }
    var starLayers = [];
    var starField = makeStars(3000, false, 1337);
    var starBand = makeStars(3000, true, 4242);
    scene.add(starBand.points);
    scene.add(starField.points);
    starLayers.push(starField.material, starBand.material);
    /* faint galactic core glow along band (additive broad blob) */
    (function milkyGlow(){
      var c = mkCanvas(256, 256), g = c.getContext('2d');
      for (var i = 0; i < 24; i++) {
        var rnd = mulberry32(100 + i);
        var x = 60 + rnd() * 136, y = 40 + rnd() * 176, r = 26 + rnd() * 58;
        var gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(150,160,255,0.10)');
        gr.addColorStop(0.5, 'rgba(120,110,220,0.05)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      var tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
      var mat = new T.SpriteMaterial({ map: tex, transparent: true, opacity: 0.52, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
      var sp = new T.Sprite(mat);
      sp.scale.set(100, 52, 1);
      sp.position.set(-18, 42, -85);
      sp.material.rotation = -0.42;
      scene.add(sp);
    })();

    /* ================= sun glare (off-frame, upper-right) ================= */
    function radialTex(size, stops){
      var c = mkCanvas(size, size), g = c.getContext('2d');
      var gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      for (var i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
      g.fillStyle = gr; g.fillRect(0, 0, size, size);
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
      return t;
    }
    var glowTex = radialTex(256, [
      [0, 'rgba(255,246,228,0.9)'], [0.1, 'rgba(255,226,186,0.55)'],
      [0.28, 'rgba(190,160,255,0.16)'], [0.55, 'rgba(110,100,255,0.05)'], [1, 'rgba(0,0,0,0)']
    ]);
    var sunHalo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, toneMapped: false }));
    sunHalo.scale.set(9.5, 9.5, 1);
    scene.add(sunHalo);
    var coreTex = radialTex(128, [
      [0, 'rgba(255,255,252,1)'], [0.2, 'rgba(255,246,228,0.92)'],
      [0.55, 'rgba(255,214,160,0.22)'], [1, 'rgba(255,200,140,0)']
    ]);
    var sunCore = new T.Sprite(new T.SpriteMaterial({ map: coreTex, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, toneMapped: false }));
    sunCore.scale.set(1.8, 1.8, 1);
    scene.add(sunCore);
    var streakC = mkCanvas(256, 32), sg = streakC.getContext('2d');
    var sgr = sg.createLinearGradient(0, 0, 256, 0);
    sgr.addColorStop(0, 'rgba(255,255,255,0)'); sgr.addColorStop(0.35, 'rgba(190,205,255,0.35)');
    sgr.addColorStop(0.5, 'rgba(255,255,255,0.95)'); sgr.addColorStop(0.65, 'rgba(190,205,255,0.35)');
    sgr.addColorStop(1, 'rgba(255,255,255,0)');
    sg.fillStyle = sgr; sg.fillRect(0, 0, 256, 32);
    var sgrV = sg.createRadialGradient(128, 16, 0, 128, 16, 16);
    sgrV.addColorStop(0, 'rgba(255,255,255,0.85)'); sgrV.addColorStop(1, 'rgba(255,255,255,0)');
    sg.globalCompositeOperation = 'destination-in';
    var sgrMask = sg.createLinearGradient(0, 0, 0, 32);
    sgrMask.addColorStop(0, 'rgba(0,0,0,0)'); sgrMask.addColorStop(0.5, 'rgba(0,0,0,1)'); sgrMask.addColorStop(1, 'rgba(0,0,0,0)');
    sg.fillStyle = sgrMask; sg.fillRect(0, 0, 256, 32);
    var streakTex = new T.CanvasTexture(streakC); streakTex.colorSpace = T.SRGBColorSpace;
    var sunStreak = new T.Sprite(new T.SpriteMaterial({ map: streakTex, transparent: true, opacity: 0.34, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, toneMapped: false }));
    sunStreak.scale.set(8.4, 0.9, 1);
    sunStreak.material.rotation = -0.22;
    scene.add(sunStreak);

    /* ================= distant satellite ================= */
    var sat = new T.Group();
    (function buildSat(){
      var gold = new T.MeshStandardMaterial({
        color: 0xd5a142, metalness: 1.0, roughness: 0.3, normalMap: foilNormal, normalScale: new T.Vector2(0.9, 0.9), envMapIntensity: 1.5
      });
      var silver = new T.MeshStandardMaterial({ color: 0xc4c9d4, metalness: 0.95, roughness: 0.32, envMapIntensity: 1.3 });
      var panelTex = buildPanelMap();
      var panelMat = new T.MeshStandardMaterial({
        map: panelTex, metalness: 0.5, roughness: 0.26, emissive: 0x0a1c4a, emissiveIntensity: 0.35, envMapIntensity: 1.15
      });
      var body = new T.Mesh(new T.BoxGeometry(0.34, 0.28, 0.30), gold); sat.add(body);
      var topDeck = new T.Mesh(new T.BoxGeometry(0.36, 0.03, 0.32), silver); topDeck.position.y = 0.15; sat.add(topDeck);
      var botDeck = new T.Mesh(new T.BoxGeometry(0.36, 0.03, 0.32), silver); botDeck.position.y = -0.15; sat.add(botDeck);
      var armGeo = new T.CylinderGeometry(0.022, 0.022, 0.18, 8);
      var a1 = new T.Mesh(armGeo, silver); a1.rotation.z = Math.PI / 2; a1.position.x = 0.26; sat.add(a1);
      var a2 = new T.Mesh(armGeo, silver); a2.rotation.z = Math.PI / 2; a2.position.x = -0.26; sat.add(a2);
      var pGeo = new T.BoxGeometry(0.92, 0.018, 0.52);
      var p1 = new T.Mesh(pGeo, panelMat); p1.position.x = 0.26 + 0.47; sat.add(p1);
      var p2 = new T.Mesh(pGeo, panelMat); p2.position.x = -(0.26 + 0.47); sat.add(p2);
      var pFrameGeo = new T.BoxGeometry(0.96, 0.012, 0.56);
      var f1 = new T.Mesh(pFrameGeo, silver); f1.position.set(0.26 + 0.47, -0.015, 0); sat.add(f1);
      var f2 = new T.Mesh(pFrameGeo, silver); f2.position.set(-(0.26 + 0.47), -0.015, 0); sat.add(f2);
      var dish = new T.Mesh(new T.SphereGeometry(0.115, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), silver);
      dish.position.set(0, 0.2, 0.06); dish.rotation.x = Math.PI * 0.82; sat.add(dish);
      var mast = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.22, 6), silver);
      mast.position.set(0, 0.23, 0.06); sat.add(mast);
      var beacon = new T.Mesh(new T.SphereGeometry(0.02, 8, 6), new T.MeshBasicMaterial({ color: 0xfff2d8, toneMapped: false }));
      beacon.position.set(0.12, 0.17, -0.1); sat.add(beacon);
      sat.scale.setScalar(0.52);
    })();
    scene.add(sat);

    /* ================= layout ================= */
    function bounds(){
      var hh = Math.tan(cam.fov * Math.PI / 360) * cam.position.z;
      return { hh: hh, hw: hh * (W / H) };
    }
    function layoutObjectPositions(){
      BB = bounds();
      var mobile = W < 760;
      /* sun glare near the top-right corner */
      var sunX = BB.hw * (mobile ? 1.22 : 1.44), sunY = BB.hh * (mobile ? 1.12 : 1.38);
      sunCore.position.set(sunX, sunY, -8.0);
      sunHalo.position.set(sunX, sunY, -8.0);
      sunStreak.position.set(sunX, sunY, -8.0);
      sunHalo.scale.setScalar(mobile ? 7.2 : 9.6); sunHalo.scale.z = 1;
      sunCore.scale.setScalar(mobile ? 1.4 : 1.8); sunCore.scale.z = 1;
      if (mobile) { sunStreak.scale.set(5.8, 0.65, 1); }
      /* satellite drifting in upper middle distance */
      sat.userData.base = { x: BB.hw * (mobile ? 0.28 : 0.36), y: BB.hh * (mobile ? 0.66 : 0.58), z: -10 };
      sat.position.set(sat.userData.base.x, sat.userData.base.y, sat.userData.base.z);
      rocketRoot.scale.setScalar(mobile ? 0.31 : 0.44);
      exhaust.sparkMat.uniforms.uPointScale.value = H * dprNow * 1.207;
    }

    function placeRocket(t){
      var mobile = W < 760;
      if (mobile) {
        rocketRoot.position.set(BB.hw * 0.06 + Math.sin(t * 0.11) * BB.hw * 0.03, BB.hh * 0.20 + Math.cos(t * 0.09) * BB.hh * 0.03, 0.5);
        rocketRoot.rotation.set(0.24 + Math.sin(t * 0.17) * 0.02, 0.0, -0.82 + Math.sin(t * 0.1) * 0.03);
      } else {
        rocketRoot.position.set(-BB.hw * 0.335 + Math.sin(t * 0.11) * BB.hw * 0.045, BB.hh * 0.255 + Math.cos(t * 0.09) * BB.hh * 0.035, 0.6);
        rocketRoot.rotation.set(0.25 + Math.sin(t * 0.17) * 0.022, 0.02 + Math.sin(t * 0.13) * 0.03, -0.86 + Math.sin(t * 0.1) * 0.035);
      }
      model.rotation.y = spin0 + t * 0.07;
    }
    function updateWorld(t){
      placeRocket(t);
      /* engine flame flicker: shader turbulence + light/halo shimmer at engine order */
      var flick = 0.86 + 0.08 * Math.sin(t * 13.0) + 0.05 * Math.sin(t * 23.0 + 1.7) + 0.03 * Math.sin(t * 37.0 + 0.6);
      for (var fi = 0; fi < exhaust.plumeMats.length; fi++) exhaust.plumeMats[fi].uniforms.uTime.value = t;
      exhaust.jetMat.uniforms.uTime.value = t;
      exhaust.sparkMat.uniforms.uTime.value = t;
      exhaust.glowMat.opacity = 0.62 + 0.3 * flick;
      exhaust.halo.material.opacity = 0.38 + 0.22 * flick;
      exhaust.light.intensity = 1.15 + 0.55 * flick;
      M.bell.emissiveIntensity = 0.12 + 0.14 * flick;
      sat.position.x = sat.userData.base.x + Math.sin(t * 0.08) * BB.hw * 0.012;
      sat.position.y = sat.userData.base.y + Math.cos(t * 0.07) * BB.hh * 0.012;
      sat.rotation.set(0.55 + t * 0.03, 0.65 + t * 0.055, 0.3 + Math.sin(t * 0.1) * 0.12);
      for (var i = 0; i < starLayers.length; i++) starLayers[i].uniforms.uTime.value = t;
      starField.points.rotation.y = t * 0.0035;
      starBand.points.rotation.y = t * 0.0035;
    }
    layoutObjectPositions();

    /* pointer parallax (desktop only, disabled for reduced motion) */
    var px = 0, py = 0, tpx = 0, tpy = 0;
    function updateCamera(dt){
      px += (tpx - px) * Math.min(1, dt * 2.4);
      py += (tpy - py) * Math.min(1, dt * 2.4);
      if (Math.abs(px) < 0.0005 && Math.abs(py) < 0.0005 && cam.position.x === 0 && cam.position.y === 0) return;
      cam.position.x = px * 0.4;
      cam.position.y = -py * 0.26;
      cam.lookAt(0, 0, 0);
    }

    function applyDpr(scale){
      dprNow = scale;
      renderer.setPixelRatio(scale);
      renderer.setSize(W, H, false);
      for (var si = 0; si < starLayers.length; si++) starLayers[si].uniforms.uPixelRatio.value = scale;
      exhaust.sparkMat.uniforms.uPointScale.value = H * scale * 1.207;
    }
    function frame(now){
      if (now - lastDraw < drawGap) { raf = requestAnimationFrame(frame); return; }
      var dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
      last = now; lastDraw = now;
      animT += dt;
      updateCamera(dt);
      updateWorld(animT);
      var r0 = performance.now();
      renderer.render(scene, cam);
      /* wall-clock gap between drawn frames catches GPU-bound stalls that CPU timing misses */
      if (prevDrawNow) wt += Math.min(now - prevDrawNow, 180);
      prevDrawNow = now;
      ft += performance.now() - r0; fn++;
      /* Close the sample window after 30 frames, or after ~0.9s on a very slow renderer,
         so adaptive resolution kicks in within a second instead of minutes. */
      if (fn >= 30 || (fn >= 2 && now - winStart >= 900)) {
        var cpu = ft / fn, wall = fn > 1 ? wt / (fn - 1) : 0;
        var slow = cpu > 10 || wall > (inView ? 28 : drawGap + 70);
        /* The first window covers shader compile / texture upload; skip it unless it is pathologically slow. */
        if (warmup) {
          if (slow && wall > 200 && dprStep < DPR_STEPS.length - 1) { dprStep++; applyDpr(DPR_STEPS[dprStep]); }
          warmup = 0;
        } else if (slow && dprStep < DPR_STEPS.length - 1) {
          dprStep++;
          applyDpr(DPR_STEPS[dprStep]);
        }
        ft = 0; fn = 0; wt = 0; winStart = now;
      }
      if (!live) { live = true; mount.classList.add('is-live'); document.documentElement.classList.add('rocket3d-live'); }
      raf = requestAnimationFrame(frame);
    }
    function canRun(){ return !reduced && !glLost && !document.hidden; }
    function startLoop(){
      if (raf || !canRun()) return;
      last = performance.now(); lastDraw = 0; prevDrawNow = 0; ft = 0; fn = 0; wt = 0; warmup = 1; winStart = last;
      raf = requestAnimationFrame(frame);
    }
    function stopLoop(){ if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function onScroll(){
      var top = window.pageYOffset || document.documentElement.scrollTop || 0;
      /* backdrop sits behind the top viewport; once scrolled past it, drop to a low frame rate
         (about 10 fps) so the scene keeps drifting slowly for much less GPU work */
      var visible = top < H * 0.92;
      if (visible === inView) return;
      inView = visible;
      drawGap = inView ? 15 : 100;
      prevDrawNow = 0; ft = 0; fn = 0; wt = 0; lastDraw = 0; warmup = 1; winStart = performance.now();
    }

    function applyResize(){
      resizeRaf = 0;
      var nw = Math.max(320, window.innerWidth), nh = Math.max(320, window.innerHeight);
      if (nw === W && nh === H) return;
      W = nw; H = nh;
      renderer.setSize(W, H, false);
      cam.aspect = W / H; cam.updateProjectionMatrix();
      layoutObjectPositions();
      if (reduced) { updateWorld(3.4); renderer.render(scene, cam); }
      else onScroll();
    }
    function onResize(){
      if (reduced) { applyResize(); return; }
      /* Coalesce resize bursts (window drags, mobile URL-bar show/hide) into one layout pass per frame. */
      if (!resizeRaf) resizeRaf = requestAnimationFrame(applyResize);
    }
    window.addEventListener('resize', onResize, { passive: true });

    if (reduced) {
      updateWorld(3.4);
      renderer.render(scene, cam);
      mount.classList.add('is-live');
      document.documentElement.classList.add('rocket3d-live');
    } else {
      window.addEventListener('pointermove', function(ev){
        if (!ev || typeof ev.clientX !== 'number') return;
        tpx = (ev.clientX / W - 0.5) * 2;
        tpy = (ev.clientY / H - 0.5) * 2;
      }, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      document.addEventListener('visibilitychange', function(){
        if (document.hidden) stopLoop(); else startLoop();
      });
      onScroll();
      startLoop();
    }
  }

  if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 2500 }); else setTimeout(boot, 600);
})();
