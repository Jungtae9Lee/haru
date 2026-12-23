import {motion,drawShadow} from './character-motion.mjs';
export function drawMotion(ctx,role,side,x,mode,seconds){
  ctx.save();
  ctx.translate(x,115);
  if(side!==role.row)ctx.scale(-1,1);
  ctx.drawImage(motion(role,mode,seconds,false),-52,-90);
  ctx.restore();
}
const atlases = [
  {src:new URL('./pixels/concept-motion.png',import.meta.url).href, width:104, height:102, foot:90},
  {src:new URL('./pixels/flower-lute.png',import.meta.url).href, width:112, height:98, foot:88},
  {src:new URL('./pixels/tea-perfume.png',import.meta.url).href, width:112, height:98, foot:88},
  {src:new URL('./pixels/map-camera.png',import.meta.url).href, width:112, height:98, foot:88}
];

const roles = [
  ['reader','책갈피 독서가','접어 둔 책장 속 한 구절','익숙함 · 여운 · 자세히',.68,22],
  ['key','골목지기','문을 열면 반가운 그 거리','익숙함 · 순간 · 한눈에',.68,72],
  ['flower','꽃 산책자','늘 걷던 길에 오늘 핀 꽃','익숙함 · 순간 · 자세히',.66,72],
  ['lute','현악기 악사','귓가에 맴도는 낯선 멜로디','발견 · 여운 · 자세히',.96,0],
  ['tea','찻집지기','단골집 창가에 남은 노을','익숙함 · 여운 · 한눈에',1.22,0],
  ['perfume','조향사','낯선 골목에서 맡은 첫 향기','발견 · 순간 · 자세히',.63,58],
  ['map','길잡이','모퉁이를 돌자 펼쳐진 바다','발견 · 순간 · 한눈에',1.2,4],
  ['camera','사진가','처음 본 바다의 여운','발견 · 여운 · 한눈에',.79,0]
].map(([key,name,type,taste,hit,reach],i)=>({key,name,type,taste,hit,reach,row:i%2,atlas:atlases[Math.floor(i/2)]}));

export function roleFor(card){
  return roles.find(role=>role.type===card.typeName || role.taste===card.taste?.join(' · ')) ?? roles[0];
}
const loads = new Map();
export function loadSprites(cast){
  return Promise.all(cast.map(({atlas})=>{
    if(!loads.has(atlas)){
      const img=new Image();
      loads.set(atlas,new Promise((resolve,reject)=>{
        img.onload=()=>{atlas.image=img;resolve()};
        img.onerror=()=>{loads.delete(atlas);reject(new Error('sprite'))};
        img.src=atlas.src;
      }));
    }
    return loads.get(atlas);
  }));
}
function ramp(t,a,b){
  const p=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return p*p*(3-2*p);
}
const castColors = new Map([
  ['강화','#ffc45b'], ['보호','#80e1ff'], ['회복','#8eeda6'], ['가속','#c39aff']
]);
const tintedSheets = new WeakMap();
function castSheet(image,color){
  let sheets=tintedSheets.get(image);
  if(!sheets){sheets=new Map();tintedSheets.set(image,sheets)}
  if(!sheets.has(color)){
    const sheet=document.createElement('canvas');
    sheet.width=image.naturalWidth;sheet.height=image.naturalHeight;
    const brush=sheet.getContext('2d');
    brush.drawImage(image,0,0);
    brush.globalCompositeOperation='source-in';
    brush.fillStyle=color;brush.fillRect(0,0,sheet.width,sheet.height);
    sheets.set(color,sheet);
  }
  return sheets.get(color);
}
function sprite(ctx,role,side,col,x,y,angle=0,image=role.atlas.image){
  const {width,height,foot}=role.atlas;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);
  if(side!==role.row)ctx.scale(-1,1);
  ctx.drawImage(image,col*width,role.row*height,width,height,-Math.floor(width/2),-foot,width,height);
  ctx.restore();
}
function drawImpact(ctx,age,book){
  const x=book?175:68, y=82, direction=book?1:-1;
  const ink=book?'#8d283b':'#92521d', color=book?'#ef5759':'#ffbd3f';
  function pixel(dx,dy,w,h,fill){
    ctx.fillStyle=fill;
    ctx.fillRect(Math.round(x+direction*dx-w/2),Math.round(y+dy-h/2),w,h);
  }
  if(age<.10){
    const radius=age<.05?6:4;
    pixel(0,0,radius*2+3,3,ink);pixel(0,0,3,radius*2+3,ink);
    pixel(0,0,radius*2,2,color);pixel(0,0,2,radius*2,color);
    pixel(0,0,5,5,'#fff1c7');
  }
  const progress=Math.min(1,age/(book ? .36 : .30));
  const rays=book?[[18,-9],[12,-19],[23,3],[9,12],[-5,-12]]:[[20,-15],[28,-3],[15,12],[6,-19],[-8,-11],[-9,8]];
  for(const [i,[dx,dy]] of rays.entries()){
    const distance=.2+.8*ramp(progress,0,1);
    const drift=book?8*progress*progress:3*progress*progress;
    const size=progress<.78?3:1;
    const px=dx*distance,py=dy*distance+drift;
    if(book){
      pixel(px,py,size+2,size,i%2?ink:'#a67c55');
      pixel(px,py-1,size+1,Math.max(1,size-1),i%2?color:'#fff0cb');
    }else{
      for(let j=0;j<(progress<.68?4:2);j++){
        pixel(px-dx*j*.043,py-dy*j*.043,2,2,j===0?'#fff3b0':color);
      }
    }
  }
}
function petals(ctx,t,x,y){
  for(const [dx,dy,size] of [[17,-17,3],[-7,-24,2],[22,-5,2]]){
    const px=Math.round(x+dx*t),py=Math.round(y+dy*t+14*t*t);
    const width=t>.6?size:size+2;
    ctx.fillStyle='#a97d50';ctx.fillRect(px,py,width,3);
    ctx.fillStyle='#ffedc6';ctx.fillRect(px+1,py-1,width-1,3);
  }
}
function wave(ctx,x,y,r,color){
  ctx.fillStyle=color;
  for(let i=-8;i<=8;i++){
    const a=i*Math.PI/19;
    ctx.fillRect(Math.round(x+(1-Math.cos(a))*r*.7),Math.round(y+Math.sin(a)*r),2,3);
  }
}
function sunsetRing(ctx,t){
  const flight=ramp(t,.48,1.22);
  const cx=81+73*flight, cy=70-9*Math.sin(Math.PI*flight);
  const radius=3+13*ramp(t,.48,.83);
  ctx.globalAlpha=1-ramp(t,1.22,1.5);
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48, x=radius*Math.cos(a), y=radius*.46*Math.sin(a);
    ctx.fillStyle=i<48?'#f49a66':'#ffe4a3';
    ctx.fillRect(Math.round(cx+x*.91+y*.4),Math.round(cy+y*.91-x*.4),2,2);
  }
  ctx.globalAlpha=1;
}
function fragrance(ctx,t,nozzleX){
  const age=t-.54, spread=ramp(age,0,.15), lift=ramp(age,.12,.46);
  ctx.globalAlpha=1-lift;
  // The narrow mint jet opens into three lilac lobes against the target.
  for(let i=0;i<10;i++){
    const width=Math.round(i*.28)+1;
    ctx.fillStyle=i<6?'#abdcca':'#c8b3dd';
    ctx.fillRect(Math.round(nozzleX-i*2*spread),Math.round(74-width/2-lift*4),3,width);
  }
  for(const [dx,dy] of [[-1,-4],[-4,3],[-9,-1]]){
    const x=Math.round(nozzleX-(17-dx)*spread),y=Math.round(74+dy*spread-lift*9);
    const size=Math.round(2+3*spread);
    ctx.fillStyle='#a38bb7';ctx.fillRect(x-size,y-2,size*2,5);
    ctx.fillStyle='#e1c9ec';ctx.fillRect(x-size+1,y-4,size*2-2,6);
  }
  ctx.globalAlpha=1;
}
function drawTide(ctx,t){
  const travel=ramp(t,.46,1.2);
  const front=96+71*travel;
  const width=Math.round(4+29*ramp(t,.46,.78));
  const height=3+10*ramp(t,.46,.86);
  ctx.globalAlpha=1-ramp(t,1.2,1.52);
  for(let i=0;i<width;i++){
    const fraction=i/width;
    const crest=height*Math.exp(-(((fraction-.81)/.19)**2));
    const trail=3+2*Math.sin(fraction*9-t*12);
    const x=Math.round(front-width+i),h=Math.round(crest+trail);
    ctx.fillStyle='#377f9a';ctx.fillRect(x,115-h,1,h);
    ctx.fillStyle='#8bdbd0';ctx.fillRect(x,115-h,1,3);
    if(fraction>.61){ctx.fillStyle='#fff1d6';ctx.fillRect(x,114-h,1,2)}
  }
  if(t>1.18){
    const p=ramp(t,1.18,1.49);
    ctx.fillStyle='#cbf3e3';
    for(const [dx,dy] of [[-7,-8],[1,-13],[8,-6]])ctx.fillRect(Math.round(167+dx*p),Math.round(106+dy*p),2,2);
  }
  ctx.globalAlpha=1;
}
function drawAfterglow(ctx,t,x){
  const lock=ramp(t,.79,.91),fade=ramp(t,.98,1.35);
  const halfWidth=Math.round(35-5*lock+2*fade);
  const halfHeight=Math.round(45-4*lock);
  ctx.globalAlpha=1-fade;
  for(const side of [-1,1])for(const vertical of [-1,1]){
    const px=Math.round(x+side*halfWidth),py=75+vertical*halfHeight;
    ctx.fillStyle='#b66c45';
    ctx.fillRect(side<0?px:px-7,py,9,3);ctx.fillRect(px,vertical<0?py:py-6,3,8);
    ctx.fillStyle=t<.92?'#fff2bf':'#ffd88c';
    ctx.fillRect(side<0?px:px-7,py,8,2);ctx.fillRect(px,vertical<0?py:py-6,2,7);
  }
  ctx.globalAlpha=1;
}
function attackFx(ctx,role,t,x){
  const age=t-role.hit;
  switch(role.key){
    case 'reader':
      if(t>=.5 && t<.91){
        const tip=x+44;
        const length=(175-tip)*(ramp(t,.5,.68)-ramp(t,.78,.91));
        ctx.fillStyle='#c94439';
        for(let d=0;d<length;d+=2)ctx.fillRect(Math.round(tip+d),Math.round(82+3*Math.sin(d/7-t*17)),3,3);
      }
      if(age>=0&&age<.36)drawImpact(ctx,age,true);
      break;
    case 'key':
      if(age>=0&&age<.3)drawImpact(ctx,age,false);
      break;
    case 'flower':
      if(age>=0&&age<.36)petals(ctx,age/.36,168,57);
      break;
    case 'lute':
      if(t>=.5&&t<1.12){
        const p=ramp(t,.5,.96),front=169-97*p;
        ctx.globalAlpha=1-ramp(t,.96,1.12);
        wave(ctx,front,81,8+12*p,'#d9a9ef');wave(ctx,front+8,81,6+9*p,'#ffda78');
      }
      break;
    case 'tea':
      if(t>=.48&&t<1.5)sunsetRing(ctx,t);
      break;
    case 'perfume':
      if(t>=.54&&t<1)fragrance(ctx,t,x-34);
      break;
    case 'map':
      if(t>=.46&&t<1.52)drawTide(ctx,t);
      break;
    case 'camera':
      if(t>=.79&&t<1.35)drawAfterglow(ctx,t,53);
      break;
  }
}

function line(ctx,points,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.stroke();
}
function skillFx(ctx,role,side,x,dir,t,effect){
  const pulse=Math.sin(Math.PI*ramp(t,.2,1.5));
  if(pulse<=0)return;
  ctx.save();
  ctx.globalAlpha=Math.min(1,pulse*2);
  if(effect==='강화'){
    // Energy gathers at the prop before the next empowered hit.
    const cx=x+dir*17,cy=78;
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3-.4+t*.7,dx=Math.cos(angle),dy=Math.sin(angle);
      const r=26-15*pulse;
      line(ctx,[[cx+dx*(r+7),cy+dy*(r+7)],[cx+dx*r,cy+dy*r]],'#ffb552',3);
    }
    line(ctx,[[cx-6,cy],[cx,cy-8],[cx+6,cy],[cx,cy+8],[cx-6,cy]],'#fff0ad',2);
  }else if(effect==='보호'){
    const cx=x+dir*(18+8*pulse);
    ctx.fillStyle='#71cce866';
    const pts=[[cx,63],[cx+dir*16,68],[cx+dir*14,88],[cx,100],[cx-dir*13,88],[cx-dir*15,68],[cx,63]];
    line(ctx,pts,'#b5f6fa',2);ctx.fill();
    line(ctx,[[cx,68],[cx,94]],'#dcffff',1);
  }else if(effect==='회복'){
    for(let i=0;i<5;i++){
      const step=(t*.82+i*.22)%1;
      const cx=Math.round(x-22+i*11),cy=Math.round(112-step*50);
      ctx.fillStyle=i%2?'#8cdeac':'#d7ffce';
      ctx.fillRect(cx-4,cy,9,3);ctx.fillRect(cx-1,cy-3,3,9);
    }
  }else if(effect==='가속'){
    for(let i=2;i>0;i--){
      ctx.globalAlpha=.21*pulse;
      sprite(ctx,role,side,2,x-dir*(8+i*6)*pulse,115);
    }
    ctx.globalAlpha=pulse;
    for(let i=0;i<3;i++){
      const end=x-dir*(23+i*2);
      line(ctx,[[end-dir*(8+9*pulse),78+i*7],[end,78+i*7]],'#d9c3ff',2);
    }
  }
  ctx.restore();
}
export function motionHit(frame,cast){
  return frame.kind==='attack'?(cast[frame.actor]?.hit??.68):frame.kind==='skill' ? .5 : 0;
}

// The actor uses its original study's coordinates. Mirror the whole scene when
// the bracket places that actor on the opposite side, including its projectiles.
export function paintArena(ctx,cast,frame,t,castTime=t,reducedMotion=false,idleTime=0){
  ctx.clearRect(0,0,240,136);ctx.imageSmoothingEnabled=false;
  const actor=frame.actor===1?1:0,role=cast[actor],other=cast[1-actor];
  const side=role.row,dir=side?-1:1,start=side?182:53,target=side?53:182;
  const attack=frame.kind==='attack',skill=frame.kind==='skill',hit=motionHit(frame,cast);
  const extension=attack?Math.min(hit,.66):.52;
  const move=ramp(t,.17,extension)-ramp(t,Math.max(hit+.12,.96),1.56);
  const recoil=attack?ramp(t,hit,hit+.07)-ramp(t,hit+.16,hit+.4):0;
  const distance=attack?role.reach:skill&&frame.effect==='가속'?12:0;
  const x=start+dir*distance*move;
  const pose=frame.kind==='start'||t<.13||t>1.56?0:t<Math.min(extension,.5)?1:t<Math.max(.93,hit+.07)?2:3;
  ctx.save();
  if(side!==actor){ctx.translate(240,0);ctx.scale(-1,1)}
  // In battle the shadow marks only the active fighter, following their feet.
  if(pose && (attack || skill))drawShadow(ctx,Math.round(x),115);
  const hurt=other.atlas===atlases[3]&&recoil>.05?4:0;
  if(recoil===0)drawMotion(ctx,other,1-side,target,0,idleTime);
  else sprite(ctx,other,1-side,hurt,target+dir*6*recoil,115,dir*.08*recoil);
  if(!pose && !move)drawMotion(ctx,role,side,start,0,idleTime);
  else sprite(ctx,role,side,pose,x,115);
  if(skill){
    const color=castColors.get(frame.effect);
    const glow=ramp(castTime,hit-.14,hit)*(1-ramp(castTime,hit+.035,hit+.32));
    if(color && glow>0){
      ctx.save();
      ctx.globalAlpha=glow*(reducedMotion ? .36 : .86);
      sprite(ctx,role,side,pose,x,115,0,castSheet(role.atlas.image,color));
      ctx.restore();
    }
  }
  if(attack)attackFx(ctx,role,t,x);
  if(skill)skillFx(ctx,role,side,x,dir,t,frame.effect);
  ctx.restore();
  // Report the same screen coordinate used by the sprite, including mirrored casts.
  return side===actor ? Math.round(x) : ctx.canvas.width-Math.round(x);
}
