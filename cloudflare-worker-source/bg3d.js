(function(){
  var mount = document.getElementById('bg-rocket3d');
  if (!mount) return;
  var conn = navigator.connection || navigator.webkitConnection || navigator.mozConnection;
  if (conn && (conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g')) return;
  var assetQuery = '';
  try { if (document.currentScript && document.currentScript.src) assetQuery = new URL(document.currentScript.src).search; } catch (e) {}
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var booted = false;
  function boot(){
    if (booted) return; booted = true;
    import('/vendor/three.module.min.js' + assetQuery).then(function(T){
      var W, H, renderer, DPR0;
      try {
        W = Math.max(320, window.innerWidth);
        H = Math.max(320, window.innerHeight);
        DPR0 = Math.min(window.devicePixelRatio || 1, 1.5);
        renderer = new T.WebGLRenderer({ antialias: DPR0 <= 1.25, alpha: true, powerPreference: 'low-power' });
      } catch (e) { return; }
      renderer.setPixelRatio(DPR0);
      renderer.setSize(W, H);
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      var rcs = renderer.domElement.style;
      rcs.width = '100%'; rcs.height = '100%'; rcs.display = 'block';
      mount.appendChild(renderer.domElement);
      renderer.domElement.addEventListener('webglcontextlost', function(ev){
        ev.preventDefault();
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }, false);
      renderer.domElement.addEventListener('webglcontextrestored', function(){
        if (!reduced && !document.hidden && !raf) { last = performance.now(); lastDraw = 0; raf = requestAnimationFrame(frame); }
      }, false);

      var scene = new T.Scene();
      var cam = new T.PerspectiveCamera(45, W / H, 0.1, 100);
      cam.position.set(0, 0, 10);

      var envCanvas = document.createElement('canvas');
      envCanvas.width = 16; envCanvas.height = 128;
      var ectx = envCanvas.getContext('2d');
      var grad = ectx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, '#eae6ff'); grad.addColorStop(0.45, '#8b7cff'); grad.addColorStop(0.8, '#1a1d2e'); grad.addColorStop(1, '#0b0d12');
      ectx.fillStyle = grad; ectx.fillRect(0, 0, 16, 128);
      var envTex = new T.CanvasTexture(envCanvas);
      envTex.mapping = T.EquirectangularReflectionMapping;
      envTex.colorSpace = T.SRGBColorSpace;
      scene.environment = envTex;

      scene.add(new T.HemisphereLight(0xcfc7ff, 0x0b0d12, 1.1));
      var key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
      var rimA = new T.PointLight(0x8b7cff, 40, 60); rimA.position.set(-8, -2, 6); scene.add(rimA);
      var rimB = new T.PointLight(0x67e8f9, 25, 50); rimB.position.set(8, -6, 4); scene.add(rimB);

      var rocket = new T.Group();
      var prof = [[-1.55,0.42],[-1.35,0.53],[-1.0,0.57],[-0.4,0.57],[0.2,0.57],[0.6,0.52],[1.0,0.42],[1.35,0.26],[1.6,0.1],[1.68,0.02]];
      var pts = prof.map(function(p){ return new T.Vector2(p[1], p[0]); });
      rocket.add(new T.Mesh(new T.LatheGeometry(pts, 36), new T.MeshStandardMaterial({ color: 0xdfe2ef, metalness: 0.8, roughness: 0.32, envMapIntensity: 1.15 })));
      var stripe = new T.Mesh(new T.CylinderGeometry(0.585, 0.585, 0.34, 32, 1, true), new T.MeshStandardMaterial({ color: 0x8b7cff, metalness: 0.55, roughness: 0.38, envMapIntensity: 1.1 }));
      stripe.position.y = 0.35; rocket.add(stripe);
      var ring = new T.Mesh(new T.TorusGeometry(0.17, 0.05, 8, 24), new T.MeshStandardMaterial({ color: 0x2b3040, metalness: 0.85, roughness: 0.3 }));
      ring.position.set(0, 0.05, 0.56); rocket.add(ring);
      var glass = new T.Mesh(new T.CircleGeometry(0.15, 24), new T.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x67e8f9, emissiveIntensity: 0.35, metalness: 0.9, roughness: 0.1 }));
      glass.position.set(0, 0.05, 0.565); rocket.add(glass);
      var finShape = new T.Shape();
      finShape.moveTo(0, -0.15); finShape.lineTo(0.62, -0.55); finShape.lineTo(0.62, -1.15); finShape.lineTo(0, -1.0); finShape.closePath();
      var finGeo = new T.ExtrudeGeometry(finShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
      finGeo.translate(0, 0, -0.035);
      var finMat = new T.MeshStandardMaterial({ color: 0x8b7cff, metalness: 0.55, roughness: 0.38, envMapIntensity: 1.1 });
      for (var i = 0; i < 4; i++) {
        var pivot = new T.Group();
        pivot.rotation.y = i * Math.PI / 2;
        var fin = new T.Mesh(finGeo, finMat);
        fin.position.set(0.42, -0.3, 0);
        pivot.add(fin);
        rocket.add(pivot);
      }
      var engine = new T.Mesh(new T.CylinderGeometry(0.5, 0.62, 0.4, 32, 1, true), new T.MeshStandardMaterial({ color: 0x2a2f3d, metalness: 0.9, roughness: 0.4 }));
      engine.position.y = -1.75; rocket.add(engine);
      var nozzle = new T.Mesh(new T.CircleGeometry(0.48, 24), new T.MeshBasicMaterial({ color: 0xff9a4c }));
      nozzle.rotation.x = Math.PI / 2; nozzle.position.y = -1.94; rocket.add(nozzle);
      var flame = new T.Mesh(new T.ConeGeometry(0.3, 0.9, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffb469, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false }));
      flame.rotation.x = Math.PI; flame.position.y = -2.35; rocket.add(flame);
      var flameCore = new T.Mesh(new T.ConeGeometry(0.17, 0.55, 12, 1, true), new T.MeshBasicMaterial({ color: 0xfff3d0, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }));
      flameCore.rotation.x = Math.PI; flameCore.position.y = -2.2; rocket.add(flameCore);
      var SC = window.innerWidth < 760 ? 0.3 : 0.55;
      rocket.scale.setScalar(SC);
      scene.add(rocket);

      var sats = [];
      function makeSat(s){
        var g = new T.Group();
        var matBody = new T.MeshStandardMaterial({ color: 0xd7d9e6, metalness: 0.8, roughness: 0.35, envMapIntensity: 1.1 });
        var matPanel = new T.MeshStandardMaterial({ color: 0x2b4bd8, metalness: 0.6, roughness: 0.3, emissive: 0x1b2f9e, emissiveIntensity: 0.3 });
        g.add(new T.Mesh(new T.BoxGeometry(0.16, 0.16, 0.26), matBody));
        var p1 = new T.Mesh(new T.BoxGeometry(0.5, 0.02, 0.2), matPanel); p1.position.x = -0.34; g.add(p1);
        var p2 = new T.Mesh(new T.BoxGeometry(0.5, 0.02, 0.2), matPanel); p2.position.x = 0.34; g.add(p2);
        var dish = new T.Mesh(new T.ConeGeometry(0.09, 0.1, 8, 1, true), new T.MeshStandardMaterial({ color: 0xcfd3e8, metalness: 0.7, roughness: 0.4, side: T.DoubleSide }));
        dish.position.set(0, 0.16, 0); dish.rotation.x = Math.PI; g.add(dish);
        g.scale.setScalar(s * (SC / 0.55));
        return g;
      }
      var satDefs = [
        { r: 2.4, tilt: 0.35, period: 34, dir: 1, phase: 0.3, s: 1.0 },
        { r: 3.2, tilt: -0.5, period: 48, dir: -1, phase: 2.1, s: 0.85 },
        { r: 4.1, tilt: 0.9, period: 62, dir: 1, phase: 4.0, s: 1.15 },
        { r: 5.0, tilt: -0.2, period: 80, dir: -1, phase: 1.2, s: 0.8 },
        { r: 3.7, tilt: 0.15, period: 55, dir: 1, phase: 5.2, s: 0.95 }
      ];
      satDefs.forEach(function(d){
        var g = makeSat(d.s);
        scene.add(g);
        sats.push({ g: g, d: d });
      });

      /* 3D solar system (bottom-right) */
      function glowSprite(inner, outer, size){
        var c = document.createElement('canvas'); c.width = 64; c.height = 64;
        var g2 = c.getContext('2d');
        var rg = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
        rg.addColorStop(0, inner); rg.addColorStop(1, outer);
        g2.fillStyle = rg; g2.fillRect(0, 0, 64, 64);
        var tex = new T.CanvasTexture(c);
        tex.colorSpace = T.SRGBColorSpace;
        var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
        sp.scale.set(size, size, 1);
        return sp;
      }
      var solar = new T.Group();
      var sunGlow = glowSprite('rgba(255,232,186,1)', 'rgba(255,140,80,0)', 5.6);
      solar.add(sunGlow);
      var sun = new T.Mesh(new T.SphereGeometry(0.5, 24, 16), new T.MeshBasicMaterial({ color: 0xfff2cf, toneMapped: false }));
      solar.add(sun);
      var sunLight = new T.PointLight(0xffb469, 30, 30, 2);
      solar.add(sunLight);
      var ringMat = new T.MeshBasicMaterial({ color: 0xb9afff, transparent: true, opacity: 0.45, side: T.DoubleSide });
      var cyanRingMat = new T.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.4, side: T.DoubleSide });
      var planets = [];
      var planetDefs = [
        { r: 0.95, size: 0.075, color: 0x67e8f9, period: 14, dir: 1, phase: 0.4 },
        { r: 1.55, size: 0.1, color: 0xb9afff, period: 24, dir: -1, phase: 2.2 },
        { r: 2.15, size: 0.095, color: 0xffb37a, period: 38, dir: 1, phase: 4.1 },
        { r: 2.75, size: 0.08, color: 0x7aa2ff, period: 56, dir: -1, phase: 1.1 }
      ];
      planetDefs.forEach(function(d, idx){
        var rm = new T.Mesh(new T.RingGeometry(d.r - 0.004, d.r + 0.004, 64), idx === 2 ? cyanRingMat : ringMat);
        rm.rotation.x = -Math.PI / 2;
        solar.add(rm);
        var orbit = new T.Group();
        var planet = new T.Mesh(new T.SphereGeometry(d.size, 18, 12), new T.MeshStandardMaterial({ color: d.color, metalness: 0.35, roughness: 0.4, emissive: d.color, emissiveIntensity: 0.38, envMapIntensity: 1.1 }));
        planet.position.x = d.r;
        orbit.add(planet);
        solar.add(orbit);
        planets.push({ orbit: orbit, d: d });
      });
      solar.rotation.x = 1.05;
      solar.scale.setScalar(0.62 * (SC / 0.55));
      solar.rotation.z = 0.12;
      scene.add(solar);
      function placeSolar(){
        var b = BB;
        solar.position.set(b.hw * 0.7, -b.hh * 0.66, -0.5);
      }

      var last = performance.now(), raf = 0, live = false;
      var LOOP = 26, ft = 0, fn = 0, dprNow = DPR0, lastDraw = 0, BB = null;
      var up = new T.Vector3(0, 1, 0);
      var tan = new T.Vector3();
      function bounds(){
        var hh = Math.tan(cam.fov * Math.PI / 360) * cam.position.z;
        return { hh: hh, hw: hh * (W / H) };
      }
      function setRocketPose(th){
        var b = BB;
        rocket.position.set(
          Math.cos(th) * b.hw * 0.72,
          -b.hh * 0.05 + Math.sin(th) * b.hh * 0.6,
          1.1 * Math.sin(2 * th)
        );
        tan.set(-Math.sin(th) * b.hw * 0.72, Math.cos(th) * b.hh * 0.6, 2.2 * Math.cos(2 * th)).normalize();
        rocket.quaternion.setFromUnitVectors(up, tan);
      }
      function frame(now){
        if (now - lastDraw < 33) { raf = requestAnimationFrame(frame); return; }
        lastDraw = now;
        var dt = Math.min((now - last) / 1000, 0.05); last = now;
        var th = ((now * 0.001) % LOOP) / LOOP * Math.PI * 2;
        setRocketPose(th);
        for (var i = 0; i < sats.length; i++) {
          var s = sats[i], d = s.d;
          var a = d.phase + ((now * 0.001) / d.period) * Math.PI * 2 * d.dir;
          s.g.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r * Math.cos(d.tilt), Math.sin(a) * d.r * Math.sin(d.tilt) * 0.6);
          s.g.rotation.y += dt * 0.4; s.g.rotation.x += dt * 0.15;
        }
        for (var j = 0; j < planets.length; j++) {
          var pd = planets[j].d;
          planets[j].orbit.rotation.y = pd.phase + ((now * 0.001) / pd.period) * Math.PI * 2 * pd.dir;
        }
        var pulse = 1 + Math.sin(now * 0.0016) * 0.05;
        sunGlow.scale.set(5.6 * pulse, 5.6 * pulse, 1);
        var f = 1 + Math.sin(now * 0.021) * 0.07 + Math.sin(now * 0.047) * 0.04;
        flame.scale.set(1, f, 1); flameCore.scale.set(1, f * 1.05, 1);
        var t0 = performance.now();
        renderer.render(scene, cam);
        ft += performance.now() - t0; fn++;
        if (fn >= 60) {
          if (ft / fn > 22 && dprNow > 1) { dprNow = 1; renderer.setPixelRatio(1); renderer.setSize(W, H); }
          ft = 0; fn = 0;
        }
        if (!live) { live = true; mount.classList.add('is-live'); document.documentElement.classList.add('rocket3d-live'); }
        raf = requestAnimationFrame(frame);
      }
      function onResize(){
        W = Math.max(320, window.innerWidth); H = Math.max(320, window.innerHeight);
        renderer.setSize(W, H);
        cam.aspect = W / H; cam.updateProjectionMatrix();
        BB = bounds();
        placeSolar();
        if (reduced) renderer.render(scene, cam);
      }
      window.addEventListener('resize', onResize);
      BB = bounds();
      placeSolar();
      if (reduced) {
        setRocketPose(0.7);
        for (var k = 0; k < planets.length; k++) planets[k].orbit.rotation.y = planets[k].d.phase;
        renderer.render(scene, cam);
        mount.classList.add('is-live');
        document.documentElement.classList.add('rocket3d-live');
      } else {
        raf = requestAnimationFrame(frame);
        document.addEventListener('visibilitychange', function(){
          if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
          else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
        });
      }
    }).catch(function(){ /* keep the SVG rocket as fallback */ });
  }
  if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 2500 }); else setTimeout(boot, 600);
})();
