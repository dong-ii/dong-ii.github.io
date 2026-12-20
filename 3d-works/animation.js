// Share the illustration portfolio's titles, artwork and silent clips.
import '../data/projects.js';
import '../data/sizes.js';

const catalog=new Map(window.PROJECTS.flatMap(p=>p.parts||[p]).map(p=>[p.slug,p]));
const selection=[
  ['character-design'],
  ['odie-seoul-inferno','background-02'],
  ['asteroid','scene-moon'],
  ['snow-goblin','scene-forest'],
  ['circus-wonderland','scene-giant'],
  ['circus-world','scene-circus'],
  ['myoya-gokdong','scene-cats'],
  ['monggae-monggae','scene-underwater']
];
const grid=document.querySelector('.film-grid');
const dialog=document.querySelector('#screening');
const player=dialog.querySelector('video');
const gallery=dialog.querySelector('.design-gallery');
const filmArt=dialog.querySelector('.film-art');
const closeButton=dialog.querySelector('.film-close');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const inView=new Set();
const projects=new Map();

function syncPreview(clip){
  if(!inView.has(clip)||reduced.matches||dialog.open||document.hidden){
    clip.pause();
    return;
  }
  if(!clip.src)clip.src=clip.dataset.src;
  clip.play().catch(()=>{});
}
const syncPreviews=()=>inView.forEach(syncPreview);
const watch=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting)inView.add(target);
    else inView.delete(target);
    syncPreview(target);
  }
});
document.addEventListener('visibilitychange',syncPreviews);
reduced.addEventListener('change',syncPreviews);

function artworkImage(key,alt){
  const [width,height]=window.IMG_SIZES[key];
  const image=new Image(width,height);
  image.alt=alt;
  image.style.flexGrow=width/height;
  image.loading='lazy';
  image.decoding='async';
  image.src='../img/'+key+'.webp';
  return image;
}

function buildGallery({slug,picks}){
  if(gallery.childElementCount)return;
  const descriptions={
    'lineup-beach':'해변에 나란히 선 일곱 캐릭터',
    'chef-sheet':'요리사의 표정과 동작, 앞·옆·뒷모습',
    'chef-scene':'주방에서 요리하는 모습',
    'blue-cloaks':'파란 망토를 입은 캐릭터의 세 가지 자세',
    'forest-tree':'숲속 커다란 나무 아래의 아이',
    'camper-van':'캠핑카에 걸터앉은 아이',
    'sixties-kids':'1960년대 아이들의 얼굴과 옷차림',
    'yunbok-diary-01':'윤복이의 일기 인물별 전신과 표정 스케치',
    'yunbok-diary-02':'윤복이의 일기 인물 동작 스케치',
    'goblin-kid-01':'아이와 도깨비 인물별 실루엣 스케치',
    'goblin-kid-02':'아이와 도깨비 표정과 동작 스케치'
  };
  // Keep the shared portfolio order. Pair related sheets at their natural proportions.
  const pairs={'chef-scene':'chef-sheet','camper-van':'forest-tree',
    'yunbok-diary-02':'yunbok-diary-01','goblin-kid-02':'goblin-kid-01'};
  for(const [i,name] of picks.entries()){
    if(!i||pairs[name]!==picks[i-1])gallery.append(document.createElement('div'));
    const image=artworkImage(slug+'/'+name,descriptions[name]||'캐릭터 디자인 '+(i+1));
    if(!i)image.loading='eager';
    gallery.lastElementChild.append(image);
  }
}

// Use the same selected artwork as the illustration portfolio, including its
// cross-project references. Only the open film creates image requests.
function buildFilmArt(project){
  const {slug,title,channel,poster,assets=[],gallery:stills=[],storyboard,sketches,steps=[]}=project;
  const content=document.createDocumentFragment();
  const keyFor=name=>name.includes('/')?name:slug+'/'+name;
  const seen=new Set();
  function rows(label,names=[],columns=2){
    const keys=names.map(keyFor).filter(key=>!seen.has(key)&&window.IMG_SIZES[key]);
    if(!keys.length)return;
    // Put an unpaired wide image first. Keep each row at its original aspect ratios.
    const first=keys.length%columns||columns;
    for(let i=0;i<keys.length;){
      const count=i===0?first:columns;
      const row=document.createElement('div');
      if(i===0)row.className='art-start';
      if(count>2)row.classList.add('compact');
      for(const key of keys.slice(i,i+count)){
        seen.add(key);
        const image=artworkImage(key,title+' · '+label+' '+(++i));
        const [width,height]=window.IMG_SIZES[key];
        if(width>height*1.5)image.classList.add('wide');
        const small=Math.round(width*Math.min(1,900/Math.max(width,height)));
        if(small<width){
          image.sizes='auto, (max-width:620px) 92vw, '+Math.ceil(1040/count)+'px';
          image.srcset='../img/'+key+'-s.webp '+small+'w, '+image.src+' '+width+'w';
        }
        row.append(image);
      }
      content.append(row);
    }
  }
  if(channel?.pic){
    const link=document.createElement('a');
    link.href=channel.url;link.target='_blank';link.rel='noopener';
    link.append(artworkImage(keyFor(channel.pic),channel.name+' 유튜브 채널'));
    content.append(link);
  }
  if(poster){
    rows('포스터',[poster.final,...stills.filter(name=>name.endsWith('/poster-final'))]);
  }
  rows('캐릭터',assets.filter(name=>name.startsWith('character-')),5);
  rows('배경',assets.filter(name=>!name.startsWith('character-')));
  if(assets.length){
    rows('보드게임',stills.filter(name=>name.startsWith('boardgame-')),3);
    rows('굿즈',stills.filter(name=>name.startsWith('goods-')),3);
    rows('캐릭터와 배경 디자인',stills);
  }else{
    const main=[].concat(project.hero||[]);
    if(main.length>1)rows('메인 이미지',main);
    rows('장면',[...main,...stills]);
  }
  rows('포스터 스케치',poster?.sketches,3);
  rows('스토리보드',storyboard);
  rows('스케치',sketches);
  for(const step of steps)rows(step.title,step.pics,step.cols);
  filmArt.replaceChildren(content);
}

for(const [slug,cover] of selection){
  const project=catalog.get(slug);
  const design=slug==='character-design';
  const poster='../img/'+slug+'/'+(cover||project.hero)+'-s.webp';
  const card=document.createElement('button');
  card.type='button';
  card.className='film-card';
  card.setAttribute('aria-haspopup','dialog');
  card.setAttribute('aria-controls',dialog.id);
  card.setAttribute('aria-label',project.title+(design?' 그림 보기':' 영상 보기'));
  card.innerHTML='<span class="film-label"></span><span class="film-play"><svg aria-hidden="true"><use href="#'+
    (design?'pictures':'play')+'"/></svg></span>';
  if(design){
    card.classList.add('design-card');
    const image=new Image();
    image.alt='';image.loading='lazy';image.src=poster;
    card.prepend(image);
  }else{
    const clip=document.createElement('video');
    clip.muted=true;clip.playsInline=true;clip.loop=true;clip.preload='none';
    clip.setAttribute('aria-hidden','true');
    clip.poster=poster;
    clip.dataset.src='../video/tiles/'+slug+'.mp4';
    card.prepend(clip);
    watch.observe(clip);
  }
  card.querySelector('.film-label').textContent=project.title;
  projects.set(slug,{project,poster,design});
  card.addEventListener('click',()=>{
    history.pushState({screening:slug},'');
    openProject(slug,true);
  });
  grid.append(card);
}

function openProject(slug,play){
  const {project,poster,design}=projects.get(slug);
  dialog.querySelector('#film-title').textContent=project.title;
  closeButton.setAttribute('aria-label',design?'그림 닫기':'영상 닫기');
  gallery.hidden=!design;
  player.hidden=filmArt.hidden=design;
  if(design){
    buildGallery(project);
  }else{
    player.setAttribute('aria-label',project.title+' 본편');
    player.poster=poster;
    player.src='animation/'+slug+'.mp4';
    buildFilmArt(project);
  }
  dialog.showModal();
  dialog.scrollTop=0;
  syncPreviews();
  if(play&&!design)player.play().catch(()=>{});
}

function dismiss(){
  if(history.state?.screening)history.back();
  else dialog.close();
}
closeButton.addEventListener('click',dismiss);
dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss()});
dialog.addEventListener('click',event=>{if(event.target===dialog)dismiss()});
dialog.addEventListener('close',()=>{
  filmArt.replaceChildren();
  player.pause();
  player.removeAttribute('src');
  player.load();
  syncPreviews();
});
function restoreScreening(){
  const slug=history.state?.screening;
  if(projects.has(slug))openProject(slug,false);
  else if(dialog.open)dialog.close();
}
window.addEventListener('popstate',restoreScreening);
restoreScreening();
