// Reveal whole cards once per page load, keeping the texture layers together.
const remaining=new Set(document.querySelectorAll(
  'main :is(.hero,.model,.motion,.film,.still,.rig-stage,.film-card),'+
  '#maya img:not(.paint,.raw),.about img'
));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const sheet=new Image();
const midpoints=new Map();
let observer;

function finish(work){
  remaining.delete(work);
  observer?.unobserve(work);
  midpoints.delete(work);
  work.removeAttribute('data-sketch');
  work.style.removeProperty('--sketch-time');
  work.style.removeProperty('--sketch-delay');
}

function reveal(cards){
  if(!cards.length)return;
  // Use visual order even when CSS rearranges the gallery on mobile.
  cards.sort(({boundingClientRect:a},{boundingClientRect:b})=>{
    const row=a.top-b.top;
    return Math.abs(row)>4?row:a.left-b.left;
  });
  const now=performance.now();
  // Later rows can arrive while the previous row is still being drawn.
  let next=Math.max(now,...midpoints.values());
  const pageWidth=document.body.clientWidth;
  for(const {target:work,boundingClientRect:box,intersectionRatio} of cards){
    const time=Math.round(Math.min(520,145+375*box.width/pageWidth,Math.max(155,1350/cards.length)));
    const delay=Math.max(next-now,intersectionRatio<.14?50:0);
    work.style.setProperty('--sketch-delay',delay+'ms');
    work.style.setProperty('--sketch-time',time+'ms');
    work.dataset.sketch='down';
    next=now+delay+time/2;
    midpoints.set(work,next);
  }
}

function observeWorks(){
  let lastY=scrollY;
  const watching=new IntersectionObserver(entries=>{
    if(observer!==watching)return;
    const down=scrollY>lastY;
    lastY=scrollY;
    const cards=[];
    for(const entry of entries){
      const {target,isIntersecting,boundingClientRect:box}=entry;
      if(!remaining.has(target))continue;
      // Only hide unseen work below the viewport. The initial screen,
      // anchor landings and work encountered on the way back stay visible.
      if(!isIntersecting&&box.top>=innerHeight&&!midpoints.has(target)){
        target.dataset.sketch='waiting';
      }else if(isIntersecting&&down&&target.dataset.sketch==='waiting'){
        cards.push(entry);
      }else{
        finish(target);
      }
    }
    reveal(cards.filter(({target})=>remaining.has(target)));
  });
  observer=watching;
  remaining.forEach(work=>observer.observe(work));
}

function finishVisible(){
  for(const work of midpoints.keys())finish(work);
}

function setup(){
  observer?.disconnect();
  observer=null;
  finishVisible();
  remaining.forEach(work=>work.removeAttribute('data-sketch'));
  if(reduced.matches||!remaining.size)return;
  sheet.src='sketch.png?v=4';
  // Failed downloads must leave the original works fully visible.
  sheet.decode().then(()=>{
    if(!reduced.matches&&!observer)observeWorks();
  }).catch(()=>{});
}

if('IntersectionObserver' in window&&CSS.supports('mask-image','url("sketch.png")')){
  let previousY=scrollY;
  window.addEventListener('scroll',()=>{
    if(scrollY<previousY)finishVisible();
    previousY=scrollY;
  },{passive:true});
  document.addEventListener('animationend',event=>{
    if(event.animationName==='sketch-in')finish(event.target);
  });
  const showNow=event=>{
    const work=event.target.closest('[data-sketch]');
    if(work)finish(work);
  };
  document.addEventListener('pointerdown',showNow,{capture:true,passive:true});
  document.addEventListener('focusin',showNow);
  reduced.addEventListener('change',setup);
  setup();
}
