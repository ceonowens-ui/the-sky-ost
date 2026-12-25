// A second view of the same local JPEG. The stage is separate from the controls,
// so every pixel can be inspected or held for the system photo menu.
window.ChanceCardView=function(root,T,onOpen){
  'use strict';
  const W=1080,H=1440,layer='live-card';
  const icon=paths=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">'+paths+'</svg>';
  const lens=icon('<circle cx="10" cy="10" r="6.7"/><path d="M15 15l6 6M7 10h6M10 7v6"/>');
  const whole=icon('<path d="M3 8h5V3m8 0v5h5m0 8h-5v5m-8 0v-5H3"/>');
  const cross=icon('<path d="M6 6l12 12M18 6 6 18"/>');
  const arrow=icon('<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>');
  const modal=document.createElement('dialog');
  if(!modal.showModal)return {bind:(_,img)=>img,loading(){},close(){},isOpen:()=>false};
  modal.className='lv-card-view';
  modal.innerHTML='<div class="lv-card-stage"><img draggable="false" alt=""></div>'+
    '<div class="lv-card-tools"><button type="button" class="lv-card-fit" autofocus></button>'+
    '<a aria-live="polite">'+arrow+'<span></span></a><button type="button" class="lv-card-close">'+cross+'</button></div>';
  root.appendChild(modal);
  const get=s=>modal.querySelector(s);
  const stage=get('.lv-card-stage'),photo=get('img'),toggle=get('.lv-card-fit'),exit=get('.lv-card-close'),save=get('a');
  const pointers=new Map();
  let active=null,anchor=null,offset=0,busy=false,drag=false,observer=null;
  let width=0,height=0,fit=0,scale=0,left=0,top=0;
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  const edge=(x,space)=>space>=0?space/2:clamp(x,space,0);
  const zoomed=()=>scale>fit+.0001;
  function draw(s,x,y,framed=false){
    scale=s;
    left=edge(x,width-W*s);top=edge(y,height-H*s);
    // The title ends at 181, the lowest petal at 1149, the date starts
    // around 1174. Keep the initial jewel view clear of partial lettering.
    // On very tall screens centre the portrait inside the available space.
    if(framed){
      const inset=Math.max(0,(height-952*s)/2);
      top=Math.max(top,height-inset-1160*s);
      stage.style.clipPath=inset?'inset('+inset+'px 0 round 14px)':'';
    }else stage.style.clipPath='';
    photo.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+s+')';
    const detail=zoomed();
    if(stage.classList.contains('detail')===detail && toggle.title)return;
    stage.classList.toggle('detail',detail);
    toggle.innerHTML=detail?whole:lens;
    toggle.title=detail?T('看整張','Fit card'):T('放大細節','Zoom in');
    toggle.setAttribute('aria-label',toggle.title);
  }
  function show(point){
    anchor=point;
    if(!fit)return;
    if(!point)return draw(fit,0,0);
    // Leave a margin around the petals, including in landscape.
    const target=Math.min(width,height)/(point.size*1.2);
    const s=Math.max(fit*1.45,Math.min(1.4,width/point.size,point.id?Math.max(target,height/952):target));
    draw(s,width/2-point.x*s,height/2-point.y*s,!!point.id);
  }
  function resetHands(){
    if(pointers.size)drag=true;
    pointers.clear();stage.classList.remove('dragging');
  }
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!active || !w || !h || w===width && h===height)return;
    const x=scale?(width/2-left)/scale:W/2,y=scale?(height/2-top)/scale:H/2,was=zoomed();
    resetHands();width=w;height=h;fit=Math.min(w/W,h/H,1);
    if(anchor || !was)show(anchor);
    else {
      const s=Math.max(fit*1.1,scale);
      draw(s,w/2-x*s,h/2-y*s);
    }
  }
  function nearest(x,y){
    if(y>=1160)return null;
    let best=null,distance=Infinity;
    for(const spot of active.spots){
      const d=Math.hypot(spot.x-x,spot.y-y);
      if(d<distance && d<=Math.max(136,spot.size*.58)){best=spot;distance=d;}
    }
    return best;
  }
  function pan(dx,dy){
    if(!zoomed())return;
    anchor=null;draw(scale,left+dx,top+dy);
  }
  function between(){
    const [a,b]=pointers.values();
    if(!b)return {x:a.x,y:a.y};
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  stage.addEventListener('pointerdown',e=>{
    if(!active || e.button!==0 || pointers.size>=2)return;
    const x=e.clientX,y=e.clientY;
    drag=!!pointers.size;
    pointers.set(e.pointerId,{x,y,startX:x,startY:y,time:e.timeStamp});
    try{(e.target || stage).setPointerCapture(e.pointerId);}catch{}
  });
  stage.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if(!p || !fit)return;
    if(!drag && Math.hypot(e.clientX-p.startX,e.clientY-p.startY)<6)return;
    drag=true;stage.classList.add('dragging');
    const before=between();
    p.x=e.clientX;p.y=e.clientY;
    const after=between();
    if(!before.d)return pan(after.x-before.x,after.y-before.y);
    const r=stage.getBoundingClientRect();
    const s=clamp(scale*after.d/before.d,fit,Math.max(2,fit*3));
    const x=(before.x-r.left-left)/scale,y=(before.y-r.top-top)/scale;
    anchor=null;draw(s,after.x-r.left-x*s,after.y-r.top-y*s);
  });
  function release(e){
    const p=pointers.get(e.pointerId);
    if(!p)return;
    if(e.type!=='pointerup' || e.timeStamp-p.time>450 || Math.hypot(e.clientX-p.startX,e.clientY-p.startY)>=6)drag=true;
    pointers.delete(e.pointerId);
    if(!pointers.size)stage.classList.remove('dragging');
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,release);
  stage.addEventListener('contextmenu',()=>{resetHands();drag=true;});
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey || !zoomed())return;
    e.preventDefault();const k=e.deltaMode===1?18:e.deltaMode===2?height:1;
    pan(-e.deltaX*k,-e.deltaY*k);
  },{passive:false});
  stage.onclick=e=>{
    if(!active || !fit || drag || pointers.size || e.detail>1 || !Number.isFinite(e.clientX) || !Number.isFinite(e.clientY))return;
    if(zoomed())return show(null);
    const r=stage.getBoundingClientRect();
    const x=(e.clientX-r.left-left)/scale,y=(e.clientY-r.top-top)/scale;
    if(x<0 || y<0 || x>W || y>H)return close();
    show(nearest(x,y)||{x,y,size:340});
  };
  toggle.onclick=()=>{
    if(active)show(zoomed()?null:active.spots[0] || {x:W/2,y:H/2,size:340});
  };
  modal.addEventListener('keydown',e=>{
    if(!active || e.ctrlKey || e.metaKey || e.altKey || e.isComposing)return;
    const delta={ArrowLeft:[64,0],ArrowRight:[-64,0],ArrowUp:[0,64],ArrowDown:[0,-64]}[e.key];
    if(delta && zoomed()){e.preventDefault();pan(...delta);}
  });
  function update(){
    const {img,link}=active;
    photo.src=img.src;photo.alt=img.alt;
    save.href=link.href;save.download=link.download;
    save.removeAttribute('aria-disabled');
    save.querySelector('span').textContent=link.textContent;
    busy=false;
  }
  function loading(){
    if(!active)return;
    busy=true;save.removeAttribute('href');save.removeAttribute('download');
    save.setAttribute('aria-disabled','true');
    save.querySelector('span').textContent=T('更新中…','Updating…');
  }
  function close(viaUI=true,restore=true){
    if(!active)return;
    const previous=active;
    active=null;anchor=null;busy=false;
    observer?.disconnect();observer=null;
    window.removeEventListener('resize',resize);
    window.removeEventListener('blur',resetHands);
    resetHands();modal.close();
    photo.removeAttribute('src');photo.alt='';save.removeAttribute('href');save.removeAttribute('download');
    if(viaUI)window.SKY_BACK?.done(layer);
    if(restore){
      if(previous.trigger.isConnected!==false)previous.trigger.focus({preventScroll:true});
      previous.scroller.scrollTop=offset;
    }
  }
  exit.onclick=()=>close();
  modal.addEventListener('cancel',e=>{e.preventDefault();close();});
  modal.addEventListener('close',()=>{if(!modal.open)close();});
  save.onclick=e=>{if(!active || busy || !active.current())e.preventDefault();};
  function open(item,e){
    if(active || !item.current())return;
    active=item;offset=item.scroller.scrollTop;
    modal.setAttribute('aria-label',T('紀念卡大圖','Keepsake viewer'));
    exit.title=T('關閉大圖','Close viewer');exit.setAttribute('aria-label',exit.title);
    update();resetHands();drag=false;
    fit=scale=width=height=0;anchor=null;
    if(e?.detail){
      const r=item.img.getBoundingClientRect();
      if(r.width && r.height)anchor=nearest(W*(e.clientX-r.left)/r.width,H*(e.clientY-r.top)/r.height);
    }
    modal.showModal();onOpen?.();resize();
    window.addEventListener('resize',resize);
    window.addEventListener('blur',resetHands);
    if(window.ResizeObserver){observer=new ResizeObserver(resize);observer.observe(stage);}
    window.SKY_BACK?.push(layer,()=>close(false));
  }
  function bind(scroller,img,link,spots,current){
    const trigger=document.createElement('button');
    trigger.type='button';trigger.className='lv-print';
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-label',T('放大 · ','Enlarge · ')+img.alt);
    trigger.innerHTML=lens;trigger.prepend(img);
    const item={trigger,img,link,spots:spots||[],current,scroller};
    let held=false;
    trigger.addEventListener('pointerdown',()=>{held=false;});
    trigger.addEventListener('contextmenu',()=>{held=true;});
    trigger.onclick=e=>{if(!held || !e?.detail)open(item,e);};
    if(active){
      active=item;update();
      // A corrected count can move a jewel from one side to the centre.
      if(anchor?.id)show(item.spots.find(p=>p.id===anchor.id)||item.spots[0]||null);
    }
    return trigger;
  }
  return {bind,loading,close,isOpen:()=>!!active};
};
