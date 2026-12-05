// Drives the home-page scroll scenes: writes --p per pinned scene. In scene 01 it also unfolds the paper field
// (--e), moves the camera through it (--fly), keeps the folded stack slowly spinning (--spin), ticks a timber
// "ratchet" as each print lands, and tells the sound engine which scene is in view.
(() => {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const fine = matchMedia('(hover:hover) and (pointer:fine)');
 const S = window.murphySound;
 const scenes = [...document.querySelectorAll('.scene')];
 const field = document.querySelector('.scene-field'), fieldPin = field?.querySelector('.scene-pin'), papers = field ? [...field.querySelectorAll('.paper')] : [];
 const delays = papers.map(p => parseFloat(p.style.getPropertyValue('--d')) || 0);
 const num = document.querySelector('.scene-num');
 const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
 let raf = 0, landed = -1, E = 0, fieldNear = false;

 function update() {
  raf = 0;
  if (reduced.matches) return;
  const vh = innerHeight;
  // Hand-over from the opening: the field section overlaps the end of the opening, so while it approaches, its
  // pinned stage is held in place (--lift) and fades in (--fin) exactly where the opening's prints collapse.
  if (field && fieldPin) {
   const r = field.getBoundingClientRect(), pinTop = parseFloat(getComputedStyle(fieldPin).top) || 0;
   const lift = Math.max(0, r.top - pinTop), fin = clamp(1 - lift / (fieldPin.offsetHeight * .15));
   field.style.setProperty('--lift', Math.min(lift, vh * 2).toFixed(1) + 'px');
   field.style.setProperty('--fin', fin.toFixed(3));
   field.classList.toggle('dormant', fin <= 0);
  }
  for (const s of scenes) {
   const r = s.getBoundingClientRect(), run = Math.max(1, s.offsetHeight - vh);
   if (r.bottom < -vh || r.top > vh * 2) { if (s === field) fieldNear = false; continue; }
   const p = clamp(-r.top / run);
   s.style.setProperty('--p', p.toFixed(4));
   if (s === field) {
    fieldNear = true;
    // 0–.08 folded stack, .08–.5 unfold, a short hold, then .56–.86 every print scatters outward past the edges
    // of the frame so the project list can rise into an empty stage.
    E = clamp((p - .08) / .42);
    const sp = clamp((p - .56) / .3), S2 = sp * sp * (3 - 2 * sp);
    s.style.setProperty('--e', E.toFixed(4));
    s.style.setProperty('--s', S2.toFixed(4));
    s.style.setProperty('--fly', clamp((p - .3) / .56).toFixed(4));
    s.classList.toggle('live', E > .92 && S2 < .04);
    const n = delays.filter(d => E >= d + .7).length; // prints fully landed
    if (n !== landed) {
     if (landed !== -1 && n > landed && r.top < 0 && r.bottom > vh) S?.play('ratchet', n);
     landed = n; if (num) num.textContent = String(n).padStart(2, '0');
    }
    spinStart();
   }
  }
 }
 const request = () => { if (!raf) raf = requestAnimationFrame(update); };
 addEventListener('scroll', request, {passive: true}); addEventListener('resize', request, {passive: true});
 reduced.addEventListener?.('change', () => {
  if (reduced.matches) scenes.forEach(s => { ['--p', '--e', '--fly', '--spin', '--lift', '--fin'].forEach(v => s.style.removeProperty(v)); s.classList.remove('dormant'); });
  request();
 });

 // The folded stack turns slowly on its own; the spin fades out as the prints open, and a gentle sway takes over.
 let spin = 0, spinRaf = 0, lastT = 0;
 function spinFrame(t) {
  const dt = lastT ? Math.min(t - lastT, 64) : 16; lastT = t;
  spin = (spin + dt * .024 * (1 - E) * (1 - E)) % 360;
  field.style.setProperty('--spin', (spin * (1 - E)).toFixed(2) + 'deg');
  // Once open, the whole field keeps breathing on its own: a slow sway even when the page is still.
  const s = t / 1000, sw = fine.matches ? E : 0;
  field.style.setProperty('--swx', (Math.sin(s * .21) * 3.2 * sw).toFixed(3) + 'deg');
  field.style.setProperty('--swy', (Math.sin(s * .16 + 1.3) * 4.5 * sw).toFixed(3) + 'deg');
  field.style.setProperty('--swz', (Math.sin(s * .11 + .4) * 1.6 * sw).toFixed(3) + 'deg');
  // Phones keep only the folded spin: re-styling the whole 3D field every frame is too heavy for them.
  spinRaf = (fieldNear && !document.hidden && !reduced.matches && (E < 1 || fine.matches)) ? requestAnimationFrame(spinFrame) : (lastT = 0, 0);
 }
 function spinStart() { if (field && !spinRaf) spinRaf = requestAnimationFrame(spinFrame); }
 update();

 // Which scene owns the middle of the screen: drives the pad chord and the up/down transition sound.
 const order = [...document.querySelectorAll('[data-scene]')];
 let current = null, lastY = scrollY;
 if ('IntersectionObserver' in window && order.length) {
  const io = new IntersectionObserver(es => {
   es.forEach(e => {
    if (!e.isIntersecting) return;
    const name = e.target.dataset.scene; if (name === current) return;
    const down = scrollY >= lastY; lastY = scrollY;
    if (current !== null) S?.play(down ? 'up' : 'down');
    current = name; S?.setScene(name);
   });
  }, {rootMargin: '-49% 0px -49% 0px'});
  order.forEach(el => io.observe(el));
 }
})();
