// Murphy playful layer: scroll-velocity skew, a scroll progress line, text scramble, magnetic buttons,
// 3D tilt on gallery images and optional synthesized sound (off by default, remembered per browser).
(() => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const fine = matchMedia('(hover:hover) and (pointer:fine)');
 const root = document.documentElement;
 const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

 /* ---------- Sound (engine in sound.js) ---------- */
 const S = window.murphySound || {play() {}, set() {}, isOn: () => false, onChange() {}, setScene() {}};
 const play = (n, i) => S.play(n, i);

 // Toggle button in the header (inserted before the menu / back control).
 const tools = document.querySelector('.head .menu-open, .head .detail-back');
 let toggle = null;
 if (tools) {
  toggle = document.createElement('button');
  toggle.type = 'button'; toggle.className = 'sound-toggle'; toggle.dataset.magnetic = '';
  toggle.innerHTML = '<span class="sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sound-text">Sound</span>';
  const sync = on => { toggle.setAttribute('aria-pressed', String(on)); toggle.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); toggle.classList.toggle('on', on); };
  sync(S.isOn()); S.onChange(sync);
  toggle.addEventListener('click', () => S.set(!S.isOn()));
  const wrap = document.createElement('div'); wrap.className = 'head-tools';
  tools.replaceWith(wrap); wrap.append(toggle, tools);
  // One-time, non-blocking invitation on the home page (only if the visitor has never chosen).
  let asked = null; try { asked = localStorage.getItem('murphy.sound'); } catch {}
  if (asked === null && document.getElementById('work')) {
   const pill = document.createElement('div'); pill.className = 'sound-invite'; pill.setAttribute('role', 'region'); pill.setAttribute('aria-label', 'Sound');
   pill.innerHTML = '<p>This site has a quiet soundtrack of timber, glass and room tone.</p><button type="button" data-yes>Turn sound on</button><button type="button" data-no>Not now</button>';
   const done = v => { S.set(v); pill.classList.remove('show'); setTimeout(() => pill.remove(), 500); };
   pill.querySelector('[data-yes]').onclick = () => done(true);
   pill.querySelector('[data-no]').onclick = () => done(false);
   document.body.append(pill);
   const showPill = () => setTimeout(() => pill.classList.add('show'), 1200);
   if (root.classList.contains('is-loading')) addEventListener('murphy:loaded', showPill, {once: true}); else showPill();
  }
 }
 // Interaction sounds.
 let hoverEl = null;
 document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const t = e.target.closest('a[href],button,[data-cursor]');
  if (t && t !== hoverEl && t !== toggle) play('hover');
  hoverEl = t;
 }, {passive: true});
 document.addEventListener('pointerdown', e => { if (e.target.closest('a[href],button') && e.target.closest('button') !== toggle) play('click'); }, {passive: true});
 document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('a[href],button') && e.target !== toggle) play('click'); });
 new MutationObserver(rs => rs.forEach(r => { if (r.target.tagName === 'DIALOG') play(r.target.open ? 'open' : 'close'); })).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['open']});
 const stage = document.getElementById('story-stage');
 if (stage) { let last = stage.dataset.slide; new MutationObserver(() => { if (stage.dataset.slide !== last) { last = stage.dataset.slide; play('step', +last); } }).observe(stage, {attributes: true, attributeFilter: ['data-slide']}); }

 /* ---------- Text scramble ---------- */
 const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·+';
 const running = new WeakMap();
 function scramble(el, text, dur = 620) {
  if (!el) return;
  cancelAnimationFrame(running.get(el) || 0);
  if (reduced.matches) { el.textContent = text; return; }
  const from = el.textContent, len = Math.max(from.length, text.length), t0 = performance.now();
  const frame = now => {
   const p = clamp((now - t0) / dur, 0, 1); let out = '';
   for (let i = 0; i < len; i++) {
    const settle = (i / len) * .7 + .3; // left to right
    const ch = text[i] || '';
    if (p >= settle || ch === ' ') out += ch;
    else out += p > settle - .45 ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : (from[i] || '');
   }
   el.textContent = out; play('tick');
   if (p < 1) running.set(el, requestAnimationFrame(frame)); else { el.textContent = text; running.delete(el); }
  };
  running.set(el, requestAnimationFrame(frame));
 }
 window.murphyScramble = scramble;
 // Overlines and small labels decode once as they scroll into view.
 if (!reduced.matches && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(x => {
   if (!x.isIntersecting) return; io.unobserve(x.target);
   const txt = x.target.dataset.text || x.target.textContent; x.target.dataset.text = txt;
   x.target.textContent = txt.replace(/[^\s]/g, ' '); scramble(x.target, txt, 900);
  }), {threshold: .6});
  document.querySelectorAll('.overline:not(.menu-note), .detail-note, .gallery-hint').forEach(el => { if (el.children.length === 0) io.observe(el); });
 }
 // Gallery: the index label decodes into the hovered project's number, name and type.
 const label = document.querySelector('.gallery-head .overline'), rows = document.getElementById('rows');
 if (label && rows) {
  const base = label.textContent; let cur = null;
  const set = row => {
   if (row === cur) return; cur = row;
   const name = row ? row.querySelector('strong')?.textContent : '', type = row ? row.querySelector('small')?.textContent : '', num = row ? row.querySelector('.project-number')?.textContent : '';
   scramble(label, row ? `${num} / ${name} / ${type}`.toUpperCase() : (label.dataset.text || base), 520);
  };
  rows.addEventListener('pointerover', e => set(e.target.closest('.workrow')));
  rows.addEventListener('pointerleave', () => set(null));
  rows.addEventListener('focusin', e => set(e.target.closest('.workrow')));
  rows.addEventListener('focusout', e => { if (!rows.contains(e.relatedTarget)) set(null); });
 }

 /* ---------- Scroll velocity skew + progress ---------- */
 const bar = document.createElement('span'); bar.className = 'fx-progress'; bar.setAttribute('aria-hidden', 'true');
 document.querySelector('.head')?.append(bar);
 let lastY = scrollY, lastT = performance.now(), vel = 0, skew = 0, raf = 0;
 // The skew is written onto the few headings that use it, not onto <html>: a custom property on the root would make
 // the browser re-style the entire page on every scroll frame.
 const skewed = [...document.querySelectorAll('.story-typography, .gallery-head h2, .about h2')];
 const setSkew = v => skewed.forEach(el => el.style.setProperty('--skew', v));
 const progress = () => { const max = root.scrollHeight - innerHeight; bar.style.setProperty('--fx-p', max > 0 ? (scrollY / max).toFixed(4) : 0); };
 function settle() {
  vel *= .86; skew += (clamp(-vel * 5.5, -11, 11) - skew) * .2;
  setSkew(skew.toFixed(2) + 'deg');
  raf = Math.abs(skew) > .02 || Math.abs(vel) > .01 ? requestAnimationFrame(settle) : (setSkew('0deg'), 0);
 }
 addEventListener('scroll', () => {
  progress();
  if (reduced.matches || !fine.matches) return; // skew is a mouse/trackpad nicety; phones skip it
  // After an idle pause the first event would read as near-zero speed, so cap the time step.
  const now = performance.now(), dt = clamp(now - lastT, 16, 60);
  vel = vel * .5 + ((scrollY - lastY) / dt) * .5; lastY = scrollY; lastT = now;
  if (!raf) raf = requestAnimationFrame(settle);
 }, {passive: true});
 addEventListener('resize', progress, {passive: true}); progress();

 /* ---------- Magnetic buttons + gallery tilt (mouse only) ---------- */
 if (fine.matches && !reduced.matches) {
  const magnets = () => document.querySelectorAll('[data-magnetic], .menu-open, .rail-nav button, .project-open, .story-foot a, .detail-back, .menu-close');
  document.addEventListener('pointermove', e => {
   if (e.pointerType !== 'mouse') return;
   magnets().forEach(m => {
    const r = m.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy;
    const reach = Math.max(r.width, r.height) * .5 + 46, dist = Math.hypot(dx, dy);
    if (dist < reach) { const k = (1 - dist / reach) * .45; m.style.translate = `${(dx * k).toFixed(1)}px ${(dy * k).toFixed(1)}px`; m.classList.add('fx-pull'); }
    else if (m.classList.contains('fx-pull')) { m.style.translate = ''; m.classList.remove('fx-pull'); }
   });
  }, {passive: true});
  if (rows) {
   rows.addEventListener('pointermove', e => {
    const row = e.target.closest('.workrow'); if (!row) return;
    const th = row.querySelector('.thumb'), r = th.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    th.style.rotate = `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * 14).toFixed(2)}deg`;
    th.style.setProperty('--gx', (x + .5) * 100 + '%'); th.style.setProperty('--gy', (y + .5) * 100 + '%');
   }, {passive: true});
   rows.addEventListener('pointerout', e => { const row = e.target.closest('.workrow'); if (row && !row.contains(e.relatedTarget)) row.querySelector('.thumb').style.rotate = ''; });
  }
 }
})();
