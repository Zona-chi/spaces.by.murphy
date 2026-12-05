(() => {
 const story=document.getElementById('work'), stage=document.getElementById('story-stage'), frame=document.getElementById('story-frame'), project=document.getElementById('project');
 const imgs=[...frame.querySelectorAll('.story-image')], caption=document.getElementById('story-caption');
 const descriptions=['Timber Loft','Charcoal Flat','Curio Shop'], words=['Timber Loft','Charcoal','Curio Shop'], routes=['timber-loft','charcoal-flat','curio-shop'], covers=routes.map(r=>'work/'+r+'-1.jpg'), title=document.getElementById('hero-title'), flanks=[...stage.querySelectorAll('.collage-side img')], reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let active=-1, raf=0, minW=190,minH=300;
 const limit=(n,min=0,max=1)=>Math.max(min,Math.min(n,max));
 const runway=()=>Math.max(1,story.offsetHeight-stage.offsetHeight);
 const readSize=()=>{
  const tmp=document.createElement('span');
  tmp.style.cssText='position:absolute;visibility:hidden;pointer-events:none;width:var(--fw);height:var(--fh)';
  stage.append(tmp); minW=tmp.offsetWidth; minH=tmp.offsetHeight; tmp.remove();
 };
 function select(i){
  if(i===active)return; active=i;
  stage.dataset.slide=i;frame.setAttribute('aria-label','View project: '+descriptions[i]);frame.href='./projects/'+routes[i]+'.html';title.textContent=words[i];title.classList.remove('story-title-in');void title.offsetWidth;title.classList.add('story-title-in');flanks[0].src=covers[(i+2)%3];flanks[1].src=covers[(i+1)%3];imgs.forEach((im,j)=>im.classList.toggle('shown',i===j));
  if(caption)caption.textContent=descriptions[i].toUpperCase();
 }
 function update(){
  raf=0;
  const p=limit((stage.offsetTop-story.offsetTop)/runway());
  if(!reduced.matches)select(p<.21?0:p<.46?1:2);
  // End of the opening: the three prints gather and shrink into a small stack in the centre, which hands over
  // to the spinning paper stack of the next scene (it fades in at the same spot as this one fades out).
  const t=reduced.matches?0:limit((p-.58)/.32), e=t*t*(3-2*t), gone=reduced.matches?0:limit((p-.9)/.1);
  stage.style.setProperty('--exp',e); stage.style.setProperty('--col',e); stage.style.setProperty('--gone',gone);
  const drift=reduced.matches?0:Math.sin(p*Math.PI*4.4)*(1-e);stage.style.setProperty('--drift',drift*14+'px');stage.style.setProperty('--drift-r',drift*4+'deg');
  const endW=Math.max(52,stage.clientWidth*.055), endH=endW*1.33;
  frame.style.width=(minW+(endW-minW)*e)+'px';
  frame.style.height=(minH+(endH-minH)*e)+'px';
  stage.classList.toggle('expanding',t>0);
  stage.classList.toggle('end-transition',e>.78);
  stage.dataset.progress=p.toFixed(3);
 }
 function request(){if(!raf)raf=requestAnimationFrame(update);}
 frame.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||reduced.matches)return;
  const a=frame.getBoundingClientRect(), x=limit((e.clientX-a.left)/a.width),y=limit((e.clientY-a.top)/a.height);
  stage.style.setProperty('--cursor-x',x*100+'%');stage.style.setProperty('--cursor-y',y*100+'%');
  stage.style.setProperty('--fx',(x-.5)*-13+'px');stage.style.setProperty('--fy',(y-.5)*-13+'px');
 },{passive:true});
 frame.addEventListener('click',()=>{frame.style.viewTransitionName='project-cover';});
 addEventListener('scroll',request,{passive:true});addEventListener('resize',()=>{readSize();request();},{passive:true});
 reduced.addEventListener('change',()=>{readSize();request();});
 readSize();select(0);update();
})();
