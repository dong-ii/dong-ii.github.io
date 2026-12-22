// Draw on the paper, behind all artwork. Only the visible sheet is ever stored.
const sheet=document.querySelector('#pencil');
const pencilButton=document.querySelector('#pencil-toggle');
const pen=sheet.getContext('2d');
const page=document.documentElement;
const film=document.querySelector('#screening');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const content='nav,a,button,dialog,h1 span,h2,dt,dd,p,.hero,.model,.motion,.film,.still,.rig-stage,.seg,img,video';
let scale=0,origin=0,tip=null,graphite;

function makeGraphite(){
  const tile=document.createElement('canvas');
  tile.width=tile.height=96;
  const texture=tile.getContext('2d');
  const pixels=texture.createImageData(tile.width,tile.height);
  for(let i=0;i<pixels.data.length;i+=4){
    pixels.data[i]=52;
    pixels.data[i+1]=50;
    pixels.data[i+2]=48;
    pixels.data[i+3]=45+Math.random()*205;
  }
  texture.putImageData(pixels,0,0);
  return pen.createPattern(tile,'repeat');
}

function lift(){tip=null}

function setPencil(active){
  lift();
  page.classList.toggle('pencil-off',!active);
  pencilButton.setAttribute('aria-pressed',String(active));
}
function togglePencil(){
  if(!pen||reduced.matches||film.open)return;
  setPencil(page.classList.contains('pencil-off'));
}
pencilButton.addEventListener('click',togglePencil);
pencilButton.hidden=!pen;

// The paper and button share one mode. Gallery controls keep their own actions.
document.addEventListener('click',event=>{
  if(event.button!==0||!event.detail||event.defaultPrevented||film.open)return;
  if((event.pointerType&&event.pointerType!=='mouse')||event.sourceCapabilities?.firesTouchEvents)return;
  if(event.target.closest(content)||window.getSelection()?.isCollapsed===false)return;
  togglePencil();
},{capture:true});

function sizeSheet(){
  lift();
  const oldScale=scale,oldOrigin=origin;
  scale=Math.min(devicePixelRatio,2);
  origin=Math.round(scrollY*scale);
  const old=document.createElement('canvas');
  if(oldScale){
    old.width=sheet.width;
    old.height=sheet.height;
    old.getContext('2d').drawImage(sheet,0,0);
  }
  sheet.width=Math.round(sheet.clientWidth*scale);
  sheet.height=Math.round(sheet.clientHeight*scale);
  pen.scale(scale,scale);
  if(oldScale)pen.drawImage(old,0,oldOrigin/oldScale-origin/scale,old.width/oldScale,old.height/oldScale);
  graphite??=makeGraphite();
  pen.strokeStyle=graphite;
  pen.lineCap=pen.lineJoin='round';
}

function scrollSheet(){
  if(!scale)return;
  const next=Math.round(scrollY*scale);
  const offset=origin-next;
  if(!offset)return;
  lift();
  origin=next;
  // Integer pixels prevent smearing on fractional scroll steps. Copy replaces
  // the whole bitmap so newly revealed paper is clear in either direction.
  pen.save();
  pen.resetTransform();
  pen.globalAlpha=1;
  if(Math.abs(offset)>=sheet.height)pen.clearRect(0,0,sheet.width,sheet.height);
  else{
    pen.globalCompositeOperation='copy';
    pen.drawImage(sheet,0,offset);
  }
  pen.restore();
}

function draw({clientX:x,clientY:y}){
  if(!tip){tip={x,y};return}
  const dx=x-tip.x,dy=y-tip.y,length=Math.hypot(dx,dy);
  if(length<.7)return;
  pen.beginPath();
  pen.moveTo(tip.x,tip.y);
  for(let i=2;i<length;i+=2){
    const roughness=(Math.random()-.5)*.65;
    pen.lineTo(tip.x+(dx*i-dy*roughness)/length,tip.y+(dy*i+dx*roughness)/length);
  }
  pen.lineTo(x,y);
  pen.lineWidth=3.1;
  pen.globalAlpha=.24;
  pen.stroke();
  pen.lineWidth=1.45+Math.random()*.4;
  pen.globalAlpha=.94;
  pen.stroke();
  tip={x,y};
}

window.addEventListener('pointermove',event=>{
  if(!pen||event.pointerType!=='mouse'||page.classList.contains('pencil-off')||
     reduced.matches||film.open||event.target.closest('nav,#pencil-toggle'))return lift();
  if(!scale)sizeSheet();
  scrollSheet();
  const points=event.getCoalescedEvents?.();
  if(points?.length)points.forEach(draw);
  else draw(event);
},{passive:true});
window.addEventListener('scroll',scrollSheet,{passive:true});
window.addEventListener('resize',()=>{if(scale)sizeSheet()});
window.addEventListener('blur',lift);
page.addEventListener('pointerleave',lift);
document.addEventListener('pointercancel',lift);
film.addEventListener('close',lift);
reduced.addEventListener('change',()=>{
  setPencil(false);
  if(pen)pen.clearRect(0,0,sheet.width,sheet.height);
});
