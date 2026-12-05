const detail=document.querySelector('.project-detail'), view=detail.querySelector('.detail-visual'), media=detail.querySelector('.detail-image'), plan=detail.querySelector('.detail-plan'), controls=[...detail.querySelectorAll('[data-view]')];
for(const control of controls)control.onclick=()=>{const showPlan=control.dataset.view==='plan';media.hidden=showPlan;plan.hidden=!showPlan;controls.forEach(b=>b.setAttribute('aria-pressed',String(b===control)));};
// Hero unmasks on load; renderings rise in as they scroll into view (not for reduced motion).
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){
 detail.classList.add('reveal-ready');
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}}),{threshold:.12});
 detail.querySelectorAll('.detail-gallery figure').forEach(f=>io.observe(f));
}
// Lightbox: every rendering on the page opens full screen; arrows, keys and swipes move between them.
(()=>{
 const imgs=[...detail.querySelectorAll('.detail-image, .detail-gallery img')];
 if(!imgs.length)return;
 const S=window.murphySound;
 const box=document.createElement('dialog');box.className='lightbox';box.setAttribute('aria-label','Image viewer');
 box.innerHTML='<figure class="lb-stage"><img class="lb-img" alt=""><figcaption class="lb-cap"><span class="lb-count"></span><span class="lb-alt"></span></figcaption></figure>'+
  '<button type="button" class="lb-btn lb-prev" aria-label="Previous image"><span aria-hidden="true">←</span></button>'+
  '<button type="button" class="lb-btn lb-next" aria-label="Next image"><span aria-hidden="true">→</span></button>'+
  '<button type="button" class="lb-close" aria-label="Close image viewer">Close <span aria-hidden="true">×</span></button>';
 document.body.append(box);
 const big=box.querySelector('.lb-img'),count=box.querySelector('.lb-count'),alt=box.querySelector('.lb-alt');
 let i=0,opener=null;
 const pad=n=>String(n).padStart(2,'0');
 function show(n,dir=0){
  i=(n+imgs.length)%imgs.length;const src=imgs[i];
  box.dataset.dir=dir>0?'next':dir<0?'prev':'';
  big.classList.remove('lb-in');void big.offsetWidth;
  big.src=src.currentSrc||src.src;big.alt=src.alt;
  big.classList.add('lb-in');
  count.textContent=`${pad(i+1)} / ${pad(imgs.length)}`;alt.textContent=src.alt;
  // Warm the neighbours so switching is instant.
  [i+1,i-1].forEach(k=>{const im=new Image();im.src=imgs[(k+imgs.length)%imgs.length].src;});
 }
 function open(n,from){opener=from;show(n);box.showModal();document.documentElement.classList.add('lb-open');}
 function close(){box.close();}
 box.addEventListener('close',()=>{document.documentElement.classList.remove('lb-open');opener?.focus({preventScroll:true});});
 const go=d=>{show(i+d,d);S?.play('step',i);};
 imgs.forEach((im,n)=>{
  im.dataset.cursor='view';im.tabIndex=0;im.setAttribute('role','button');
  im.setAttribute('aria-label',`Enlarge image ${n+1} of ${imgs.length}: ${im.alt}`);
  im.addEventListener('click',()=>open(n,im));
  im.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(n,im);}});
 });
 box.querySelector('.lb-prev').onclick=()=>go(-1);
 box.querySelector('.lb-next').onclick=()=>go(1);
 box.querySelector('.lb-close').onclick=close;
 box.addEventListener('click',e=>{if(e.target===box||e.target.classList.contains('lb-stage'))close();});
 box.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(1);}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1);}});
 // Wheel inside the viewer flips images (one per gesture) instead of scrolling the page behind.
 let wheelLock=0;
 box.addEventListener('wheel',e=>{e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(Math.abs(d)<8||performance.now()<wheelLock)return;wheelLock=performance.now()+450;go(d>0?1:-1);},{passive:false});
 // Swipe on touch screens.
 let sx=null,sy=0;
 box.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});
 box.addEventListener('touchend',e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))go(dx<0?1:-1);},{passive:true});
})();
if(new URLSearchParams(location.search).get('from')==='gallery'){
 for(const link of document.querySelectorAll('a[href="../projects.html"]'))link.href='../projects.html?return=gallery#archive';
 const next=document.querySelector('.detail-next a:last-child');
 if(next){const target=new URL(next.href);target.searchParams.set('from','gallery');next.href=target.href;}
}
