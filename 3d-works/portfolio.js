import {clips} from './cast/clips.js?v=4';

const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const two=n=>String(n).padStart(2,'0');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');

function control(parent,label,symbol,fn,cls=''){
  const b=document.createElement('button');
  b.type='button';b.className='circle '+cls;
  b.setAttribute('aria-label',label);b.innerHTML=icon(symbol);
  b.onclick=fn;parent.append(b);
  return b;
}
function group(parent,name){
  const box=document.createElement('div');
  box.className=name;parent.append(box);
  return box;
}

const streets=[['shops','학교 앞 상점가'],['gate','학교 정문'],['hill','달동네 계단길']];
// Each pair of renders and its divider share a single cut position.
function model(id,label,start=3,count=36,views=['무텍스처 보기','텍스처 보기']){
  const full=count===36, street=id==='village', still=count===1;
  const landscape=street||still;
  const card=landscape?document.getElementById(id):document.createElement('div');
  card.id=id;card.dataset.id=id;
  card.className='model '+(landscape?'landscape':full?'character':'environment');
  card.setAttribute('role','group');card.setAttribute('aria-label',label);
  const art=group(card,'art');
  art.tabIndex=0;
  art.setAttribute('role','group');
  const hint=still?'':street?'좌우 방향키로 장소 변경, ':'좌우 드래그나 방향키로 회전, ';
  art.setAttribute('aria-label',label+' · '+hint+'마우스를 움직이거나 스페이스 키로 비교');
  const layers=group(art,'layers');
  const times=$$('[data-time]',card);
  let light=times.find(b=>b.getAttribute('aria-pressed')==='true'),shownLight=light;
  function image(k,raw,lazy){
    const im=new Image();im.alt='';im.draggable=false;im.className=raw?'raw':'paint';
    if(lazy)im.loading='lazy';
    if(street)im.alt=streets[k][1]+' · '+light.textContent.trim()+' · '+(raw?'무텍스처':'텍스처');
    const base=street?'gallery/street/'+streets[k][0]+'-'+light.dataset.time:'turn/'+id+'-'+k;
    im.src=base+'-'+(raw?'clay':'paint')+'.webp';
    return im;
  }
  const paint=still?$('.paint',card):image(start,false,true);
  const raw=still?$('.raw',card):image(start,true,true);
  // A fully clipped lazy image can otherwise stay unloaded until first hover.
  const prepare=()=>{raw.loading='eager'};
  if(paint.complete)prepare();else paint.onload=prepare;
  const line=document.createElement('i');
  layers.append(paint,raw,line);
  const tools=group(card,'model-tools');
  let step=start,shown=start,token=0,zoom=1,x=0,y=0,drag=null,mode=0;
  const wrap=n=>full||street?((n%count)+count)%count:Math.max(0,Math.min(n,count-1));
  const direction=street||['odie','doma','dog'].includes(id)?1:-1;
  async function show(n,time=light){
    const next=wrap(n);
    if(next===step&&time===light)return;
    step=next;light=time;
    const request=++token, pair=[image(step,false),image(step,true)];
    try{
      await Promise.all(pair.map(im=>im.decode()));
      if(request!==token)return;
      const fade=street&&next===shown&&!reduce.matches;
      const old=fade?[...layers.children].slice(0,2):[];
      layers.replaceChildren(...pair,...old,line);
      shown=next;shownLight=time;
      for(const b of times)b.setAttribute('aria-pressed',String(b===time));
      for(const im of old){
        im.setAttribute('aria-hidden','true');
        im.animate([{opacity:1},{opacity:0}],{duration:650,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>im.remove();
      }
    }catch{
      if(request===token){step=shown;light=shownLight}
    }
  }
  function position(){
    const w=(zoom-1)*layers.clientWidth/2,h=(zoom-1)*layers.clientHeight/2;
    x=Math.max(-w,Math.min(w,x));y=Math.max(-h,Math.min(h,y));
    layers.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
  }
  function changeZoom(){
    zoom=zoom===1?2:1;
    if(landscape)art.style.setProperty('--drag-cursor',zoom===1?'ew-resize':'grab');
    position();
    zoomButton.innerHTML=icon(zoom===1?'plus':'minus');
    zoomButton.setAttribute('aria-label',zoom===1?'확대':'축소');
  }
  function split(value){
    if(value===null)card.style.removeProperty('--split');
    else card.style.setProperty('--split',value+'%');
  }
  function compare(){
    mode=(mode+1)%3;
    split([null,50,106][mode]);
    compareButton.setAttribute('aria-pressed',String(mode!==0));
    compareButton.setAttribute('aria-label',['반씩 비교',...views][mode]);
  }
  const compareButton=control(tools,'반씩 비교','compare',compare);
  if(!still){
    control(street?card:tools,street?'이전 장소':'왼쪽으로 회전','chevron',()=>show(step-direction),'left');
    control(street?card:tools,street?'다음 장소':'오른쪽으로 회전','chevron',()=>show(step+direction),'right');
  }
  const zoomButton=control(tools,'확대','plus',changeZoom);
  if(street)lighting(card,times,b=>show(step,b));
  if(landscape){
    new ResizeObserver(position).observe(layers);
    art.onpointerleave=()=>{if(!mode&&!drag)split(null)};
  }
  art.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,step,panX:x,panY:y};
    art.setPointerCapture(e.pointerId);
  };
  art.onpointermove=e=>{
    if(!e.isPrimary)return;
    if(drag){
      const dx=e.clientX-drag.x;
      if(zoom>1){
        x=drag.panX+dx;y=drag.panY+e.clientY-drag.y;position();
      }else if(!landscape){
        show(drag.step+direction*Math.round(dx/Math.max(10,art.clientWidth/30)));
      }
    }
    if(!mode&&(e.pointerType!=='touch'||(landscape&&drag&&zoom===1))){
      const rect=layers.getBoundingClientRect();
      split(Math.min(100,Math.max(0,(e.clientX-rect.left)*100/rect.width)));
    }
  };
  art.onlostpointercapture=e=>{
    drag=null;
    if(landscape&&!mode&&(e.pointerType==='touch'||!art.matches(':hover')))split(null);
  };
  card.onpointerleave=card.onpointercancel=()=>{if(!mode)split(null)};
  art.onkeydown=e=>{
    if(e.key===' ')compare();
    else if(still)return;
    else if(['ArrowRight','ArrowLeft'].includes(e.key))show(step+direction*(e.key==='ArrowRight'?1:-1));
    else if(e.key==='Home')show(start);
    else return;
    e.preventDefault();
  };
  return card;
}

const buildings=[
  ['stationer','차양 아래 진열대가 있는 문방구',4],
  ['home','달동네 플레이어 집',12],
  ['diner','줄무늬 차양의 분식집',12],
  ['video','비디오 가게',5],
  ['station','돔 지붕의 기차역',5],
  ['market','경사진 지붕의 가게',12]
];
for(const [id,title,start] of buildings)$('#model-grid').append(model(id,title,start,17));
model('village','골목 배경 모델링',0,streets.length);
for(const [id,title] of [['odie','오디'],['doma','도마'],['dog','연갈색 강아지'],['teacher','학교 선생님'],['blue','파란 재킷']]){
  $('#cast-grid').append(model(id,title));
}
model('scene','고양이 방과 치즈 고양이',0,1);
for(const id of ['cabin-exterior','cabin-room']){
  model(id,$('#'+id+' .paint').alt,0,1,['와이어프레임 보기','모델 보기']);
}
$('#cat-models').prepend(model('tabby','치즈 고양이',33));
$('#rig').prepend(model('figure','캐릭터 모델링',2));

// The original camera moves from rest to 3–13 degrees, in half-degree frames.
function deskTurn(card){
  const poster=$('img',card);
  const frames=[poster],pending=new Set();
  let position=0,goal=0,shown=0,frame=0,previous=0;
  function show(){
    const wanted=Math.round(position);
    // While a frame is in transit, use the closest decoded view.
    let next=shown;
    frames.forEach((image,i)=>{
      if(Math.abs(i-wanted)<Math.abs(next-wanted))next=i;
    });
    if(next===shown)return;
    card.replaceChildren(frames[next]);
    shown=next;
  }
  async function load(i){
    if(frames[i]||pending.has(i))return;
    pending.add(i);
    const image=new Image();
    image.alt=poster.alt;image.draggable=false;
    image.src=poster.src.replace('00.webp',two(i)+'.webp');
    try{
      await image.decode();
      frames[i]=image;
      show();
    }catch{
      // Keep a valid frame visible and allow another attempt on the next turn.
    }finally{pending.delete(i)}
  }
  function tick(now){
    const elapsed=Math.max(1,Math.min(60,now-previous));
    previous=now;
    position+=(goal-position)*(1-Math.exp(-elapsed/150));
    if(Math.abs(goal-position)<.08)position=goal;
    load(Math.round(position));
    show();
    frame=position===goal?0:requestAnimationFrame(tick);
  }
  function turn(target){
    if(reduce.matches||document.hidden)return;
    goal=target;
    if(!frame&&goal!==position){
      previous=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function point(event){
    const r=card.getBoundingClientRect();
    turn(6+20*Math.min(1,Math.max(0,(event.clientX-r.left)/r.width)));
  }
  function reset(){
    cancelAnimationFrame(frame);
    frame=position=goal=0;
    show();
  }
  card.addEventListener('pointerenter',point);
  card.addEventListener('pointermove',point);
  for(const type of ['pointerleave','pointercancel','blur'])card.addEventListener(type,()=>turn(0));
  card.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')turn(0)});
  card.addEventListener('focus',()=>{if(card.matches(':focus-visible'))turn(16)});
  reduce.addEventListener('change',reset);
  document.addEventListener('visibilitychange',reset);
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting){reset();return}
    poster.loading='eager';
    if(!reduce.matches&&!navigator.connection?.saveData)[3,6,11,16,21,26].forEach(load);
  },{rootMargin:'450px'}).observe(card);
}
$$('#desk .still').forEach(deskTurn);

// Keep the same Unity camera while changing both material passes together.
function lighting(stage,buttons,show){
  let playing=!reduce.matches,visible=false,timer;
  const toggle=control($('.lighting',stage),'시간대 자동 전환','play',()=>{
    playing=!playing;sync();
  });
  function sync(){
    clearInterval(timer);
    toggle.innerHTML=icon(playing?'pause':'play');
    toggle.setAttribute('aria-label',playing?'시간대 자동 전환 멈추기':'시간대 자동 전환 켜기');
    if(visible&&playing&&!document.hidden)timer=setInterval(()=>{
      const current=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true');
      show(buttons[(current+1)%buttons.length]);
    },5000);
  }
  buttons.forEach(b=>{
    b.onclick=()=>{playing=false;sync();show(b)};
  });
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.24;
    sync();
  },{threshold:.24}).observe(stage);
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',()=>{playing=!reduce.matches;sync()});
  sync();
}

// Pause offscreen work without losing a visitor's manual pause or position.
function playback(card,update,advance){
  const bar=group(card,'playback');
  if(advance)control(bar,'이전 동작','chevron',()=>advance(-1),'left');
  let playing=!reduce.matches, visible=false, initialized=false;
  const toggle=control(bar,'재생','play',()=>{playing=!playing;sync()});
  if(advance)control(bar,'다음 동작','chevron',()=>advance(1));
  function sync(){
    toggle.setAttribute('aria-label',playing?'일시 정지':'재생');
    toggle.innerHTML=icon(playing?'pause':'play');
    card.classList.toggle('paused',!playing);
    if(visible||initialized)update(visible&&playing&&!document.hidden);
    initialized ||= visible;
  }
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(card);
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',()=>{playing=!reduce.matches;sync()});
  return bar;
}

// The same 600px frames and stride timing as the original motion studies.
function odieMotion(card,key,label){
  const length=clips.odie[key];
  const fps=key==='Jump' ? 24 : 48*(key==='Walk' ? .75/.57 : 1.05);
  card.setAttribute('role','group');card.setAttribute('aria-label','오디 '+label);
  group(card,'shadow');
  const canvas=document.createElement('canvas'),pen=canvas.getContext('2d');
  canvas.width=canvas.height=600;canvas.setAttribute('role','img');card.append(canvas);
  canvas.setAttribute('aria-label','오디 '+label);
  let frames=[],index=0,elapsed=0,last=0,speed=1,running=false;
  let loading=false,raf=0;
  function draw(){
    const local=index%24;
    pen.clearRect(0,0,600,600);
    pen.drawImage(frames[Math.floor(index/24)],local%4*600,Math.floor(local/4)*600,600,600,0,0,600,600);
  }
  function tick(now){
    if(last)elapsed+=(now-last)*speed;
    last=now;
    const next=Math.floor(elapsed*fps/1000)%length;
    if(next!==index){index=next;draw()}
    raf=requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(raf);last=0;
    if(running&&frames.length)raf=requestAnimationFrame(tick);
  }
  async function load(){
    if(loading)return;
    loading=true;
    const images=Array.from({length:Math.ceil(length/24)},(_,i)=>{
      const img=new Image();img.src='cast/odie-v3-'+key+'-'+i+'.webp';return img;
    });
    try{await Promise.all(images.map(im=>im.decode()))}
    catch{return}
    finally{loading=false}
    frames=images;index=!running&&key==='Jump'?18:0;
    draw();schedule();
  }
  const bar=playback(card,on=>{
    running=on;
    if(!frames.length)load();else schedule();
  });
  const slow=control(bar,'절반 속도','play',()=>{
    speed=speed===1 ? .5 : 1;slow.setAttribute('aria-pressed',String(speed!==1));
  },'speed');
  slow.textContent='½×';slow.setAttribute('aria-pressed','false');
}
odieMotion($('#odie-animation'),'Walk','걷기');
odieMotion($('#odie-run'),'Run','달리기');
odieMotion($('#odie-jump'),'Jump','점프');

function film(card,labels){
  const video=$('video',card);
  let index=0,running=false;
  video.muted=true;
  function update(on){
    running=on;
    if(!video.src&&labels){cut(0);return}
    if(on)video.play().catch(()=>{});
    else video.pause();
  }
  function cut(delta){
    index=(index+delta+labels.length)%labels.length;
    video.setAttribute('aria-label','고양이 '+labels[index]);
    video.src='gallery/tabby-'+two(index)+'.mp4';
    video.preload='auto';
    update(running);
  }
  if(labels)video.onended=()=>cut(1);
  playback(card,update,labels?cut:null);
}
film($('#teacher-animation'));
film($('#tabby-animation'),['앉기','앞으로 걷기','왼쪽 걷기','오른쪽 걷기','멀어지기','앉기 뒷모습','긁기','뒹굴기','잠자기','기진맥진','무지개다리']);
film($('#figure-face'));
for(const card of $$('#maya .film'))film(card);

// On a touch screen, show the inline controls only on the card being inspected.
for(const card of $$('.model,.motion,.film,.rig-stage')){
  card.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch'||e.target.closest('button'))return;
    const target=$('.art',card)||card;
    target.tabIndex=target===card?-1:0;
    target.focus({preventScroll:true});
  });
}

// Positions are projected from the armature in each rendered pose.
const poses=fetch('gallery/poses.json').then(r=>r.json()).catch(()=>null);
async function attachBones(parent,i){
  const data=await poses;
  if(!data||!parent.isConnected||parent.querySelector('svg'))return;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 1000 1000');svg.setAttribute('aria-hidden','true');
  svg.innerHTML=data[i].map(([x,y,x2,y2])=>{
    const dx=x2-x,dy=y2-y,len=Math.hypot(dx,dy);
    const w=Math.min(12,len*.15);
    const rotation=Math.atan2(dy,dx)*180/Math.PI;
    return '<g transform="translate('+x+' '+y+') rotate('+rotation+')"><path d="M0 0 L'+len*.22+' '+w+' L'+len+' 0 L'+len*.22+' '+(-w)+' Z"/><circle r="5"/><circle cx="'+len+'" r="4"/></g>';
  }).join('');
  parent.append(svg);
}
const rig=$('#figure-rig');
let poseIndex=1,poseTimer;
const posesList=['기본 자세','손을 든 자세','인사하는 자세'].map((label,i)=>{
  const layer=i===1?$('.skeleton',rig):group(rig,'skeleton');
  layer.hidden=i!==1;
  if(i!==1)layer.innerHTML='<img loading="lazy" src="gallery/pose-'+i+'.webp" alt="'+label+'">';
  attachBones(layer,i);
  return layer;
});
const bones=$('.bones',rig);
bones.onclick=()=>{
  bones.setAttribute('aria-pressed',String(!rig.classList.toggle('without-bones')));
};
function changePose(delta){
  posesList[poseIndex].hidden=true;
  poseIndex=(poseIndex+delta+posesList.length)%posesList.length;
  posesList[poseIndex].hidden=false;
}
playback(rig,on=>{
  clearInterval(poseTimer);
  if(on)poseTimer=setInterval(()=>changePose(1),2200);
},changePose);

const reel=$('#reel');
let reelVisible=false;
function updateReel(){
  if(reelVisible&&!reduce.matches&&!document.hidden)reel.play().catch(()=>{});
  else reel.pause();
}
new IntersectionObserver(([entry])=>{reelVisible=entry.isIntersecting;updateReel()}).observe(reel);
document.addEventListener('visibilitychange',updateReel);
reduce.addEventListener('change',updateReel);
const nav=$$('nav a');
const sections=nav.map(a=>$(a.hash));
function navigation(){
  const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-4;
  let i=0;
  for(let n=1;n<sections.length-1;n++){
    if(sections[n].getBoundingClientRect().top<innerHeight*.44)i=n;
  }
  // On tall displays the animation grid and footer can both fit at the end.
  if(bottom)i=location.hash==='#animation' ? sections.length-2 : sections.length-1;
  nav.forEach((a,n)=>{if(n===i)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
addEventListener('scroll',navigation,{passive:true});addEventListener('hashchange',navigation);addEventListener('resize',navigation);navigation();
$('.mail').onclick=function(){
  const email=this.dataset.user+'@'+this.dataset.domain;
  const link=document.createElement('a');link.className='mail';link.href='mailto:'+email;link.textContent=email;
  this.replaceWith(link);link.focus();
};

// Old portfolio links now land on their corresponding inline work.
const aliases=new Map([['room-process','scene'],['room','scene'],['cat-scenes','tabby-animation'],['actors','cast-grid']]);
function locate(){
  const key=location.hash.slice(1);
  const target=document.getElementById(aliases.get(key)||key);
  if(!target||!target.closest('main'))return;
  if(!sections.includes(target)&&!['models','motion'].includes(key))target.scrollIntoView({block:'center'});
}
addEventListener('hashchange',locate);
locate();
