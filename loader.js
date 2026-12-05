// Loading screen: the Murphy wordmark is drawn stroke by stroke as the page's images arrive, a counter runs to 100,
// then the black sheet lifts away. Shown on every page load (shorter after the first). Placed first in <body>, not deferred.
(() => {
 const d = document.documentElement;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
 let seen = false; try { seen = sessionStorage.getItem('murphy.loaded') === '1'; } catch {}
 try { sessionStorage.setItem('murphy.loaded', '1'); } catch {}

 d.classList.add('is-loading');
 const paths = ['M12 100V69C12 58 20 49 30 49C41 49 49 58 49 69V100', 'M49 69C49 58 57 49 67 49C78 49 86 58 86 69V100',
  'M105 50V75C105 89 116 101 131 101C146 101 157 89 157 75V50', 'M179 100V73C179 59 188 49 201 49H210',
  'M233 78V123', 'M233 76C233 61 245 49 260 49C275 49 287 61 287 76C287 91 275 103 260 103C245 103 233 91 233 76Z',
  'M309 100V21', 'M309 74C309 59 320 49 335 49C350 49 361 60 361 74V100', 'M384 51L408 94', 'M434 51L405 113C400 123 393 128 382 128C374 128 369 125 365 120'];
 const el = document.createElement('div');
 el.className = 'loader'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Loading');
 el.innerHTML = `<svg class="loader-logo" viewBox="0 0 450 143" aria-hidden="true"><g fill="none" stroke="#E8C89E" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round">${paths.map((p, i) => `<path d="${p}" pathLength="1"/>`).join('')}</g></svg>
<div class="loader-foot" aria-hidden="true"><span class="loader-line"><i></i></span><span class="loader-count">000</span></div>`;
 document.body.prepend(el);
 const count = el.querySelector('.loader-count'), strokes = [...el.querySelectorAll('path')];

 // Full length on the first page of a visit, a shorter pass on every page after that.
 const t0 = performance.now(), MIN = reduced ? 300 : (seen ? 1600 : 2400), MAX = 7000;
 let target = .08, shown = 0, loaded = false, done = false;
 // Progress follows the images the first screen needs; the window load event closes the gap.
 const track = () => {
  const imgs = [...document.images].filter(i => i.loading !== 'lazy' && !el.contains(i));
  if (!imgs.length) return;
  let ok = imgs.filter(i => i.complete).length;
  const bump = () => { ok++; target = Math.max(target, .1 + .8 * ok / imgs.length); };
  imgs.forEach(i => { if (!i.complete) { i.addEventListener('load', bump, {once: true}); i.addEventListener('error', bump, {once: true}); } });
  target = Math.max(target, .1 + .8 * ok / imgs.length);
 };
 document.addEventListener('DOMContentLoaded', track, {once: true});
 addEventListener('load', () => { loaded = true; }, {once: true});

 function tick(now) {
  const age = now - t0;
  const goal = (loaded || age > MAX) ? 1 : Math.min(target, .1 + .85 * age / MIN, .94);
  shown += (goal - shown) * (reduced ? 1 : .07);
  if (goal === 1 && 1 - shown < .004) shown = 1;
  el.style.setProperty('--lp', shown.toFixed(4));
  // Each stroke draws in turn, overlapping its neighbours, so the wordmark writes itself left to right.
  strokes.forEach((s, i) => { s.style.strokeDashoffset = (1 - Math.max(0, Math.min(1, (shown - i / strokes.length * .8) * 4.5))).toFixed(3); });
  count.textContent = String(Math.round(shown * 100)).padStart(3, '0');
  if (shown === 1 && age >= MIN) return finish();
  requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
 // Never trap the page: if frames are throttled (background tab), finish on a timer.
 setTimeout(() => { if (!done) finish(); }, MAX + 1500);

 function finish() {
  if (done) return; done = true;
  el.classList.add('done');
  d.classList.remove('is-loading'); d.classList.add('is-loaded');
  dispatchEvent(new Event('murphy:loaded'));
  setTimeout(() => el.remove(), reduced ? 400 : 1400);
 }
})();
