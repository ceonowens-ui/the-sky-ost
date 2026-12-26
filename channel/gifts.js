/* CHANCE · live reactions（12/20 接進點數版 live-v2.js：點數未定，面板只寫「示範」，不寫免費）. The relay confirms a gift before it appears.
   One live canvas, with three small cut-glass icons cached for slow starts. */
window.ChanceGifts = function(root, send, T, totals, verify) {
  'use strict';
  const gifts = [
    {id:'kiss', zh:'星吻', en:'Star kiss', c:'#ff467e', glow:'#ffb1bd', notes:[659,988,1319]},
    {id:'paw', zh:'豆皮擊掌', en:'High five', c:'#ff9946', glow:'#ffe5a8', notes:[523,784,1047]},
    {id:'iris', zh:'月光蝶', en:'Moonwing', c:'#9673ff', glow:'#bcefff', notes:[784,1175,1568]}
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const button = root.querySelector('.lv-stk'), video = root.querySelector('video');
  const layer = document.createElement('div');
  layer.className='gift-layer';
  layer.innerHTML='<canvas aria-hidden="true"></canvas><div class="gift-receipt cg" hidden>'+
    '<span class="gift-info"><span class="gift-details" role="status" aria-atomic="true">'+
    '<span class="gift-by" dir="auto"></span><span class="gift-caption"></span><b class="gift-count" role="img" hidden></b></span>'+
    '<button class="gift-fold" type="button" hidden></button></span>'+
    '<button class="gift-again" type="button" hidden>'+T('再送','Again')+'</button></div>';
  root.appendChild(layer);
  const sheet=document.createElement('div');
  sheet.className='gift-sheet';sheet.hidden=true;
  sheet.lang=T('zh-Hant','en');
  const forHost=T('送給成晞','For Chance');
  sheet.innerHTML='<section role="dialog" aria-modal="true" aria-label="'+T('直播禮物','Live gifts')+'"><header><b>'+forHost+'</b><span>'+T('示範・點數未定','Demo · price TBD')+'</span><button type="button" aria-label="'+T('關閉','Close')+'">×</button></header><div class="gift-choices"></div></section>';
  root.appendChild(sheet);
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-expanded','false');
  const menuTitle=T('直播禮物','Live gifts');
  button.setAttribute('aria-label',menuTitle);
  const badge=document.createElement('span');
  badge.className='gift-badge';badge.setAttribute('aria-hidden','true');
  badge.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'+
    '<path class="time" d="M12 5v7l5 3"/><path class="tick" d="M5.5 12l4.5 4.5 8.5-9"/><path class="alert" d="M12 5v8m0 5v.2"/></svg>';
  button.appendChild(badge);
  const notice=document.createElement('span');
  notice.className='gift-notice';notice.setAttribute('role','status');
  root.appendChild(notice);
  const canvas=layer.querySelector('canvas'),ctx=canvas.getContext('2d');
  const caption=layer.querySelector('.gift-caption'), by=layer.querySelector('.gift-by');
  const countTag=layer.querySelector('.gift-count');
  const receipt=layer.querySelector('.gift-receipt'), again=layer.querySelector('.gift-again');
  const fold=layer.querySelector('.gift-fold');
  fold.title=T('收起禮物特效','Dismiss gift effect');
  fold.setAttribute('aria-label',fold.title);
  const input=root.querySelector('.lv-in'), chat=root.querySelector('.lv-chat');
  let raf=0, active=null, audio, timer, opened=false, quietUntil=0, lastChime=-Infinity;
  // Local rehearsal posts can reach the room out of order. Keep receipts for
  // every gift, but let only the latest choice take the stage. Each tap has
  // its own key, including multiple taps on the same gift.
  let sequence=0, pending=null;
  // All counts come from confirmed events. Never leave a queue covering the chat.
  const label=g=>T(g.zh,g.en);
  const asset = (id,suffix='') => 'channel/jewels/'+id+suffix+'.webp';
  const ready = img => !!(img && img.complete && img.naturalWidth);
  const staticOnly=()=>reduced.matches || !!navigator.connection?.saveData;
  // Decode the large sheet separately. A late result can never promote an
  // old choice, replace another gift, restart the clock or play a sound.
  function release(g){
    g.sprite=g.turns=null;
  }
  function warm(g){
    stillFor(g);
    if(!ctx || g.sprite || staticOnly())return;
    gifts.forEach(other=>{if(other!==g)release(other);});
    const img=g.sprite=new Image();
    img.decoding='async';
    const done=()=>{
      if(g.sprite!==img)return;
      if(staticOnly() || !ready(img))release(g);
      else g.turns=img;
    };
    img.onerror=()=>{if(g.sprite===img)release(g);};
    if(!img.decode)img.onload=done;
    img.src=asset(g.id,'-motion');
    if(img.decode)img.decode().then(done,img.onerror);
    else if(ready(img))done();
  }
  // A flower belongs to this confirmed streak, never the whole room. Keep
  // the ordinary sparkle if decoding would make the landing feel late.
  function openLily(show,now){
    const cue=Math.max(show.start+410,now);
    const fits=at=>show.start+1000*show.until-at>=1150;
    if(show.static || staticOnly() || !fits(cue))return;
    const img=new Image();
    img.decoding='async';
    const done=()=>{
      if(active!==show || show.lily || show.static || staticOnly() || document.hidden ||
        !ready(img) || img.naturalWidth!==1728 || img.naturalHeight!==1120)return;
      const at=Math.max(cue,performance.now());
      if(at-cue>440 || !fits(at))return;
      show.lily=img;
      show.bloomAt=at;
      // Even a last-second third receipt gets a moment of contact.
      // Shorten its takeoff distance in proportion to the available time.
      show.takeoff=Math.min(.79,show.until-(at-show.start)/1000-.81);
    };
    if(!img.decode)img.onload=done;
    img.src=asset('iris','-bloom');
    if(img.decode)img.decode().then(done,()=>{});
    else if(ready(img))done();
  }
  // The picker and the stage share the same small Image, even on no-store
  // responses. A failed load gets another chance on the next interaction.
  function stillFor(g){
    if(g.still && !(g.still.complete && !g.still.naturalWidth))return;
    const img=g.still=new Image(), url=asset(g.id);
    img.alt='';img.decoding='async';
    img.onload=()=>{
      if(g.still!==img)return;
      paintChoice(g);
      if(active?.g===g && active.static)active.redraw();
    };
    img.onerror=()=>{
      if(g.still!==img)return;
      g.still=null;paintChoice(g);
    };
    img.src=window.SKY_REHEARSAL && window.localMemento?.[url] || url;
  }
  function paintChoice(g){
    if(!g.choice)return;
    const art=g.choice.querySelector('.gift-art');
    const gem=ready(g.still)?g.still:miniature(g);
    if(gem && art.firstChild!==gem)art.replaceChildren(gem);
  }
  // Keep confirmation independent of the stage. Swiping away a gift or
  // opening another panel cancels the show, but not its private receipt.
  const hints={
    waiting:T('確認中','Pending'), retry:T('查回條','Check'),
    missing:T('未收到','Missing'), done:T('已送達','Sent')
  };
  const state=g=>g.watch?.state || '';
  const locked=g=>state(g)==='waiting' || state(g)==='retry';
  const paused=g=>state(g)==='waiting' || !!g.watch?.shield;
  function feedback(g,n){
    const phase=state(g);
    if(phase==='missing' && (n || g.watch.keys.size>1)){
      const gap=g.watch.keys.size;
      return T('未到 '+gap,gap===1?'1 missing':gap+' short');
    }
    return phase==='done'?'':hints[phase];
  }
  function refresh(){
    const counts=totals?.() || {};
    for(const g of gifts){
      if(!g.choice)continue;
      const n=counts[g.id]||0,phase=state(g);
      const sent=g.choice.querySelector('.gift-total');
      const hint=feedback(g,n);
      sent.textContent=hint || (n?T('已送 '+n,'Sent '+n):'');
      sent.hidden=!sent.textContent;
      const prior=g.choice.querySelector('.gift-prior');
      prior.hidden=!n || !hint;
      prior.textContent=prior.hidden?'':T('已送 '+n,'Sent '+n);
      g.choice.dataset.check=phase;
      g.choice.setAttribute('aria-disabled',String(paused(g)));
      const action=phase==='retry'?T('查詢回條，','Check receipt for ')+label(g):
        phase==='waiting'?label(g)+' · '+hint:
        (phase==='missing'?T('還有 '+g.watch.keys.size+' 份尚未收到，','Not received yet: '+g.watch.keys.size+'. '):'')+T('送給成晞，'+g.zh,'Send '+g.en+' to Chance');
      g.choice.setAttribute('aria-label',action+
        (n?T('，這場已送 '+n+' 次',', sent '+n+' this live'):''));
    }
    const phase=['retry','missing','waiting','done'].find(p=>gifts.some(g=>state(g)===p)) || '';
    button.dataset.check=phase;
    button.setAttribute('aria-label',menuTitle+(phase?' · '+hints[phase]:''));
    if(active?.mine)paintAgain(active.g);
  }
  let checkId=0;
  function phaseFor(g,phase){
    const w=g.watch;
    clearTimeout(w.timer);
    w.state=phase;
    const settled=phase==='missing'||phase==='done';
    w.shield=settled && w.manual;
    refresh();
    notice.textContent=label(g)+' · '+g.choice.querySelector('.gift-total').textContent;
    if(!settled)return;
    function fade(){
      if(g.watch!==w || w.state!==phase)return;
      g.watch=null;refresh();
    }
    const duration=phase==='missing'?4800:2200;
    // A double tap on Check must stay a lookup even if the answer took
    // only 20 ms. This delay never applies to regular sends or Again.
    if(w.shield)w.timer=setTimeout(()=>{
      if(g.watch!==w || w.state!==phase)return;
      w.shield=false;refresh();w.timer=setTimeout(fade,duration-550);
    },550);
    else w.timer=setTimeout(fade,duration);
  }
  function track(g,key){
    if(!verify || !key)return;
    if(g.watch && !state(g)){
      g.watch.keys.add(key);
      return;
    }
    const stale=!!g.watch;
    clearTimeout(g.watch?.timer);
    const w=g.watch={keys:new Set([key]),state:''};
    if(stale)refresh();
    // Timely arrivals don't flash a badge or lock the next tap.
    w.timer=setTimeout(()=>{
      if(g.watch!==w)return;
      phaseFor(g,'waiting');
      w.timer=setTimeout(()=>inspect(g,w,1),1600);
    },600);
  }
  function retire(g,keys){
    if(pending?.g!==g)return;
    for(const key of keys)pending.keys.delete(key);
    if(!pending.keys.size && !active){pending=null;releaseBack();}
  }
  function confirm(key,id){
    if(!key)return;
    const g=gifts.find(item=>(!id || item.id===id) && item.watch?.keys.has(key));
    if(!g)return;
    // Keep normal rapid sends intact. Once the picker shows Pending, a
    // late arrival updates the line in place. A duplicate is always silent.
    if(!id || (opened && state(g)))retire(g,[key]);
    const w=g.watch;
    w.keys.delete(key);
    if(w.keys.size){
      if(w.state==='missing')phaseFor(g,'missing');
      return;
    }
    clearTimeout(w.timer);
    if(w.state)phaseFor(g,'done');
    else g.watch=null;
  }
  function inspect(g,w,attempt){
    if(g.watch!==w || !w.keys.size)return;
    clearTimeout(w.timer);
    if(w.state!=='waiting')phaseFor(g,'waiting');
    // From here on even the original packet must be silent. A returned
    // receipt never claims the Back step or takes over a more recent gift.
    retire(g,w.keys);
    w.check=++checkId;w.attempt=attempt;w.asked=new Set(w.keys);
    w.timer=setTimeout(()=>{
      if(g.watch!==w || w.state!=='waiting')return;
      if(attempt===1)inspect(g,w,2);
      else phaseFor(g,'retry');
    },2000);
    verify.send({t:'fxCheck',check:w.check,gift:g.id,keys:[...w.keys]});
  }
  function checked(m){
    const g=gifts.find(item=>item.id===m.gift),w=g?.watch;
    if(!w?.check || m.check!==w.check || !locked(g) || !Array.isArray(m.received) ||
       m.received.some(k=>!w.asked.has(k)) || new Set(m.received).size!==m.received.length ||
       !m.receipt?.gifts || (m.received.length && !(Number.isSafeInteger(m.receipt.gifts[g.id]) && m.receipt.gifts[g.id]>=m.received.length)))return;
    w.check=0;
    verify.sync(m.receipt.gifts);
    for(const k of m.received)w.keys.delete(k);
    if(!w.keys.size)phaseFor(g,'done');
    else if(w.attempt===2)phaseFor(g,w.firstMiss?'missing':'retry');
    else w.firstMiss=true;
  }
  function resetChecks(){
    notice.textContent='';
    if(!gifts.some(g=>g.watch))return;
    for(const g of gifts){clearTimeout(g.watch?.timer);g.watch=null;}
    refresh();
  }
  // Keep the exact counts in the viewer's UI, outside the saved photograph.
  function recap(slot,counts){
    const sent=gifts.filter(g=>counts[g.id]>0).sort((a,b)=>counts[b.id]-counts[a.id]);
    if(!sent.length)return;
    const row=document.createElement('div');
    row.className='lv-gift-summary';
    row.setAttribute('role','img');
    row.setAttribute('aria-label',forHost+' · '+sent.map(g=>label(g)+' ×'+counts[g.id]).join(' · '));
    const title=document.createElement('span');
    title.textContent=T('我送的','Sent');
    row.appendChild(title);
    const list=document.createElement('span');
    for(const g of sent){
      const item=document.createElement('b'),url=asset(g.id);
      item.style.backgroundImage='url("'+(window.SKY_REHEARSAL && window.localMemento?.[url] || url)+'")';
      item.textContent='×'+counts[g.id];
      item.title=label(g);
      list.appendChild(item);
    }
    row.appendChild(list);
    slot.appendChild(row);
  }
  // The picker and the resulting show use the same Back entry. No history
  // writes for broadcasts or repeat taps. A missing first ack must expire.
  let holding=false,ackTimer,turn=0;
  function releaseBack(){
    if(!holding || opened)return;
    holding=false;
    clearTimeout(ackTimer);
    window.SKY_BACK?.done('live-gifts');
  }
  function hidePicker(focus){
    sheet.hidden=true;opened=false;button.setAttribute('aria-expanded','false');
    if(focus && !button.disabled)button.focus({preventScroll:true});
  }
  function dismiss(focus=false){
    if(!opened && !holding && !active?.mine)return false;
    pending=null;
    if(opened)hidePicker(focus);
    if(active?.mine)finish();
    releaseBack();
    return true;
  }
  function choose(g){
    if(paused(g))return;
    if(state(g)==='retry'){
      g.watch.manual=true;g.watch.firstMiss=false;inspect(g,g.watch,1);
      return;
    }
    if(g.watch?.keys.size>=100 && !state(g))return;
    if(!video.muted)try{
      audio ||= new (window.AudioContext||window.webkitAudioContext)();
      audio.resume().catch(()=>{});
    }catch{}
    const now=performance.now();
    let key;
    if(window.SKY_REHEARSAL){
      if(pending?.g!==g || now-pending.last>5000)pending={g,keys:new Set()};
      key='fx-'+(++sequence);
      pending.last=now;
      pending.keys.add(key);
      if(pending.keys.size>100)pending.keys.delete(pending.keys.values().next().value);
    }
    if(!send(g.id,key)){pending?.keys.delete(key);return;}
    track(g,key);
    if(active && (active.g!==g || !active.mine))finish();
    if(!active)warm(g);
    if(opened){
      hidePicker(true);
      clearTimeout(ackTimer);
      if(!active && holding){
        const choice=pending;
        ackTimer=setTimeout(()=>{
          if(!active && pending===choice){pending=null;releaseBack();}
        },5000);
      }
    }
  }
  // These two buttons are reused. A press begun on the previous gift must
  // neither send nor dismiss a different one that has since taken its place.
  function bindReceipt(control,action){
    let press,keyboard;
    const start=()=>control===again && active && locked(active.g)?null:turn;
    control.addEventListener('pointerdown',e=>{
      press=e.button>0 || e.isPrimary===false?null:start();
    });
    control.addEventListener('pointercancel',()=>{press=null;});
    control.addEventListener('keydown',e=>{if(!e.repeat && (e.key===' ' || e.key==='Enter'))keyboard=start();});
    control.addEventListener('blur',()=>{keyboard=undefined;});
    control.onclick=e=>{
      const from=e?.detail?press:keyboard;press=keyboard=undefined;
      if(!active?.mine || opened || (from!==undefined && from!==turn))return;
      action();
    };
  }
  bindReceipt(again,()=>{if(!locked(active.g))choose(active.g);});
  bindReceipt(fold,()=>dismiss(true));
  function singlePress(e){
    if(e.repeat && (e.key==='Enter' || e.key===' '))e.preventDefault();
  }
  for(const control of [again,fold,button,sheet])control.addEventListener('keydown',singlePress);
  function bindChoice(g,b){
    let press;
    const start=()=>{press=paused(g)?null:state(g);};
    b.addEventListener('pointerdown',start);
    b.addEventListener('pointercancel',()=>{press=null;});
    b.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ') && !e.repeat)start();});
    b.addEventListener('blur',()=>{press=undefined;});
    b.onclick=()=>{
      const from=press;press=undefined;
      if(!opened || (from!==undefined && from!==state(g)))return;
      choose(g);
    };
  }
  button.addEventListener('click',()=>{
    if(opened)return dismiss(true);
    stopVisit();
    const choices=sheet.querySelector('.gift-choices');
    for(const g of gifts){
      if(!g.choice){
        const b=g.choice=document.createElement('button');
        b.type='button';
        b.style.setProperty('--tint',g.c);b.style.setProperty('--lit',g.glow);
        b.innerHTML='<span class="gift-art" aria-hidden="true"></span><span class="gift-title">'+label(g)+'</span><span class="gift-prior" hidden></span><span class="gift-total" hidden></span>';
        b.dataset.gift=g.id;
        bindChoice(g,b);choices.appendChild(b);
      }
      stillFor(g);paintChoice(g);
    }
    refresh();
    opened=true;sheet.hidden=false;button.setAttribute('aria-expanded','true');
    if(!holding && window.SKY_BACK){
      holding=true;
      window.SKY_BACK.push('live-gifts',()=>dismiss(true));
    }
    choices.firstElementChild.focus({preventScroll:true});
  });
  sheet.addEventListener('click',e=>{if(e.target===sheet || e.target.closest('header button'))dismiss(true);});
  sheet.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !e.isComposing && e.keyCode!==229){e.stopPropagation();if(!e.repeat)dismiss(true);}
    if(e.key==='Tab'){
      const buttons=[...sheet.querySelectorAll('button')];
      const at=buttons.indexOf(document.activeElement);
      e.preventDefault();buttons[(at+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
    }
  });
  function chime(g){
    if(!audio || video.muted || audio.state!=='running' || performance.now()-lastChime<350)return;
    lastChime=performance.now();
    g.notes.forEach((hz,i)=>{
      const tone=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.085;
      tone.frequency.value=hz;tone.connect(gain);gain.connect(audio.destination);
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.026,t+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.72);tone.start(t);tone.stop(t+.74);
    });
  }
  const tau=2*Math.PI, {sin,cos,pow,exp}=Math;
  const clamp=x=>Math.min(1,Math.max(0,x)), ease=x=>1-pow(1-clamp(x),3);
  function smooth(x){
    x=clamp(x);
    return x*x*(3-2*x);
  }
  // Extending a streak during its exit must not rewind fade, position
  // and scale in one frame. Blend back from the current exit progress.
  function exitProgress(show,t){
    const extra=show.recall?show.recall.amount*(1-smooth((t-show.recall.at)/.42)):0;
    return clamp(Math.max(0,1-(show.until-t)/.79)+extra);
  }
  function extend(show,t){
    const until=Math.min(5,t+1.45);
    if(until<=show.until)return;
    const from=exitProgress(show,t);
    show.until=until;
    show.recall=null;
    if(from>0)show.recall={at:t,amount:from-exitProgress(show,t)};
  }
  // A few facets, drawn once per shape. This also works offline with no
  // WebP support. Coordinates are relative to the centre of a 100-unit box.
  function miniature(g){
    if(g.icon)return g.icon;
    const icon=document.createElement('canvas');
    icon.width=icon.height=300;
    const c=icon.getContext('2d');
    if(!c?.createLinearGradient)return null;
    c.scale(3,3);c.translate(50,50);
    c.lineJoin='round';
    const ruby=['#f975ac','#9e064e','#ffccd5','#ff225c','#660938','#ff94be','#ffeff5'];
    const peach=['#ff9366','#ce4643','#ffebad','#ff764b','#a4293f','#ffcda1','#fff5da'];
    const lilac=['#bd93ff','#6629af','#ffc9fd','#a27cf7','#422164','#e9cdff','#fff7ff'];
    const ice=['#4ecef6','#2173c0','#ccffff','#76cfff','#2b4193','#afefff','#ffffff'];
    function polygon(points,fill){
      c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.closePath();c.fillStyle=fill;c.fill();
    }
    function stone(x,y,angle,points,palette,rim=3){
      c.save();c.translate(x,y);c.rotate(angle);
      const gold=c.createLinearGradient(-12,-18,13,20);
      ['#b6754b','#fff4db','#ca815c','#fff7e1','#ebae7b'].forEach((v,i)=>gold.addColorStop(i/4,v));
      polygon(points,palette[0]);
      c.lineWidth=rim*2;c.strokeStyle=gold;c.stroke();
      const cut=points.map(([x,y])=>[x*.48,y*.48]);
      const light=[-2,1];
      for(let i=0;i<points.length;i++){
        const next=(i+1)%points.length;
        polygon([points[i],points[next],cut[i]],palette[i%7]);
        polygon([points[next],cut[next],cut[i]],palette[(i+3)%7]);
        polygon([cut[i],cut[next],light],palette[(i*2+5)%7]);
      }
      c.restore();
    }
    function spark(x,y,r){
      c.save();c.translate(x,y);c.scale(r,r);
      polygon([[0,-1.2],[.14,-.15],[1,0],[.14,.15],[0,1.2],[-.14,.15],[-1,0],[-.14,-.15]],'#fffdf0');
      c.restore();
    }
    if(g.id==='kiss'){
      stone(0,-3,-.08,[[0,-17],[10,-26],[23,-28],[33,-22],[38,-12],[36,1],[29,12],[0,39],[-28,12],[-36,1],[-38,-12],[-33,-22],[-23,-28],[-10,-26]],ruby,3.8);
      c.beginPath();c.arc(3,42,4.3,0,tau);c.fillStyle='#ffe3c9';c.fill();
      spark(25,-29,12);spark(-36,4,7);
    }else if(g.id==='paw'){
      const oval=Array.from({length:10},(_,i)=>[9*cos(i*tau/10),11.8*sin(i*tau/10)]);
      for(const d of [-1,1]){
        stone(32*d,-11,d*.49,oval,ruby,1.9);
        stone(12*d,-26,d*.14,oval,ruby,2.1);
      }
      stone(0,17,-.07,[[0,-17],[9,-14],[21,-1],[22,8],[16,16],[7,17],[0,15],[-10,17],[-19,14],[-22,4],[-18,-5],[-8,-15]],peach);
      spark(-17,-37,8);spark(19,26,11);
    }else{
      for(const d of [-1,1]){
        c.save();c.scale(d,1);
        stone(21,-15,0,[[-18,10],[-15,-3],[-6,-13],[5,-19],[19,-22],[20,-11],[15,4],[4,12],[-11,16]],lilac,2.5);
        stone(17,14,0,[[-14,-12],[0,-12],[12,-8],[15,4],[11,15],[2,17],[-8,11],[-14,1]],ice,2.5);
        c.strokeStyle='#ffeac1';c.lineWidth=1.6;
        c.beginPath();c.moveTo(0,-9);c.quadraticCurveTo(2,-24,10,-30);c.stroke();
        for(let i=0;i<5;i++){
          c.beginPath();c.arc(0,-11+i*7,4.4-i*.29,0,tau);c.fillStyle=i%2?'#f4b77a':'#fff1d4';c.fill();
        }
        c.restore();
      }
      spark(-27,-31,10);spark(0,-5,9);spark(25,28,7);
    }
    return g.icon=icon;
  }
  function flare(x,y,r,a,spin=0) {
    if(a<.01 || r<=0)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(spin);ctx.globalAlpha=clamp(a);
    ctx.beginPath();ctx.moveTo(0,-r);
    const q=r*.065;
    ctx.quadraticCurveTo(q,-q,r,0);ctx.quadraticCurveTo(q,q,0,r);
    ctx.quadraticCurveTo(-q,q,-r,0);ctx.quadraticCurveTo(-q,-q,0,-r);
    ctx.fillStyle='white';ctx.fill();ctx.restore();
  }
  function jewel(g,x,y,size,angle,frame,alpha=1) {
    if(size<1 || alpha<=0)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=clamp(alpha);
    if(active.turns){
      let f=(Math.floor(frame)%36+36)%36;
      ctx.drawImage(active.turns,(f%6)*384,Math.floor(f/6)*384,384,384,-size/2,-size/2,size,size);
    }else{
      const image=ready(g.still)?g.still:miniature(g);
      if(image)ctx.drawImage(image,-size/2,-size/2,size,size);
    }
    ctx.restore();
  }
  // Rim coordinates and lighting follow the glass in 製作/bloom.cpp.
  const lilyLight={pearl:'#ffe3b5cc',rose:'#fc87ac57',edge:'#9956fa00',rings:['#c8e8ff','#ffe1b3']};
  const facets=[[-.408,.027],[.21,-.11],[.428,.04],[-.24,-.097],[.325,.12],[-.35,.134]];
  // 20 views of a hinged three-tier glass lily. Keep the flower low,
  // behind the butterfly, while its reflection spreads out below it.
  function drawLily(img,age,x,y,width,alpha){
    const f=Math.floor(19*clamp((age-.09)/.64));
    const w=width*(.46+.54*ease(age/.55)),h=w*224/432;
    y+=(width-w)*.16;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const r=w*.54;
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,lilyLight.pearl);light.addColorStop(.34,lilyLight.rose);light.addColorStop(1,lilyLight.edge);
    ctx.globalAlpha=alpha;ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);
    for(let j=0;j<2;j++){
      const p=clamp((age-.19-j*.33)/1.35);
      if(!p || p===1)continue;
      ctx.beginPath();ctx.ellipse(x,y+w*.185,w*(.04+.49*ease(p)),w*.071*ease(p),0,0,tau);
      ctx.strokeStyle=lilyLight.rings[j];ctx.lineWidth=1.6-p;
      ctx.globalAlpha=alpha*.83*sin(Math.PI*p);ctx.stroke();
    }
    ctx.globalAlpha=alpha;ctx.globalCompositeOperation='source-over';
    ctx.drawImage(img,(f%4)*432,Math.floor(f/4)*224,432,224,x-w/2,y-h/2,w,h);
    if(f>=16){
      ctx.globalCompositeOperation='lighter';
      for(let j=0;j<facets.length;j++){
        const [dx,dy]=facets[j];
        const glint=pow(Math.max(0,cos((age-.72-j*.145)*5)),10);
        flare(x+w*dx,y+w*dy,w*.069*glint,alpha,.18+age*.23);
      }
    }
    ctx.restore();
  }
  function paintAgain(g){
    const busy=locked(g);
    again.setAttribute('aria-disabled',String(busy));
    again.textContent=busy?T('稍候','Wait'):T('再送','Again');
    again.setAttribute('aria-label',busy?label(g)+' · '+hints[state(g)]:T('再送一次'+g.zh+'給成晞','Send another '+g.en+' to Chance'));
  }
  function paintReceipt(){
    const {g,mine,name,count}=active;
    by.textContent=mine?forHost:name;
    caption.textContent=label(g)+(mine && count>1?' ×'+count:'');
    countTag.hidden=mine || count<2;
    if(!mine){
      countTag.classList.toggle('many',count>=10);
      countTag.textContent=countTag.hidden?'':count>999?'×999+':'×'+count;
      countTag.setAttribute('aria-label',T('連送 '+count+' 份',count+' in a row'));
    }
    fold.hidden=again.hidden=!mine;
    if(mine)paintAgain(g);
    receipt.hidden=false;
  }
  function celebrate(g) {
    chime(g);
    if(!reduced.matches)try{navigator.vibrate?.(10);}catch{}
  }
  function finish(){
    cancelAnimationFrame(raf);clearTimeout(timer);
    active?.observer?.disconnect();
    active?.watch?.disconnect();
    if((document.activeElement===again || document.activeElement===fold) && !button.disabled)button.focus({preventScroll:true});
    const mine=active?.mine;
    // The room still counts late receipts. Only a new choice may start the
    // next effect. While switching pieces, retain the *new* choice's keys.
    if(mine && pending?.g===active.g)pending=null;
    active=null;root.classList.remove('gifting','visiting');
    receipt.hidden=fold.hidden=again.hidden=countTag.hidden=true;
    countTag.textContent=caption.textContent=by.textContent='';
    countTag.setAttribute('aria-label','');
    layer.style.opacity='';
    canvas.width=canvas.height=1;
    quietUntil=performance.now()+4500;
    if(mine)releaseBack();
  }
  // Other viewers only borrow the gap below the controls. The receipt
  // never participates in chat layout, even on phones with a short display.
  const band=root.querySelector('.lv-stars'),low=root.querySelector('.lv-low');
  const focus=root.querySelector('.lv-focus'),heart=root.querySelector('.lv-heart');
  function stopVisit(){
    if(active && !active.mine)finish();
  }
  function visitBusy(){
    return document.hidden || opened || document.activeElement===input ||
      ['clean','keyboard','reading','typing','disconnected','video-wait'].some(k=>root.classList.contains(k)) ||
      heart.classList.contains('hundred') || root.querySelector('.lv-resume')?.hidden===false ||
      root.querySelector('.lv-detail')?.open || root.querySelector('.lv-replies')?.open ||
      root.querySelector('.lv-poll')?.open || root.querySelector('.lv-gs')?.classList.contains('on') ||
      chat.scrollHeight-chat.clientHeight-chat.scrollTop>28;
  }
  const tile=76;
  function placeVisit(){
    if(!band?.getBoundingClientRect || !root.getBoundingClientRect)return true;
    const area=band.getBoundingClientRect(),base=root.getBoundingClientRect();
    const overlaps=r=>r && r.width>0 && r.height>0 && r.right>area.left && r.left<area.right;
    const pin=focus.hidden?null:focus.getBoundingClientRect(),lower=low.getBoundingClientRect();
    const top=Math.ceil(overlaps(pin)?Math.max(area.top,pin.bottom+6):area.top);
    const end=overlaps(lower)?Math.min(lower.top-6,area.bottom):area.bottom;
    const width=Math.min(218,Math.floor(area.width)-16);
    if(width<200 || end-top<Math.max(tile,receipt.offsetHeight||0))return false;
    const x=Math.round(area.left-base.left)+6,y=top-base.top;
    layer.style.setProperty('--visit-x',x+'px');
    layer.style.setProperty('--visit-y',y+'px');
    layer.style.setProperty('--visit-width',width+'px');
    return true;
  }
  // Same small stone as the picker. Preserve the large decoded atlas for
  // the viewer's own next gift. All highlights stay inside a 76px tile.
  function drawVisit(show,t){
    const {g,count}=show;
    const dpr=Math.min(2,devicePixelRatio||1),pixels=Math.round(tile*dpr);
    if(canvas.width!==pixels || canvas.height!==pixels)canvas.width=canvas.height=pixels;
    ctx.setTransform(pixels/tile,0,0,pixels/tile,0,0);ctx.clearRect(0,0,tile,tile);
    const still=show.static,enter=still?1:ease(t/.38),leave=still?0:clamp((t-show.until+.36)/.36);
    const pulse=still?1:clamp((t-(show.boost-show.start)/1000)/.74);
    const flash=count>1?sin(Math.PI*pulse):0;
    const x=37-7*(1-enter),y=38+(still?0:2*cos(t*5))+3*(1-enter);
    const size=56*(.74+.26*enter+.08*flash);
    const light=ctx.createRadialGradient(x,y,0,x,y,37);
    light.addColorStop(0,g.glow);light.addColorStop(.54,g.c+'94');light.addColorStop(1,g.c+'00');
    ctx.fillStyle=light;ctx.fillRect(0,0,tile,tile);
    jewel(g,x,y,size,still?0:-.24*(1-enter)+.08*sin(t*4),0);
    if(!still){
      const u=clamp((t-.16)/.93);
      for(let i=0;i<14;i++){
        const a=4.75*u+.17*i-.98;
        flare(x+29*cos(a),y+25*sin(a),i===13?8:2.7,sin(Math.PI*u)*i/13,a);
      }
      if(count>=3 && flash>.01)for(let i=0;i<10;i++){
        const a=tau*i/10+pulse*.4,d=20+10*ease(pulse);
        flare(x+cos(a)*d,y+sin(a)*d,i%2?3:6,flash,a);
      }
      flare(x+15,y-15,10,clamp(1-Math.abs(t-.58)*5),.18);
    }
    layer.style.opacity=String(enter*(1-leave*leave));
  }
  function visitState(){
    if(visitBusy())return 'busy';
    if(holding || active || performance.now()<quietUntil)return 'wait';
    return placeVisit()?'ready':'short';
  }
  function visit(g,name,sender){
    if(!placeVisit())return;
    const start=performance.now();
    const show=active={g,name,sender,mine:false,start,count:1,boost:-Infinity,until:2.65,static:!ctx||staticOnly()};
    function measure(){
      if(active===show && (visitBusy() || !placeVisit()))finish();
    }
    function draw(now){
      if(active!==show)return;
      const t=Math.max(0,(now-start)/1000);
      if(t>=show.until || visitBusy())return finish();
      if(!window.ResizeObserver && !placeVisit())return finish();
      if(!show.static && staticOnly()){
        show.static=true;
        timer=setTimeout(()=>{if(active===show)finish();},(show.until-t)*1000);
      }
      drawVisit(show,t);
      if(!show.static)raf=requestAnimationFrame(draw);
    }
    show.redraw=()=>{
      if(active!==show || !ctx)return;
      cancelAnimationFrame(raf);raf=requestAnimationFrame(draw);
    };
    stillFor(g);
    layer.style.setProperty('--glow',g.glow);
    layer.style.setProperty('--tint',g.c);
    layer.style.setProperty('--visit-pad',ctx?'62px':'16px');
    layer.style.opacity=show.static?'1':'0';
    root.classList.add('visiting');paintReceipt();
    if(window.ResizeObserver){
      show.observer=new window.ResizeObserver(measure);
      for(const node of [band,focus,low,receipt])if(node)show.observer.observe(node);
    }
    if(window.MutationObserver){
      show.watch=new window.MutationObserver(measure);
      show.watch.observe(root,{attributes:true,subtree:true,attributeFilter:['class','open','hidden']});
    }
    if(show.static)timer=setTimeout(()=>{if(active===show)finish();},show.until*1000);
    show.redraw();
  }
  function begin(g,name,mine,sender){
    ++turn;
    clearTimeout(ackTimer);
    const start=performance.now();
    const simple=!ctx || staticOnly();
    const show=active={g,name,mine,sender,count:1,start,boost:-Infinity,until:simple?2.8:3.55,static:simple};
    function scheduleEnd(){
      clearTimeout(timer);
      timer=setTimeout(()=>{if(active===show)finish();},Math.max(0,start+show.until*1000-performance.now()));
    }
    show.scheduleEnd=scheduleEnd;
    show.redraw=()=>{
      if(!ctx || active!==show)return;
      cancelAnimationFrame(raf);
      raf=requestAnimationFrame(draw);
    };
    warm(g);
    if(g.turns && !simple){show.turns=g.turns;show.spinAt=0;}
    paintReceipt();
    layer.style.setProperty('--glow',g.glow);root.classList.add('gifting');
    if(mine)celebrate(g);
    // Keep the receipt available when canvas drawing is unavailable.
    if(!ctx){scheduleEnd();return;}
    const rng=simple?[]:Array.from({length:84},(_,i)=>({a:i*2.39996,r:.22+Math.random()*.85,s:2+Math.random()*7,life:1.55+Math.random()*1.65}));
    function draw(now) {
      if(active!==show)return;
      const t=Math.max(0,(now-start)*.001);
      if(t>=show.until)return finish();
      const W=layer.clientWidth||root.clientWidth,H=layer.clientHeight||root.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
      if(!W||!H)return finish();
      if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
        canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
      const receiptTop=receipt.offsetTop || H*.81;
      const size=Math.min(W*.57,H*.295,282),cx=W*.5,cy=Math.min(H*.646,receiptTop-size*.62-8);
      if(show.static || staticOnly()){
        show.static=true;show.turns=show.lily=null;release(g);
        jewel(g,cx,cy,size*.82,0,0);
        // One redraw on rotation or still-image load, no idle drawing loop.
        if(!show.observer && window.ResizeObserver){
          show.observer=new window.ResizeObserver(show.redraw);
          show.observer.observe(layer);
        }
        scheduleEnd();
        return;
      }
      // Start at the same angle as the still, even if decoding took a second.
      // Don't change the texture when it is about to fade out.
      if(!show.turns && g.turns && show.until-t>1.05){
        show.turns=g.turns;show.spinAt=t;
      }
      const spin=t-(show.spinAt||0);
      // Each pendant takes its own path, with a short overlap of incoming light and outward sparks.
      const intro=ease(t/.68);
      const age=show.lily?(now-show.bloomAt)*.001:-1;
      const path=show.lily?1-(1-show.takeoff/.79)*smooth(age/.48):1;
      const exit=exitProgress(show,t);
      const out=path===1?exit:clamp(1-(1-exit)/path);
      const end=1-out*out;
      const pulse=(now-show.boost)/1000;
      const bloom=age>0?smooth(age/.29):0;
      const flight=age>0?smooth(age/.67):0;
      const lift=smooth((out-.08)/.92);
      const land=flight*(1-lift);
      const width=Math.min(size*1.53,W*.87);
      const flowerY=Math.min(cy+size*.22,receiptTop-width*.26-9)+sin(age*3.6)*size*.014;
      const u=Math.max(0,t-.49);
      let x=cx+Math.min(W*.235,size*.62)*(1-intro), y=cy+size*.255*(1-intro)-path*out*out*H*.18;
      let scale=(.46+.54*intro)*(1+.21*exp(-4*u)*sin(u*12)),angle=.34*(1-intro)-.06*sin(t*3);
      if(g.id==='kiss'){
        scale+=.103*pow(Math.max(0,cos((t-1.12)*7)),7);
        y-=sin(t*4)*5;
      }else if(g.id==='paw'){
        y-=Math.abs(sin(t*7))*Math.min(42,size*.23)*exp(-u*2);
        angle+=.19*sin(t*7)*exp(-.64*u);
        for(let j=0;j<5;j++){
          const p=clamp((t-j*.126)/1.2);
          jewel(g,W*(.15+.145*j),receiptTop-12-H*.07*j-p*42,Math.min(55,size*.32)*sin(Math.PI*p),j%2?.25:-.25,0,.88*(1-p));
        }
      }else{
        x+=sin(t*3.9)*Math.min(W,size*2.4)*(.14*(1-intro)+.08+out*.23*path);
        y+=cos(t*5)*size*.1-path*out*out*H*.15;angle-=.23*cos(3.9*t);
      }
      if(pulse>=0 && pulse<.6)scale+=.18*exp(-5*pulse)*sin(14*pulse);
      if(bloom){
        // Ease into a loop over the bud, touch the pearl as it opens,
        // linger with a slower wingbeat, then leave the flower in place.
        const arc=sin(Math.PI*flight);
        const settle=age-.67;
        const bob=settle>0?.045*exp(-6*settle)*sin(14*settle):0;
        angle+=(-.15+.089*sin(age*4)-angle)*land+.28*arc;
        scale*=1-.33*land-.17*arc;
        const tail=size*scale*.21;
        x+=(cx+sin(angle)*tail-x)*land+size*.285*arc;
        y+=(flowerY-width*.065-cos(angle)*tail+size*bob-y)*land-size*.344*arc;
      }
      y=Math.min(y,receiptTop-size*scale*.51-7);
      const r=size*(.9+.46*exp(-5*u))*intro;
      const halo=ctx.createRadialGradient(x,y,0,x,y,Math.max(1,r));
      halo.addColorStop(0,g.glow+'e6');halo.addColorStop(.39,g.c+'88');halo.addColorStop(1,g.c+'00');
      ctx.globalAlpha=end;ctx.fillStyle=halo;ctx.fillRect(0,0,W,H);
      ctx.globalCompositeOperation='lighter';
      // A double strand of light, alternately in front of and behind the stone.
      function trails(front) {
        const strand=1-bloom*.94;
        if(strand<.08)return;
        for(let j=0;j<2;j++)for(let k=0;k<78;k++){
          const a=t*4.2+j*Math.PI-k*.027,depth=sin(a);
          if((depth>0)!==front)continue;
          const px=x+cos(a)*size*.68*intro;
          const py=y+depth*size*.19+cos(a)*size*.23;
          ctx.fillStyle=k<6?'#fff8ef':g.glow;
          ctx.globalAlpha=(1-k/78)*.52*end*intro*strand;
          ctx.beginPath();ctx.arc(px,py,(1-k/96)*2.55,0,tau);ctx.fill();
          if(k===0)flare(px,py,13,end*intro*strand,.2);
        }
      }
      trails(false);
      if(show.count>1 && pulse>=0 && pulse<1){
        const burst=show.count>=3, points=burst?36:18;
        for(let i=0;i<points;i++){
          const a=tau*i/points+.36*ease(pulse)+(show.count%2)*.22;
          const d=(.26+ease(pulse)*(burst?.78:.44))*(i%2?.82:1)*size;
          const px=x+cos(a)*d,py=y+sin(a)*d*.73;
          const alpha=(1-pulse)*end*intro*(1-bloom*.5);
          flare(px,py,i%3?4:12,alpha,a+pulse);
          if(burst && i%6===0)jewel(g,px,py,size*.155*sin(pulse*3.14),a+.6,spin*23+i,alpha*(1-bloom));
        }
      }
      for(const p of rng) {
        const f=clamp((t-.43)/p.life),dist=(.19+ease(f)*1.65)*p.r*size;
        const x1=cx+cos(p.a)*dist,y1=cy+sin(p.a)*dist+.38*size*f*f;
        const bright=(1-f)*(.53+.47*sin(p.a+17*t))*clamp(f*30);
        flare(x1,y1,p.s*(1+.72*sin(t*8+p.a)),1.55*bright*end*(1-.74*bloom),p.a+t);
      }
      if(g.id==='kiss'){
        for(let i=0;i<90;i++){
          const a=i*tau/90,s=size*(.043+.018*ease(u));
          flare(cx+s*16*pow(sin(a),3),cy-s*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),4,clamp(u*3)*(1-clamp(u-.35))*.75);
        }
      }
      ctx.globalCompositeOperation='source-over';
      if(bloom)drawLily(show.lily,age,cx,flowerY,width,bloom*(1-smooth(out/.91)));
      if(g.id==='iris')for(const d of [-1,1]) {
        jewel(g,x+d*size*(.64+.14*sin(t*5)),y+size*(.19*cos(t*4+d)-.21-.27*Math.min(u,2.8)),size*.23*intro,.4*d,spin*32+d*6,end*.9*(1-bloom));
      }
      const wingFrame=spin*31-Math.max(0,Math.min(age-.55,spin))*19;
      jewel(g,x,y,size*scale*(1-.69*out),angle,g.id==='iris'?wingFrame:spin*19,end);
      ctx.globalCompositeOperation='lighter';trails(true);
      for(let j=0;j<5;j++){
        const a=j*2.43+.32;
        flare(x+cos(a)*size*.33*(1-.33*land),y+sin(a)*size*.29*(1-.33*land),26*pow(Math.max(0,sin(t*7+j*4)),4)*(1-.47*bloom),end*intro,.24);
      }
      // Catch the upper bevel, leaving the stone's centre visible at the beat.
      flare(x+size*.24,y-size*.21,size*.22,Math.max(0,1-Math.abs(t-.55)*6),.17);
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      raf=requestAnimationFrame(draw);
    }
    raf=requestAnimationFrame(draw);
  }
  function receive(id,name,mine,sender,key) {
    const g=gifts.find(item=>item.id===id);
    if(mine && key && window.SKY_REHEARSAL &&
       (pending?.g!==g || !pending?.keys.delete(key) || performance.now()-pending.last>5000))return;
    if(!g||document.hidden||root.classList.contains('clean')||document.activeElement===input ||
       root.classList.contains('keyboard'))return;
    if(!mine && (holding || visitBusy()))return;
    const now=performance.now();
    // The name alone is not a unique identity. Never combine two guests with the same name.
    if(active && active.g===g && active.mine===mine && (mine || (sender && sender===active.sender))){
      active.count++;active.boost=Math.max(active.start+410,now);
      if(mine) {
        extend(active,(now-active.start)/1000);
        if(g.id==='iris' && active.count===3)openLily(active,now);
        if(active.static)active.scheduleEnd();
        celebrate(g);
      }
      paintReceipt();
      return;
    }
    if(!mine){
      if(!active && now>=quietUntil)visit(g,name,sender);
      return;
    }
    if(active)finish();
    begin(g,name,mine,sender);
  }
  function clear(){
    pending=null;dismiss();if(active)finish();quietUntil=0;lastChime=-Infinity;
    gifts.forEach(release);
    if(audio){audio.close().catch(()=>{});audio=null;}
  }
  input.addEventListener('focus',()=>{pending=null;dismiss();stopVisit();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  return {receive,clear,dismiss,refresh,recap,stopVisit,visitState,confirm,checked,resetChecks};
};
