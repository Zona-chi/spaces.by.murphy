const projects=[
 {name:'Timber Loft',type:'Residential',alt:'Double-height living room with timber walls and a tall window'},
 {name:'Charcoal Flat',type:'Residential',alt:'Living room with dark media wall and glass display cabinet'},
 {name:'Curio Shop',type:'Retail',alt:'Shop interior with lit display shelving and central counter'},
 {name:'Rhine Hills Villa',type:'Residential',alt:'Living room with pale oak ceiling and corner sofa'},
 {name:'Xianglin Summit',type:'Residential',alt:'Living and dining room with curved coffee table'},
 {name:'Oak Light Home',type:'Residential',alt:'Living room with pale sofa and linen curtains'}
];
const el=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const route=['timber-loft','charcoal-flat','curio-shop','rhine-hills','xianglin-summit','oak-light'];
const idx=i=>String(i+1).padStart(2,'0'), photo=(i,lazy=true)=>`<img src="work/${route[i]}-1.jpg" alt="${projects[i].alt}"${lazy?' loading="lazy"':''}>`;

// Menu: animated open/close; the large index numeral follows the hovered or focused row.
const menu=el('menu'), menuTrack=menu.querySelector('.menu-index-track');
let menuTimer=0;
function closeMenu(animate=true){
 if(!menu.open||menu.classList.contains('closing'))return;
 if(!animate||reduced.matches){menu.close();return;}
 menu.classList.add('closing');
 if(grain){grain.run(.00075,.125,340,()=>menu.close());menuTimer=setTimeout(()=>menu.close(),900);return;}
 menuTimer=setTimeout(()=>menu.close(),460);
}
// The browser may close the dialog itself (e.g. a repeated Escape); always reset the closing state.
menu.addEventListener('close',()=>{clearTimeout(menuTimer);menu.classList.remove('closing');});
el('menu-open').onclick=()=>{clearTimeout(menuTimer);menu.classList.remove('closing');menuTrack?.style.setProperty('--n',0);menu.showModal();};
menu.addEventListener('cancel',e=>{e.preventDefault();closeMenu();});
menu.querySelectorAll('nav a').forEach((a,i)=>{a.onclick=()=>closeMenu(false);const pick=()=>menuTrack?.style.setProperty('--n',i);a.addEventListener('pointerenter',pick);a.addEventListener('focus',pick);});
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.dataset.close==='menu'?closeMenu():el(b.dataset.close).close());
// Menu grain: the menu materialises out of film grain (dense static that dissolves pixel by pixel) and
// dissolves back into it on close. A faint living grain stays on the sheet while it is open.
const grain=(()=>{
 if(reduced.matches)return null;
 const cv=document.createElement('canvas');cv.className='menu-grain';cv.setAttribute('aria-hidden','true');menu.prepend(cv);
 const cx=cv.getContext('2d');const S=1;let raf=0,from=0,to=0,t0=0,dur=0,done=null,lastDraw=0,img=null;
 const size=()=>{cv.width=Math.ceil(innerWidth/S);cv.height=Math.ceil(innerHeight/S);img=cx.createImageData(cv.width,cv.height);};
 const pal=[[0,0,0],[40,40,40],[120,120,120],[200,200,200],[255,255,255]];
 // Fast path: one random per pixel, written as whole 32-bit pixels, so every frame redraws without dropping frames.
 const p32=pal.map(c=>(255<<24|c[2]<<16|c[1]<<8|c[0])>>>0);
 function draw(density){
  const u=new Uint32Array(img.data.buffer),n=p32.length;
  for(let i=0;i<u.length;i++){const r=Math.random();u[i]=r<density?p32[(r/density*n)|0]:0;}
  cx.putImageData(img,0,0);
 }
 function frame(now){
  const k=Math.min(1,(now-t0)/dur), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2, dens=from+(to-from)*e;
  if((k<1||now-lastDraw>240)||(k>=1&&done)){draw(k<1||done?dens:.00075);lastDraw=now;} // slow, filmic flicker // after the transition: slow, faint grain
  if(k>=1&&done){const f=done;done=null;f();}
  raf=menu.open?requestAnimationFrame(frame):0;
 }
 return{run(a,b,ms,cb){size();from=a;to=b;dur=ms;t0=performance.now();done=cb||null;cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);}};
})();
el('menu-open').addEventListener('click',()=>grain?.run(.125,0,420));
// Projects page only: the horizontal gallery.
const rail=el('gallery-rail');
if(rail){
// Projects is always the horizontal photo gallery; older saved list/plan choices are ignored.
let galleryLeft=0;
const galleryKey='murphy.galleryReturn';
const returning=new URLSearchParams(location.search).get('return')==='gallery';
if(returning){
 try{
  const saved=JSON.parse(sessionStorage.getItem(galleryKey));
  if(saved&&Number.isFinite(saved.galleryLeft))galleryLeft=Math.max(0,saved.galleryLeft);
 }catch{}
}
function renderIndex(){
 el('rows').innerHTML=projects.map((p,i)=>`<a class="workrow" href="./projects/${route[i]}.html?from=gallery" data-case="${i}" data-cursor="view" style="--d:${i%3}"><span class="project-number">${idx(i)}</span><span class="thumb">${photo(i)}</span><span class="project-label"><strong>${p.name}</strong><small>${p.type}</small></span></a>`).join('');
 rail.scrollLeft=galleryLeft;requestAnimationFrame(railProgress);
}
function railProgress(){
 const max=rail.scrollWidth-rail.clientWidth, ratio=max>0?rail.scrollLeft/max:0;
 el('archive').style.setProperty('--rail-pos',ratio);
 el('rail-prev').disabled=rail.scrollLeft<2;el('rail-next').disabled=max-rail.scrollLeft<2;
}
// Inertial wheel glide: vertical wheel input sets a target and the rail eases toward it; --vel drives a slight squeeze.
let glideTarget=null, glide=0;
const maxLeft=()=>rail.scrollWidth-rail.clientWidth;
function stopGlide(){cancelAnimationFrame(glide);glide=0;glideTarget=null;rail.classList.remove('gliding');rail.style.setProperty('--vel',0);rail.style.setProperty('--svel',0);}
function glideStep(){
 const d=glideTarget-rail.scrollLeft;
 if(Math.abs(d)<.6){rail.scrollLeft=glideTarget;stopGlide();return;}
 rail.scrollLeft+=d*.1;rail.style.setProperty('--vel',Math.min(Math.abs(d)/1100,1).toFixed(3));rail.style.setProperty('--svel',Math.max(-1,Math.min(1,d/1100)).toFixed(3));
 glide=requestAnimationFrame(glideStep);
}
const step=(d)=>{stopGlide();rail.scrollBy({left:d*Math.max(240,rail.clientWidth*.38),behavior:reduced.matches?'auto':'smooth'});};
el('rail-prev').onclick=()=>step(-1);el('rail-next').onclick=()=>step(1);
rail.addEventListener('scroll',railProgress,{passive:true});addEventListener('resize',railProgress,{passive:true});
rail.addEventListener('wheel',e=>{
 if(e.ctrlKey)return;
 if(Math.abs(e.deltaY)<=Math.abs(e.deltaX)){stopGlide();return;}
 const d=e.deltaY*(e.deltaMode===1?17:e.deltaMode===2?rail.clientWidth:1);
 const from=glideTarget??rail.scrollLeft;
 const rev=d<0&&from>1, fwd=d>0&&from<maxLeft()-1;
 if(!rev&&!fwd)return;
 e.preventDefault();
 if(reduced.matches){rail.scrollLeft+=d;return;}
 glideTarget=Math.max(0,Math.min(maxLeft(),from+d*1.15));
 rail.classList.add('gliding');
 if(!glide)glide=requestAnimationFrame(glideStep);
},{passive:false});
rail.addEventListener('pointerdown',stopGlide,{passive:true});
rail.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}});
el('rows').addEventListener('click',e=>{const row=e.target.closest('[data-case]');if(!row||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;galleryLeft=rail.scrollLeft;try{sessionStorage.setItem(galleryKey,JSON.stringify({galleryLeft}));}catch{}row.querySelector('.thumb').style.viewTransitionName='project-cover';});
renderIndex();
// Reveal each project as it scrolls into view (skipped for reduced motion or without IntersectionObserver).
if(!reduced.matches&&'IntersectionObserver' in window){
 el('archive').classList.add('reveal-ready');
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}}),{threshold:.18});
 el('rows').querySelectorAll('.workrow').forEach(r=>io.observe(r));
}
if(returning)requestAnimationFrame(()=>{el('archive').scrollIntoView({block:'start',behavior:'instant'});});
}
