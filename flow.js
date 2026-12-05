// Flow layer shared by every page:
//  1. Section joins: each [data-flow] section gets --a (arriving, 0..1) and --l (leaving, 0..1) so one section
//     dissolves into the next instead of butting up against it.
//  2. Parallax: [data-speed] elements drift against the scroll by a fraction of the viewport height.
//  3. The "scale rule" scrollbar: the native bar is replaced (mouse/trackpad screens only) by an architect's
//     ruler on the right edge, with a level marker, a running 000–100 reading and a mark for each section.
(() => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const fine = matchMedia('(hover:hover) and (pointer:fine)');
 const root = document.documentElement;
 const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
 const flows = [...document.querySelectorAll('[data-flow]')];
 const movers = [...document.querySelectorAll('[data-speed]')].map(el => ({el, k: parseFloat(el.dataset.speed) || 0}));
 const labelled = [...document.querySelectorAll('[data-label]')];
 let raf = 0, vh = innerHeight;

 // Reads first, writes after: measuring between style writes would force a layout per element on every frame,
 // which is what made scrolling stutter on phones. Unchanged values are not written again.
 const set = (el, name, v) => { const k = '_' + name; if (el[k] !== v) { el[k] = v; el.style.setProperty(name, v); } };
 function update() {
  raf = 0; vh = innerHeight;
  const still = reduced.matches, writes = [];
  for (const s of flows) {
   const r = s.getBoundingClientRect();
   if (r.bottom < -vh * .5 || r.top > vh * 1.5) continue;
   const a = still ? 1 : clamp((vh - r.top) / (vh * .8));
   const l = still ? 0 : clamp((vh * .92 - r.bottom) / (vh * .8));
   writes.push([s, '--a', a.toFixed(3)], [s, '--l', l.toFixed(3)]);
  }
  for (const m of movers) {
   if (still) { if (m.py) { m.py = 0; m.el.style.removeProperty('--py'); m.el['_--py'] = undefined; } continue; }
   const r = m.el.getBoundingClientRect();
   if (r.bottom < -vh || r.top > vh * 2) continue;
   const rel = (r.top - (m.py || 0) + r.height / 2 - vh / 2) / vh; // untranslated position: -1 above .. +1 below
   m.py = Math.round(rel * m.k * vh);
   writes.push([m.el, '--py', m.py + 'px']);
  }
  for (const [el, n, v] of writes) set(el, n, v);
  ruler?.update();
 }
 const request = () => { if (!raf) raf = requestAnimationFrame(update); };
 addEventListener('scroll', request, {passive: true});
 addEventListener('resize', () => { ruler?.layout(); request(); }, {passive: true});
 reduced.addEventListener?.('change', request);
 addEventListener('load', () => { ruler?.layout(); request(); });

 /* ---------- Scale-rule scrollbar ---------- */
 let ruler = null;
 if (fine.matches) {
  root.classList.add('has-ruler');
  const bar = document.createElement('div');
  bar.className = 'ruler'; bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<div class="ruler-track"><div class="ruler-fill"></div></div><div class="ruler-marks"></div><div class="ruler-thumb"><span class="ruler-level"></span></div>';
  document.body.append(bar);
  const track = bar.querySelector('.ruler-track'), marks = bar.querySelector('.ruler-marks'), thumb = bar.querySelector('.ruler-thumb');
  const max = () => Math.max(1, root.scrollHeight - innerHeight);
  let points = [], idle = 0;
  const layout = () => {
   const m = max();
   points = labelled.map(s => ({s, at: clamp((s.getBoundingClientRect().top + scrollY) / m), label: s.dataset.label}));
   marks.innerHTML = points.map((p, i) => `<button type="button" tabindex="-1" style="--at:${p.at}" data-i="${i}" aria-label="${p.label}"></button>`).join('');
  };
  const update = () => {
   const p = clamp(scrollY / max());
   bar.style.setProperty('--sp', p.toFixed(4));
   bar.classList.add('active'); clearTimeout(idle); idle = setTimeout(() => bar.classList.remove('active'), 1300);
  };
  // Drag the marker or press anywhere on the rule to travel there.
  let drag = false, grab = 0;
  const toY = y => { const r = track.getBoundingClientRect(); scrollTo({top: clamp((y - r.top) / r.height) * max(), behavior: 'instant'}); };
  thumb.addEventListener('pointerdown', e => { drag = true; grab = e.clientY - thumb.getBoundingClientRect().top - thumb.offsetHeight / 2; thumb.setPointerCapture(e.pointerId); bar.classList.add('dragging'); e.preventDefault(); });
  thumb.addEventListener('pointermove', e => { if (drag) toY(e.clientY - grab); });
  const end = () => { drag = false; bar.classList.remove('dragging'); };
  thumb.addEventListener('pointerup', end); thumb.addEventListener('pointercancel', end);
  track.addEventListener('pointerdown', e => { scrollTo({top: clamp((e.clientY - track.getBoundingClientRect().top) / track.offsetHeight) * max(), behavior: reduced.matches ? 'instant' : 'smooth'}); });
  marks.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const p = points[+b.dataset.i]; p.s.scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth', block: 'start'}); });
  ruler = {layout, update};
  layout();
  // Long pages settle late (images, pinned scenes); re-measure once things have loaded.
  addEventListener('murphy:loaded', () => { layout(); update(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { layout(); }).observe(document.body);
 }
 /* ---------- Home project index: a preview print follows the pointer over the list ---------- */
 const list = document.querySelector('.index-list'), prev = document.querySelector('.index-preview');
 if (list && prev && fine.matches) {
  const img = prev.querySelector('img');
  let px = 0, py = 0, tx = 0, ty = 0, pr = 0, on = false;
  const loop = () => {
   const k = reduced.matches ? 1 : .14;
   px += (tx - px) * k; py += (ty - py) * k;
   prev.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) rotate(${((tx - px) * .03).toFixed(2)}deg)`;
   pr = (on || Math.abs(tx - px) + Math.abs(ty - py) > .3) ? requestAnimationFrame(loop) : 0;
  };
  list.addEventListener('pointermove', e => {
   if (e.pointerType !== 'mouse') return;
   tx = e.clientX; ty = e.clientY;
   if (!on) { if (!prev.classList.contains('show')) { px = tx; py = ty; } on = true; }
   if (!pr) pr = requestAnimationFrame(loop);
  }, {passive: true});
  list.addEventListener('pointerover', e => {
   const a = e.target.closest('a[data-preview]'); if (!a) return;
   if (!img.src.endsWith(a.dataset.preview)) { img.src = a.dataset.preview; prev.classList.remove('swap'); void prev.offsetWidth; prev.classList.add('swap'); }
   prev.classList.add('show');
  });
  list.addEventListener('pointerleave', () => { prev.classList.remove('show'); on = false; });
 }
 update();
})();
