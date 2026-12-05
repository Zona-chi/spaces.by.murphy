// Trailing ring cursor for mouse users. The native cursor stays; this ring only adds feedback.
// Modes: data-cursor="view" (fills, reads VIEW), "ring" (opens wider), any other link/button = small dot.
(() => {
 const fine = matchMedia('(hover:hover) and (pointer:fine)'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
 if (!fine.matches) return;
 const c = document.createElement('div');
 c.className = 'cursor'; c.setAttribute('aria-hidden', 'true');
 c.innerHTML = '<span class="cursor-ring"></span><span class="cursor-label">VIEW</span>';
 document.body.append(c);
 let x = 0, y = 0, tx = 0, ty = 0, raf = 0, shown = false;
 const loop = () => {
  const k = reduced.matches ? 1 : .2;
  x += (tx - x) * k; y += (ty - y) * k;
  c.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
  raf = Math.abs(tx - x) + Math.abs(ty - y) > .15 ? requestAnimationFrame(loop) : 0;
 };
 const modeFor = t => {
  const hit = t && t.closest ? t.closest('[data-cursor],a[href],button,[role="button"],summary,label') : null;
  return hit ? (hit.dataset.cursor || 'link') : '';
 };
 addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  tx = e.clientX; ty = e.clientY;
  if (!shown) { x = tx; y = ty; shown = true; c.classList.add('on'); }
  const m = modeFor(e.target); if (c.dataset.mode !== m) c.dataset.mode = m;
  if (!raf) raf = requestAnimationFrame(loop);
 }, {passive: true});
 addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') c.classList.add('down'); }, {passive: true});
 addEventListener('pointerup', () => c.classList.remove('down'), {passive: true});
 document.documentElement.addEventListener('mouseleave', () => { c.classList.remove('on'); shown = false; });
 // A modal dialog sits in the top layer, so the ring has to live inside it while it is open.
 // Watches the whole page so dialogs added later (the image lightbox) are covered too.
 new MutationObserver(rs => rs.forEach(r => {
  const d = r.target; if (d.tagName !== 'DIALOG') return;
  (d.open ? d : document.body).append(c); c.dataset.mode = '';
 })).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['open']});
})();
