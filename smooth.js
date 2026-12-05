// Inertial page scrolling for mouse wheels: each wheel notch adds to a target and the page glides toward it,
// so scrolling flows instead of stepping notch by notch. Touch, keyboard, scrollbar dragging and anchor links
// keep the browser's own behaviour; the wheel glide simply picks up from wherever the page is.
(() => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const root = document.documentElement;
 let target = scrollY, current = scrollY, raf = 0;
 const max = () => root.scrollHeight - innerHeight;
 const EASE = .045; // lower = longer glide

 let last = 0;
 function frame(now) {
  // Frame-rate independent: the same glide on 60 Hz and 120 Hz screens.
  const dt = last ? Math.min(now - last, 64) : 16.7; last = now;
  current += (target - current) * (1 - Math.pow(1 - EASE, dt / 16.7));
  if (Math.abs(target - current) < .4) current = target;
  scrollTo(0, current); // instant: CSS smooth-scroll is switched off while gliding
  raf = current === target ? (root.classList.remove('glide'), last = 0) : requestAnimationFrame(frame);
 }
 function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; root.classList.remove('glide'); target = current = scrollY; }

 addEventListener('wheel', e => {
  if (root.classList.contains('is-loading')) { e.preventDefault(); return; } // loading screen holds the page still
  if (reduced.matches || e.defaultPrevented || e.ctrlKey) return;        // zoom, or the gallery rail took it
  if (document.querySelector('dialog[open]')) return;                     // menu open: page is locked
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;                    // sideways gestures stay native
  // Let inner scrollable areas (other than the page) scroll themselves.
  for (let el = e.target; el && el !== document.body && el !== root; el = el.parentElement) {
   if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) return;
  }
  e.preventDefault();
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
  if (!raf) { target = current = scrollY; }
  target = Math.max(0, Math.min(max(), target + e.deltaY * unit));
  root.classList.add('glide');
  if (!raf) raf = requestAnimationFrame(frame);
 }, {passive: false});

 // Any scroll we did not cause (keys, scrollbar, anchors, touch) cancels the glide and resyncs.
 addEventListener('scroll', () => { if (Math.abs(scrollY - current) < 2) return; if (raf) stop(); else target = current = scrollY; }, {passive: true});
 ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { if (raf) stop(); }, {passive: true}));
 addEventListener('resize', () => { target = Math.min(target, max()); }, {passive: true});
})();
