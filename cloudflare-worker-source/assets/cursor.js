(function(){
  'use strict';
  if(!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var dot = document.querySelector('.cursor-dot');
  var ring = document.querySelector('.cursor-ring');
  if(!dot || !ring) return;
  document.documentElement.classList.add('has-cursor-fx');
  var mx = -100, my = -100, rx = -100, ry = -100, shown = false, raf = 0;
  var INTERACTIVE = 'a,button,input,textarea,select,label,summary,[role="button"],[data-cursor]';
  function frame(){
    raf = 0;
    rx += (mx - rx) * 0.3;
    ry += (my - ry) * 0.3;
    dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
    ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
    if(shown && (Math.abs(mx - rx) > 0.2 || Math.abs(my - ry) > 0.2)) raf = requestAnimationFrame(frame);
  }
  function schedule(){ if(!raf) raf = requestAnimationFrame(frame); }
  function show(e){
    mx = e.clientX; my = e.clientY;
    if(!shown){
      rx = mx; ry = my; shown = true;
      dot.style.opacity = '1';
      ring.style.opacity = '1';
    }
    schedule();
  }
  function hide(){ shown = false; dot.style.opacity = '0'; ring.style.opacity = '0'; }
  window.addEventListener('pointermove', function(e){ show(e); }, { passive: true });
  document.addEventListener('mouseover', function(e){
    var t = e.target;
    var hit = t && t.closest ? t.closest(INTERACTIVE) : null;
    dot.classList.toggle('is-hover', !!hit);
  ring.classList.toggle('is-hover', !!hit);
  });
  document.addEventListener('mousedown', function(){ dot.classList.add('is-down'); ring.classList.add('is-down'); });
  document.addEventListener('mouseup', function(){ dot.classList.remove('is-down'); ring.classList.remove('is-down'); });
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
})();
