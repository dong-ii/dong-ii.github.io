// Use the same Blender renders and option names as the Metaverse portfolio.
import '../data/projects.js';

const dress=window.PROJECTS.find(project=>project.slug==='metaverse').dressup;
const root=document.querySelector('#dressup');
const stage=root.querySelector('.dress-stage');
const look=root.querySelector('.dress-look');
const options=root.querySelector('.dress-options');
const groups=[['hair','머리'],['outfit','옷'],['shoes','신발'],['eyes','눈'],['mouth','입']];
const choices={hair:0,outfit:0,shoes:0,eyes:0,mouth:0,bag:false,glasses:false};
const wrap=n=>(n%dress.angles+dress.angles)%dress.angles;
let angle=1,revision=0,drag=null;

function row(label){
  const group=document.createElement('div');
  group.setAttribute('role','group');
  group.setAttribute('aria-label',label);
  options.append(group);
  return group;
}

function option(group,key,label,index){
  const accessory=index===undefined;
  const button=document.createElement('button');
  button.type='button';
  button.title=label;
  button.setAttribute('aria-label',label);
  button.setAttribute('aria-pressed',String(index===0));
  const icon=new Image();
  icon.alt='';icon.loading='lazy';icon.draggable=false;
  icon.src='../'+dress.icons+key+(accessory?'':'-'+index)+'.webp';
  button.append(icon);
  button.addEventListener('click',()=>{
    if(accessory){
      choices[key]=!choices[key];
      button.setAttribute('aria-pressed',String(choices[key]));
    }else{
      if(choices[key]===index)return;
      choices[key]=index;
      for(const sibling of group.children)sibling.setAttribute('aria-pressed',String(sibling===button));
    }
    show();
  });
  group.append(button);
}

for(const [key,label] of groups){
  const group=row(label);
  dress[key].forEach((name,index)=>option(group,key,name,index));
}
const accessories=row('소품');
option(accessories,'bag','가방');
option(accessories,'glasses','안경');

// Store only the layers of the current outfit, across at most eight directions.
const cache=new Map();
function layer(part,view){
  if(!cache.has(part))cache.set(part,new Map());
  const angles=cache.get(part);
  if(!angles.has(view)){
    const img=new Image(...dress.size);
    img.alt='';img.draggable=false;
    img.src='../'+dress.path+part+'-'+view+'.webp';
    angles.set(view,img.decode().then(()=>img).catch(error=>{
      angles.delete(view);
      throw error;
    }));
  }
  return angles.get(view);
}

async function show(){
  const current=++revision;
  const {hair,outfit,shoes,eyes,mouth,bag,glasses}=choices;
  const h='h'+hair,body=h+'o'+outfit;
  const parts=['b-'+body+'s'+shoes,bag&&'bag-'+body,'m'+mouth+'-'+h,'e'+eyes+'-'+h,glasses&&'g-'+h].filter(Boolean);
  for(const part of cache.keys())if(!parts.includes(part))cache.delete(part);
  // Swap all layers together so fast drags never mix two directions.
  try{
    const images=await Promise.all(parts.map(part=>layer(part,angle)));
    if(current!==revision)return;
    look.replaceChildren(...images);
    const labels=groups.map(([key])=>dress[key][choices[key]]);
    if(bag)labels.push('가방');
    if(glasses)labels.push('안경');
    look.setAttribute('aria-label','오디 · '+labels.join(', '));
    if(!navigator.connection?.saveData){
      for(const next of [wrap(angle-1),wrap(angle+1)]){
        for(const part of parts)layer(part,next).catch(()=>{});
      }
    }
  }catch(error){
    if(current===revision)console.warn('오디 그림을 불러오지 못했습니다.',error);
  }
}

function turn(next){
  next=wrap(next);
  if(angle===next)return;
  angle=next;
  show();
}
stage.querySelector('.left').onclick=()=>turn(angle+1);
stage.querySelector('.right').onclick=()=>turn(angle-1);
stage.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  turn(angle+(event.key==='ArrowLeft'?1:-1));
});
stage.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||event.target.closest('button'))return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,angle};
  stage.setPointerCapture(event.pointerId);
});
// Prevent a horizontal flick from swallowing the next tap, while allowing page scroll.
stage.addEventListener('touchmove',event=>{
  if(!drag||!event.cancelable||event.touches.length!==1)return;
  const touch=event.touches[0];
  if(Math.abs(touch.clientX-drag.x)>Math.abs(touch.clientY-drag.y))event.preventDefault();
},{passive:false});
stage.addEventListener('pointermove',event=>{
  if(event.pointerId!==drag?.id)return;
  const step=Math.min(40,stage.clientWidth/5);
  turn(drag.angle-Math.round((event.clientX-drag.x)/step));
});
stage.addEventListener('lostpointercapture',()=>{drag=null});
show();
