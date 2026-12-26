/* Live keepsake. Only the catalog portrait, three original charms and their setting may be drawn.
   No camera frame, user-supplied text, nickname or viewer identifier enters the file. */
window.ChanceMemento=(()=>{
  'use strict';
  const styles={
    kiss:['#ffb8c9','#ed356b'],paw:['#ffe7b2','#ffaa41'],iris:['#e3d1ff','#9975ff']
  };
  const setting={
    halo:'#aa5fc98a',pearl:'#ffacef68',shadow:'#351433a0',gold:'#ffe3b8',petal:'#dbb6fd2b',
    sparkle:'#fffdf4',glint:'#fff3d7',rim:'#fffde9',ink:'#fff9f1'
  };
  const portrait='assets/images/gallery/01.jpg';
  const path=id=>'channel/jewels/'+id+'.webp';
  const lily=path('iris-lily');
  const thanks=en=>en?'Thank you for being here':'謝謝你陪我聽歌';
  const size=1080, height=1440;
  const dateText=at=>{
    const parts=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Taipei'}).formatToParts(at);
    const values=Object.fromEntries(parts.map(p=>[p.type,p.value]));
    return [values.year,values.month,values.day].join('.');
  };
  // This is a keepsake of the whole show, independent of the animation's
  // combo timer. Among equally frequent gifts, centre the flower if earned.
  const hasFlower=counts=>Number.isSafeInteger(counts.iris) && counts.iris>=3;
  const idsFor=counts=>Object.keys(styles).filter(k=>Number.isSafeInteger(counts[k]) && counts[k]>0)
    .sort((a,b)=>counts[b]-counts[a] || (hasFlower(counts)?Number(b==='iris')-Number(a==='iris'):0));
  const chain=t=>[t*size,800+205*Math.sin((t+.095)*Math.PI)-65*t];
  // Drawing and hit testing share the same coordinates in the exported JPEG.
  function placement(ids){
    const layout=ids.length>2?[[.465,300,-.05],[.76,225,.17],[.18,198,-.18]]:
      ids.length===2?[[.38,310,-.09],[.70,257,.2]]:[[.50,331,.03]];
    return layout.map(([u,d,turn],i)=>{
      const [x,y]=chain(u);
      return {id:ids[i]||'star',x,y,d,turn};
    });
  }
  function spots(counts){
    return placement(idsFor(counts)).map(({id,x,y,d})=>{
      const bloom=id==='iris' && hasFlower(counts);
      return {id,x,y:y+(bloom?d*.1:0),size:bloom?d*1.32:d};
    });
  }
  function paint(c,{startedAt,counts,en},assets){
    const W=size,H=height, date=dateText(startedAt),ids=idsFor(counts);
    const [tint,color]=styles[ids[0]]||['#fee2bc','#daaa7d'];
    function glow(x,y,r,fill){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,fill);g.addColorStop(1,fill.slice(0,7)+'00');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    function star(x,y,r,fill,slant=0){
      c.save();c.translate(x,y);c.rotate(slant);c.beginPath();c.moveTo(0,-r);
      const q=r*.085;
      c.quadraticCurveTo(q,-q,r,0);c.quadraticCurveTo(q,q,0,r);
      c.quadraticCurveTo(-q,q,-r,0);c.quadraticCurveTo(-q,-q,0,-r);
      c.fillStyle=fill;c.fill();c.restore();
    }
    function pendant(x,y,d,jewel){
      // Place the butterfly's tail on the pearl, including in the side slots.
      // Work in the 331 px centre charm's coordinate space.
      const scale=Math.min(.95,d/331);
      c.save();c.translate(x,y-4);c.scale(scale,scale);
      glow(0,52,260,setting.halo);
      glow(0,53,184,setting.pearl);
      c.save();
      c.shadowColor=setting.shadow;c.shadowBlur=23;c.shadowOffsetY=12;
      if(assets[lily])c.drawImage(assets[lily],-216,-28,432,224);
      else {
        // A slow optional image must not block saving the photograph.
        // A fine foil setting uses the same footprint as the glass petals.
        c.save();c.translate(0,138);c.scale(1,.56);
        c.shadowBlur=0;c.shadowOffsetY=0;
        c.lineWidth=4;c.strokeStyle=setting.gold;c.fillStyle=setting.petal;
        for(let j=-4;j<=4;j++){
          c.save();c.rotate(j*.38);c.beginPath();c.moveTo(0,0);
          c.quadraticCurveTo(-62,-92,0,-188);c.quadraticCurveTo(62,-92,0,0);
          c.fill();c.stroke();c.restore();
        }
        c.restore();
      }
      c.translate(-7,52);c.rotate(-.145);
      c.drawImage(jewel,-126,-178,252,252);
      c.restore();
      star(70,-97,18,setting.sparkle,.24);star(-162,95,14,setting.glint);
      star(152,63,9,setting.rim);
      c.restore();
    }
    function textLine(s,font,y,fill,limit,spacing){
      c.font=font;c.fillStyle=fill;c.textBaseline='alphabetic';c.textAlign='center';
      const chars=Array.from(s),widths=chars.map(ch=>c.measureText(ch).width);
      const length=widths.reduce((a,b)=>a+b,0)+(chars.length-1)*spacing;
      c.save();c.translate(W/2,y);c.scale(Math.min(1,limit/length),1);
      let x=-length/2;
      chars.forEach((ch,i)=>{c.fillText(ch,x+widths[i]/2,0);x+=widths[i]+spacing;});
      c.restore();
    }
    c.save();
    const photo=assets[portrait];
    c.fillStyle='#afbfc9';c.fillRect(0,0,W,H);
    if(photo){
      c.drawImage(photo,0,0,photo.width,12,0,0,W,44);
      c.drawImage(photo,0,43,W,W*photo.height/photo.width);
    }
    const shade=c.createLinearGradient(0,0,0,H);
    for(const [at,fill] of [[0,'#f8eae477'],[.21,'#f8eae400'],[.47,'#14101c00'],[.7,'#100b1977'],[.87,'#100b1bec'],[1,'#110d1b']])shade.addColorStop(at,fill);
    c.fillStyle=shade;c.fillRect(0,0,W,H);
    glow(20,1320,700,color+'2e');
    glow(1000,990,620,color+'26');
    textLine('CHANCE','184px Didot, "Bodoni 72", Georgia, serif',181,'#19171d',972,16);

    // A curved chain with hand-placed catches of light. The most sent gift hangs lowest.
    c.save();c.globalCompositeOperation='screen';
    for(let strand=0;strand<2;strand++){
      c.lineWidth=strand?1.4:2.8;c.strokeStyle=strand?tint+'60':tint+'b0';c.beginPath();
      for(let i=-1;i<=201;i++){
        const [x,y]=chain(i/200);
        c.lineTo(x,y+strand*(i-87)*.83);
      }
      c.stroke();
    }
    const sparkleCount=ids.reduce((n,id)=>n+Math.min(5,counts[id]-1),0);
    for(let i=0;i<68+sparkleCount*4;i++){
      const u=(.16+i*.61803399)%1,[x,y]=chain(u);
      const dy=i<14?0:Math.cos(i*9.19)*Math.pow((i*.72)%1,1.35)*165;
      const r=i<8?14+i%3*8:2+i%8;
      star(x,y+dy,r,i<14?'#fff9e7':tint+'d0',i*.2);
      if(i<14)glow(x,y+dy,r*2.8,tint+'65');
    }
    c.restore();
    for(const {id,x,y,d,turn} of placement(ids)){
      const jewel=assets[path(id)],light=styles[id]||[tint,color];
      glow(x,y,d*.92,light[1]+'72');glow(x,y,d*.56,light[0]+'60');
      if(id==='iris' && jewel && hasFlower(counts)){
        pendant(x,y,d,jewel);
      }else if(jewel){
        c.save();c.translate(x,y);c.rotate(turn);
        c.shadowColor='#0e04186e';c.shadowBlur=25;c.shadowOffsetY=18;
        c.drawImage(jewel,-d/2,-d/2,d,d);c.restore();
        star(x+d*.215,y-d*.25,d*.11,setting.sparkle,.24);
      }else{
        star(x,y,126,light[0],.11);star(x,y,100,'#fffdf5',.11);star(x+122,y-68,39,'#fff9ed');
      }
    }
    textLine('LIVE  /  '+date,'84px Didot, "Bodoni 72", Georgia, serif',1236,tint,930,5);
    textLine(thanks(en),en?'italic 92px Georgia, serif':'96px "Songti TC", "Songti SC", "Heiti TC", serif',1365,setting.ink,944,en?0:7);
    c.restore();
  }
  function imageAt(url,required){
    return new Promise(resolve=>{
      const img=new Image();
      let done=false,timer=setTimeout(()=>finish(null),7000);
      function finish(result){
        if(done)return;
        done=true;clearTimeout(timer);img.onerror=img.onload=null;resolve(result);
      }
      // Load the flower in parallel. Limit additional waiting once the
      // portrait and charms are ready, even if the flower never responds.
      required?.then(rows=>{
        if(done)return;
        clearTimeout(timer);
        if(rows.some(([,asset])=>!asset))finish(null);
        else timer=setTimeout(()=>finish(null),800);
      });
      img.onload=()=>finish(url===lily && (img.naturalWidth!==432 || img.naturalHeight!==224)?null:img);
      img.onerror=()=>finish(null);
      // file: canvases may be tainted even by adjacent files. Embed card artwork offline.
      img.src=window.SKY_REHEARSAL && window.localMemento?.[url] || url;
    });
  }
  async function create({startedAt,counts,en}){
    counts={...counts};
    const files=[portrait,...idsFor(counts).map(path)];
    const required=Promise.all(files.map(async key=>[key,await imageAt(key)]));
    const flower=hasFlower(counts)?imageAt(lily,required):null;
    const assets=Object.fromEntries(await required);
    if(files.some(file=>!assets[file]))throw Error('Card artwork unavailable');
    if(flower)assets[lily]=await flower;
    const c=document.createElement('canvas');c.width=size;c.height=height;
    paint(c.getContext('2d'),{startedAt,counts,en},assets);
    const href=c.toDataURL('image/jpeg',.95);
    if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]/.test(href))throw Error('Export unavailable');
    const date=dateText(startedAt);
    const motif=assets[lily]?(en?'Moonwing on a glass flower':'月光蝶停在玻璃花上'):
      flower?(en?'Moonwing on gold petals':'月光蝶停在金色花瓣上'):'';
    const alt=[en?'Chance live keepsake':'成晞的直播紀念卡',date,motif,thanks(en)].filter(Boolean).join(' · ');
    return {href,alt,spots:spots(counts),filename:'CHANCE-LIVE-'+date+'.jpg'};
  }
  return {create,paint,spots};
})();
