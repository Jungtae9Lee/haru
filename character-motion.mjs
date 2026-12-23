// Canvas renderers from Haru motion v2. Each character owns its offscreen layers.
const createCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
const factories={};
export function drawShadow(ctx,x,y,radius=21){
 ctx.save();
 ctx.fillStyle='#d2dce7';
 ctx.beginPath();
 ctx.ellipse(x,y,radius,2.4,0,0,Math.PI*2);
 ctx.fill();
 ctx.restore();
}

factories.flower=function(img){

function flower(g,img){
 const layer=()=>{const c=createCanvas(112,98);c.width=112;c.height=98;return c.getContext('2d')}
 const raw=layer(),base=layer(),bloom=layer(),leaf=layer(),palm=layer()
 raw.drawImage(img,0,0,112,98,0,0,112,98)
 const data=raw.getImageData(0,0,112,98)
 for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>127?255:0
 for(let y=85;y<90;y++)for(let x=25;x<85;x++)if(x<41||x>68||(x>52&&x<57))data.data[(y*112+x)*4+3]=0
 base.putImageData(data,0,0)
 const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const ink='#241310',gold='#f9c578',olive='#777634',hair='#4d3031'
 const limits=[62,60,60,59,59,59,59,60,60,61,60,59,59,59,59,60,61,62,67,67,67,67,68,69,71,73,75]
 for(let y=13;y<=39;y++){
   let x=limits[y-13]
   bloom.drawImage(base.canvas,x,y,87-x,1,x,y,87-x,1)
 }
 for(let y=43;y<=51;y++){
  const x=[71,69,68,67,67,66,66,66,66][y-43]
  leaf.drawImage(base.canvas,x,y,81-x,1,x,y,81-x,1)
 }
 for(let y=55;y<=62;y++)palm.drawImage(base.canvas,61,y,8,1,61,y,8,1)
 base.clearRect(59,10,32,25)
 base.clearRect(64,34,28,19)
 box(base,59,23,2,1,ink)
 const right=[61,62,63,64,65,66,67,68,69,69,68,67,66,65,65,65,65,65,65,65,64,64,64,64,64,65,65,66,66,67]
 for(let y=24;y<=53;y++){
   const x=y<35?59:64,r=right[y-24]
   box(base,x,y,r-x+1,1,ink)
   if(y<=33)box(base,x,y,r-x-1,1,y===27||y===28?olive:y===33?'#b6752b':gold)
   if(y===34){box(base,59,y,3,1,hair);box(base,63,y,3,1,'#bf7a33')}
 }
 for(let y=54;y<=78;y++){
   const x=y<=64?62:y<=72?62:64
   const end=y<65?68:78
   base.clearRect(x,y,end-x,1)
   if(y<65)box(base,x,y,end-x,1,y===54?ink:'#807545')
   else if(y<73)box(base,x,y,7,1,ink)
   else box(base,x,y,4,1,ink)
   if(y>=65&&y<72)box(base,x,y,5,1,y>=69?'#dfbe8a':'#93864f')
   if(y>=74)box(base,64,y,2,1,'#e69d30')
   if(y>=76)box(base,64,y,2,1,'#eaa338')
 }
 return function draw(t,blink,sw,rest=false,old=false,joy=0,wilt=0,drop=0){
   g.clearRect(0,0,112,98);g.imageSmoothingEnabled=false
   if(rest){g.drawImage(raw.canvas,0,0);return}
   const cycle=t%2880,up=+(cycle>=520&&cycle<2050),lift=+(cycle>=350&&cycle<2200)
   const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
   const dip=ease(sw/870)-ease((sw-1910)/860)
   const lean=ease((sw-265)/630)-ease((sw-1780)/705)
   const sniff=sw>1100&&sw<1570?1:0
   const headX=Math.round(lean*2),headY=Math.round(lean*2+3*wilt)-up-sniff
   const sway=Math.round(.9*Math.sin(2*Math.PI*t/2880))
   const dx=Math.round(9*wilt-3*joy)+Math.round(sway*(1-dip)+dip*(old?6:5)),dy=Math.round(22*wilt-8*joy)+Math.round((old?18:15)*dip)-lift-sniff
   const grip=59-lift-Math.round(2*joy)+Math.round((old?4:3)*dip),gripX=65+Math.round(dip)
   g.drawImage(base.canvas,0,73,112,25,0,73,112,25)
   g.drawImage(base.canvas,0,46,112,27,0,46-lift,112,27+lift)
   box(g,46,43-lift,16,4,ink);box(g,60,45-lift,5,7,ink)
   g.drawImage(base.canvas,0,15,112,31,headX,15+headY,112,31)
   const closed=wilt>.65||sw>745&&sw<1930
   if(closed||blink>=0&&blink<185){
     for(const xx of [53,61]){
       const x=xx+headX
       box(g,x-1,39+headY,3,4,'#fcc5a2')
       if(!closed&&(blink<42||blink>145))box(g,x,40+headY,2,2,ink)
       else {box(g,x-1,41+headY,3,1,ink);if(closed)box(g,x-1,40+headY,1,1,ink)}
     }
   }
   const y0=31+dy,y1=grip+18+Math.round(dip*2)
   function stem(y){
     const r=Math.min(1,Math.max(0,(grip-y)/(grip-y0)))
     return Math.round(gripX+(5+dx)*r*(0.6+0.4*r)+.010*Math.max(0,y-grip)**2)
   }
   const leafY=Math.round(47-4*joy+6*wilt+dip*(old?7:6))-lift
   g.drawImage(leaf.canvas,(wilt>0?66:stem(leafY))-65,leafY-47)
   for(let y=wilt>0?grip-4:y0;y<=y1;y++){
    const x=stem(y)
    box(g,x-3,y,y===y1?5:6,1,ink)
    if(y<y1)box(g,x-2,y,3,1,y<grip?'#99a33b':'#879133')
    if(y<y1-1)box(g,x,y,1,1,'#b1b94e')
   }
   g.drawImage(palm.canvas,gripX-65,grip-59)
   if(wilt>0){
     const endX=73+dx,endY=25+dy
     for(let k=0;k<3;k++)for(let q=0;q<=50;q++){
       const u=q/50,v=1-u
       const X=Math.round(gripX*v*v+2*u*v*(67+4*wilt)+endX*u*u),Y=Math.round(grip*v*v+2*u*v*(36-6*wilt)+endY*u*u)
       if(Y>grip-4)continue
       box(g,X-2+k,Y-2+k,5-2*k,5-2*k,[ink,'#889639','#adba4e'][k])
     }
   }
   g.drawImage(bloom.canvas,dx,dy)
   if(drop>0){
    for(let j=0;j<11;j++){
     const edge=[81,79,78,77,76,76,76,76,76,75,75][j]
     g.clearRect(edge+dx,29+j+dy,88-edge,1)
     if(j<5)box(g,edge-1+dx,29+j+dy,1,1,ink)
    }
   }
   const frame=g.getImageData(0,0,112,98),out=new Uint32Array(frame.data.buffer)
   const stack=[112*41+56],seen=new Uint8Array(out.length)
   while(stack.length){
    const i=stack.pop()
    if(seen[i]||!out[i])continue
    seen[i]=1;stack.push(i-112,i+112,i-1,i+1)
   }
   for(let i=0;i<out.length;i++)if(!seen[i])out[i]=0
   g.putImageData(frame,0,0)
 }
}
const W=104,H=102
const clamp=x=>Math.min(1,Math.max(x,0)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x)),r=Math.round
const c=createCanvas(112,98),g=c.getContext('2d'),draw=flower(g,img)
const stage=createCanvas(W,H),s=stage.getContext('2d');s.imageSmoothingEnabled=false
const box=(x,y,w,h,col)=>{s.fillStyle=col;s.fillRect(r(x),r(y),w,h)}
const ink='#271a1b',gold='#f2a92b'
function star(x,y,d){
 if(d<=0)return
 box(x-d,y,2*d+1,1,gold);box(x,y-d,1,2*d+1,gold)
 if(d>=3)box(x-1,y-1,3,3,'#ffcf44')
 box(x,y,1,1,'#fffde2')
}
function pose(i,t,showShadow){
 s.clearRect(0,0,W,H)
 const ramp=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const breath=(t*1200)%2880,up=+(breath>=350&&breath<2200)
 const win=i===1,loss=i===2
 if(showShadow)drawShadow(s,51,90)

 const joy=win?pulse(.55,1.04,3.8,4.38):0
 const wilt=loss?pulse(.63,1.63,3.87,4.64):0
 const drop=loss&&t>=1.74&&t<4.48
 draw(t*1200,t*1200-670,i?-9999:t*1200-1120,false,false,joy,wilt,drop)
 const lift=win?r(2*pulse(.68,1.03,1.2,1.51)):0
 if(showShadow)drawShadow(s,51,90)
 s.drawImage(c,0,0,112,72,-4,2-lift,112,72)
 s.drawImage(c,0,72,112,8,-4,74-lift,112,8+lift)
 s.drawImage(c,0,80,112,18,-4,82,112,18)
 if(!i)return
 function petal(x,y,k,scale){
   x=r(x);y=r(y)
   if(scale<.28)return
   const theta=k*.68,cs=Math.cos(theta),sn=Math.sin(theta)
   const a=3.3*scale,b=scale*(1.65+.85*Math.cos(k))
   for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
    const u=(i*cs+j*sn)/a,v=(j*cs-i*sn)/b
    const d=u*u+v*v
    if(d<1.1)box(x+i,y+j,1,1,d>.52?'#ca7739':v>.16?'#ffc782':'#ffd799')
   }
 }
 if(win){
   for(let j=0;j<11;j++){
    const f=clamp((t-.87-.085*j)/2.28)
    if(f===0||f===1)continue
    const side=j%3===1?1:-1
    const x=66+side*(side===1?21+4*(j%2):42+6*(j%3))*Math.min(1,f*3.2)+4*Math.sin(f*12+j)
    const y=16+66*f*f-8*Math.sin(Math.PI*f)+4*Math.cos(j)
    if(x>31&&x<67&&y>22&&y<51)continue
    petal(x,y,j+f*11,Math.min(1,f*9,(1-f)*6))
   }
   for(const [x,y,t0] of [[22,40,.9],[83,25,1.15],[38,19,1.38],[86,47,1.62],[27,63,1.9],[58,12,2.21]]){
    const f=clamp((t-t0)/.77);star(x,y-5*f,r(3*Math.sin(f*Math.PI)))
   }
   return
 }
 if(drop){
   const f=clamp((t-1.74)/1.81)
   petal(83+6*Math.sin(8*f)+2*f,57+30*f,8*f,1.55*(1-ramp(3.77,4.18)))
 }
 {
 if(t>.79&&t<1.21){box(24,36,2,6,'#b45f39');box(24,44,2,2,'#b45f39')}

 const cloud=pulse(1.84,2.24,4.25,4.68)
 if(cloud>0){
 s.globalAlpha=cloud;const h=8+r((1-cloud)*4)+up
 for(const [u,v,w,z] of [[39,0,23,4],[41,-2,18,6],[45,-5,10,6],[47,-6,6,2],[56,-3,4,4]])box(u,h+v,w,z,'#727e94')
 box(42,h-2,4,1,'#a5afbd');box(46,h-5,7,1,'#a5afbd')
 for(let k=0;k<3;k++){const f=(t*2+k*.34)%1;box(43+7*k,h+5+r(4*f),1,2,'#6d9ec7')}
 s.globalAlpha=1
 }
 }
}


 return (mode,time,showShadow)=>{
   pose(mode,time,showShadow)
   return stage
 }
};

factories.map=function(img){
function guide(g,img){
 const layer=()=>{const c=createCanvas(112,98);c.width=112;c.height=98;return c.getContext('2d')}
 const raw=layer(),base=layer(),map=layer(),head=layer()
 raw.drawImage(img,0,0,112,98,0,0,112,98)
 const data=raw.getImageData(0,0,112,98)
 for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>127?255:0
 for(let y=86;y<90;y++)for(let x=25;x<81;x++)if(x<42||x>69||(x>=53&&x<59))data.data[(112*y+x)*4+3]=0
 base.putImageData(data,0,0)
 const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 head.drawImage(base.canvas,0,0,112,39,0,0,112,39)
 base.clearRect(0,0,112,39)
 ;[46,50,53].forEach((x,i)=>{
   head.drawImage(base.canvas,x,39+i,24,1,x,39+i,24,1)
   box(base,x,39+i,65-x,1,'#372327')
   base.clearRect(65,39+i,12,1)
 })
 box(head,56,34,3,3,'#fdc69d');box(head,63,33,2,4,'#fdc69d')
 const edges=[69,65,54,53,53,53,53,49,48,48,48,48,48,48,48,49,51,52,52,52,53]
 edges.forEach((x,j)=>{
   const y=50+j
   map.drawImage(base.canvas,x,y,80-x,1,x,y,80-x,1)
   base.clearRect(x,y,80-x,1)
   if(x<67){
     box(base,x,y,68-x,1,'#352122')
     box(base,x,y,66-x,1,y<64?'#a96f4f':y<69?'#e1a373':'#996345')
     if(y<69)box(base,x,y,59-x,1,'#efb582')
   }
 })
 return function draw(t,blink,sw,rest=false,act=null){
  g.clearRect(0,0,112,98);g.imageSmoothingEnabled=false
  if(rest){g.drawImage(raw.canvas,0,0);return}
  const ease=v=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u)}
  const motion=(a,b,c,d)=>ease((sw-a)/(b-a))-ease((sw-c)/(d-c))
  if(!act)sw*=1.2;const read=act?act.read:motion(0,570,1960,2500),look=act?act.look:motion(2040,2530,3380,3860)
  const c=t%2880,up=+(c>=520&&c<2050),lift=+(c>=350&&c<2200)
  const hx=Math.round(2*look+read),hy=Math.round(2*read-look)-up
  g.drawImage(base.canvas,0,75,112,23,0,75,112,23)
  g.drawImage(base.canvas,0,70,112,5,0,70-lift,112,5+lift)
  g.drawImage(base.canvas,0,39,112,31,0,39-lift,112,31)
  if(read>.35){for(let j=0;j<6;j++){box(g,64,44+j-lift,3+j,1,"#392323");if(j>0)box(g,65,44+j-lift,j+1,1,"#c88e64")}}
  box(g,59,61-lift,1,8,"#b47c54");box(g,60,61-lift,1,8,"#ffd19e");box(g,57,66-lift,1,1,"#875539")
  g.drawImage(head.canvas,hx,hy)
  const closed=blink>=0&&blink<155||sw>2070&&sw<2220
  const glance=Math.round(motion(780,1030,1750,2010)*2-read+look)
  for(const x of [57,64]){
   const xx=x+hx+(act?0:glance),yy=34+hy+Math.round(read)
   if(closed)box(g,x+hx-1,yy+2,3,1,'#55322a')
   else box(g,xx,yy,1,3,'#38221e')
  }
  const raise=Math.round(5*read),tilt=act?act.tilt:Math.round(2*motion(840,1190,1550,1950))
  for(let x=48;x<78;x++){
    const y=50-lift-raise-Math.round(tilt*(x-53)/20)
    g.drawImage(map.canvas,x,50,1,21,x,y,1,21)
  }
  if(act?.flip){
   const img=g.getImageData(0,0,112,98),d=img.data,orig=d.slice()
   for(let x=54;x<=70;x++)for(let v=53;v<=67;v++){
    if(x<57&&v>=57&&v<=65||x>=69&&v>=56&&v<64)continue
    const y=v-lift-raise-Math.round(tilt*(x-53)/20),p=4*(112*y+x)
    if(d[p]<72&&d[p+1]<74||!d[p+3])continue
    const u=124-x,sy=120-v-lift-raise-Math.round(tilt*(u-53)/20),q=4*(112*sy+u)
    if(orig[q+3]&&(orig[q]>150||orig[q+2]>orig[q]))d.set(orig.slice(q,q+4),p);else d.set([249,209,154,255],p)
   }g.putImageData(img,0,0)
  }
  const frame=g.getImageData(0,0,112,98),out=new Uint32Array(frame.data.buffer)
  const stack=[112*40+58],seen=new Uint8Array(out.length)
  while(stack.length){const i=stack.pop();if(seen[i]||!out[i])continue;seen[i]=1;stack.push(i-112,i+112,i-1,i+1)}
  for(let i=0;i<out.length;i++)if(!seen[i])out[i]=0
  g.putImageData(frame,0,0)
 }
}
const W=104,H=102
const clamp=x=>Math.min(1,Math.max(x,0)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x)),r=Math.round
const c=createCanvas(112,98),g=c.getContext('2d'),draw=guide(g,img)
const stage=createCanvas(W,H),s=stage.getContext('2d');s.imageSmoothingEnabled=false
const box=(x,y,w,h,col)=>{s.fillStyle=col;s.fillRect(r(x),r(y),w,h)}
const ink='#271a1b',gold='#f2a92b'
function star(x,y,d){
 if(d<=0)return
 box(x-d,y,2*d+1,1,gold);box(x,y-d,1,2*d+1,gold)
 if(d>=3)box(x-1,y-1,3,3,'#ffcf44')
 box(x,y,1,1,'#fffde2')
}
function pose(i,t,showShadow){
 s.clearRect(0,0,W,H)
 const ramp=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const breath=(t*1200)%2880,up=+(breath>=350&&breath<2200)
 const win=i===1,loss=i===2
 if(showShadow)drawShadow(s,51,90)
 const read=win?pulse(.44,.9,1.52,1.93):pulse(.47,.86,3.45,4.21)
 const look=win?pulse(1.46,1.98,3.72,4.23):0
 const tilt=win?0:r(2*pulse(.65,1.04,1.17,1.47)-1*pulse(1.35,1.65,1.81,2.16)+2*pulse(2,2.26,2.44,2.88))
 const flip=loss&&t>=.83&&t<3.85
 draw(t*1200,loss&&t>2.27&&t<4.1?85:t*1200-560,i?-1:t*1200-1200,false,i?{read,look,tilt,flip}:null)
 const bounce=win?r(3*pulse(1.45,1.8,2.14,2.62)):0
 s.drawImage(c,0,0,112,73,-4,2-bounce,112,73)
 s.drawImage(c,0,73,112,7,-4,75-bounce,112,7+bounce)
 s.drawImage(c,0,80,112,18,-4,82,112,18)
 if(!i)return
 if(win){
 const progress=ramp(.67,1.76),flag=pulse(1.66,2.05,3.8,4.28)
 s.globalAlpha=pulse(.63,.78,3.8,4.28)
 const route=[[54,63],[57,61],[60,59],[63,57],[66,54],[70,52],[75,51],[79,49],[82,46],[82,42],[81,38],[79,35],[80,32],[83,30]]
 const end=r(progress*13)
 for(let k=0;k<=end;k++){
 const [x,v]=route[k],y=v-(r(clamp((10-k)/5)*(up+r(read*5)+bounce)))
 box(x-1,y-1,3,3,'#ae6321');box(x,y-1,2,2,'#ffd34a')
 if(k===end)star(x,y,3)
 }
 s.globalAlpha=1
 if(flag>0){
 const top=30-r(flag*19)
 box(82,top,2,31-top,'#71401c');box(81,top-1,4,3,'#eea436')
 for(let u=0;u<r(14*flag);u++){
 const y=top+2+r(Math.sin(t*9-u*.39))
 const h=10-r(u*.64)
 box(84+u,y,h>0?1:0,h,'#b54326');box(84+u,y+1,1,Math.max(0,h-2),'#f4743e')
 }
 }
 for(const [x,y,z] of [[72,19,1.8],[91,36,1.94],[25,37,2.1],[38,14,2.28],[74,11,2.46],[85,52,2.68]])star(x,y,r(3*Math.sin(Math.PI*clamp((t-z)/.68))))
 return
 }
 {
 for(const [x,y,z] of [[79,27,1],[18,33,1.48]]){
 if(t>z&&t<z+.89){
 const rows=['011110','110011','000011','000110','001100','001100','000000','001100','001100']
 rows.forEach((row,j)=>[...row].forEach((v,k)=>{if(v==='1')box(x+k,y+j-r(3*ramp(z,z+.4)),1,1,'#8a5376')}))
 }}
 const cloud=pulse(2.08,2.48,4.25,4.68)
 if(cloud>0){
 s.globalAlpha=cloud;const h=7+r((1-cloud)*4)+up
 for(const [u,v,w,z] of [[39,0,23,4],[41,-2,18,6],[45,-5,10,6],[47,-6,6,2],[56,-3,4,4]])box(u,h+v,w,z,'#727e94')
 box(42,h-2,4,1,'#a5afbd');box(46,h-5,7,1,'#a5afbd')
 for(let k=0;k<3;k++){const f=(t*2+k*.34)%1;box(43+7*k,h+5+r(4*f),1,2,'#6d9ec7')}
 s.globalAlpha=1
 }
 }
}


 return (mode,time,showShadow)=>{
   pose(mode,time,showShadow)
   return stage
 }
};

factories.key=function(img){
function keeper(g,img){
 const layer=()=>{const c=createCanvas(104,102);c.width=104;c.height=102;return c.getContext('2d')}
 const raw=layer(),coat=layer(),key=layer(),hat=layer()
 raw.drawImage(img,0,102,104,102,0,0,104,102)
 const base=raw.getImageData(0,0,104,102),px=new Uint32Array(base.data.buffer)
 const cut=layer().createImageData(104,102),K=new Uint32Array(cut.data.buffer)
 const top=layer().createImageData(104,102),H=new Uint32Array(top.data.buffer)
 const at=(x,y)=>y*104+x
 // Keep the rendered silhouette fully opaque at pixel boundaries.
 for(let i=0;i<px.length;i++)px[i]=(px[i]>>>24)<135 ? 0 : px[i]|0xff000000
 // Separate the two boot soles from the baked ground stripe.
 for(let y=88;y<=89;y++)for(let x=35;x<=64;x++){
   const toe=y===89?1:0;
   const sole=(x>=37+toe&&x<=48-toe)||(x>=52+toe&&x<=62-toe);
   px[at(x,y)]=sole?(y===88?0xff261d32:0xff221a28):0
 }
 const spans=[[61,63],[60,65],[59,67],[58,68],[57,69],[57,69],[57,69],[57,69],[58,69],[58,68],[58,68],[60,67],[62,67],[62,68],[63,68],[63,68],[64,72],[64,72],[64,72],[65,73],[65,73],[65,73],[65,73],[65,72],[65,70]]
 for(let y=60;y<=84;y++){
  const [l,r]=spans[y-60]
  for(let x=l;x<=r;x++){
   const p=at(x,y)
   if(!((y===65||y===66)&&x>=62&&x<=64))K[p]=px[p]
  }
 }
 // Continuous cloak underneath the moving key, including the original trim.
 const ink=0xff101020, teal=px[at(50,67)], dark=px[at(55,76)], trim=px[at(56,73)]
 for(let y=60;y<=85;y++){
   const left=y>=62&&y<=70?56:spans[Math.min(24,y-60)][0]
   for(let x=left;x<80;x++){
    const edge=[68,69,70,70,71,71,72,73,73,74,75,75,75,75,74,73,67,66,65][y-60]
    let v=0
    if(y<79){
     const band=74-Math.max(0,Math.floor((x-60)/3))
     v=x>=edge-1||y===78||y===77&&x>63||y===75&&x>67 ? ink :
       y===band||y===band-1?trim:y>band||x===64?dark:teal
     if(x>edge)v=0
    }
    px[at(x,y)]=v
   }
 }
 const brim=[41,41,41,41,41,41,41,40,39,38,37,37,36,36,36,35,35,35,35,35,35,35,36,36,36,37,37,37,37,38,38,38,38,39,39,39,40,40,40,41,41,42,42,43,43,43,43,43]
 for(let x=27;x<75;x++)for(let y=17;y<brim[x-27];y++){
  let p=at(x,y);H[p]=px[p];px[p]=(x>=34&&x<=68&&y>=32)?px[at(39,40)]:0
 }
 hat.putImageData(top,0,0);coat.putImageData(base,0,0);key.putImageData(cut,0,0)
 return function draw(t,blink,sw,rest=false,swing=null){
  g.clearRect(0,0,104,102);g.imageSmoothingEnabled=false
  if(rest){g.drawImage(raw.canvas,0,0);return}
  const cycle=t%2880,up=cycle>=520&&cycle<2050?1:0,shoulder=cycle>=350&&cycle<2200?1:0
  const tip=cycle>=835&&cycle<1440?1:0
  g.drawImage(coat.canvas,0,70,104,32,0,70,104,32)
  g.drawImage(coat.canvas,0,54,104,16,0,54-shoulder,104,16+shoulder)
  g.drawImage(coat.canvas,0,16,104,38,0,16-up,104,38+up-shoulder)
  if(tip){g.drawImage(hat.canvas,0,-up)}
  g.drawImage(hat.canvas,0,-up-tip)
  if(blink>=0&&blink<185){
   for(const x of [44,52]){
    g.fillStyle='#fcc7a8';g.fillRect(x-1,41-up,4,5)
    g.fillStyle='#361b17'
    if(blink<42||blink>145)g.fillRect(x,43-up,2,2)
    else g.fillRect(x-1,44-up,4,1)
   }
  }
  if(sw===-888){return K}
  const steps=[0,-.07,-.16,-.235,-.27,-.27,-.21,-.12,0,.116,.217,.295,.323,.323,.27,.19,.085,0,-.045,-.064,-.064,-.035,0,.05,.085,.085,.05,.02,0]
  const angle=swing??(sw>=0&&sw<steps.length*83?steps[Math.floor(sw/83)]:0)
  // Quantize onto the native sprite grid before scaling the scene.
  const frame=g.getImageData(0,0,104,102),out=new Uint32Array(frame.data.buffer)
  const ca=Math.cos(angle),sa=Math.sin(angle)
  for(let y=56;y<89;y++)for(let x=48;x<=86;x++){
    const dx=x-61,dy=y-59+shoulder
    const v=K[at(Math.round(61+dx*ca+dy*sa),Math.round(59+dy*ca-dx*sa))]
    if(v)out[at(x,y)]=v
  }
  // Discard isolated pixels that do not belong to the connected character.
  const stack=[at(50,44)],seen=new Uint8Array(out.length)
  while(stack.length){
   const i=stack.pop()
   if(seen[i]||!out[i])continue
   seen[i]=1;stack.push(i-104,i+104,i-1,i+1)
  }
  for(let i=0;i<out.length;i++)if(!seen[i])out[i]=0
  g.clearRect(0,0,104,102);g.putImageData(frame,0,0)

 }
}
const W=104,H=102
const clamp=x=>Math.min(1,Math.max(x,0)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x)),r=Math.round
const c=createCanvas(W,H),g=c.getContext('2d'),draw=keeper(g,img),key=draw(0,-1,-888)
const stage=createCanvas(W,H),s=stage.getContext('2d');s.imageSmoothingEnabled=false
const box=(x,y,w,h,col)=>{s.fillStyle=col;s.fillRect(r(x),r(y),w,h)}
const ink='#271a1b',gold='#f2a92b'
function star(x,y,d){
 if(d<=0)return
 box(x-d,y,2*d+1,1,gold);box(x,y-d,1,2*d+1,gold)
 if(d>=3)box(x-1,y-1,3,3,'#ffcf44')
 box(x,y,1,1,'#fffde2')
}
function pose(i,t,showShadow){
 s.clearRect(0,0,W,H)
 const ramp=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const breath=(t*1200)%2880,up=+(breath>=350&&breath<2200)
 const win=i===1,loss=i===2
 const jump=win?Math.max(0,1-((t-1.29)/.33)**2):0
 const shadow=21-r(6*jump)
 if(showShadow)drawShadow(s,51,90,shadow)
 if(!i){draw(t*1200,t*1200-1200,t*1200-1740);s.drawImage(c,0,0);return}
 const sag=loss?pulse(.93,1.67,4.28,4.76):0
 const recoil=loss?pulse(.50,.70,.73,1.02):0
 const dy=r(win?3*pulse(.65,.88,.91,1.03)-7*jump+2*pulse(1.55,1.68,1.70,1.94):3*sag+recoil)
 const dx=loss?r(-3*recoil):0
 const head=loss?r(3*sag):0
 const smile=win&&t>.94&&t<4.44, sad=loss&&t>1.19&&t<4.5
 const swing=win?.14*pulse(.66,.88,.90,1.14)-.78*pulse(.96,1.39,1.43,1.76)+.31*pulse(1.51,1.8,1.83,2.08)-.13*pulse(1.91,2.15,2.17,2.46):-.21*recoil+.34*pulse(.73,1.23,1.26,1.77)+.22*sag-.09*pulse(1.5,1.84,1.88,2.29)
 draw(t*1200,(smile||sad)?95:-1,0,false,swing)
 if(smile||sad)for(let x of [44,52]){
 g.fillStyle='#fcc7a8';g.fillRect(x-1,41-+(breath>=520&&breath<2050),4,5)
 const y=43-+(breath>=520&&breath<2050)
 g.fillStyle='#402020';g.fillRect(x-1,y+1,4,1)
 if(smile){g.fillStyle='#fcc7a8';g.fillRect(x,y+1,2,1);g.fillStyle='#402020';g.fillRect(x,y,2,1)}
 g.fillStyle='#ef9474';g.fillRect(x+(x===44?-2:2),y+2,2,1)
 }
 if(dy>0){
 s.drawImage(c,0,78,W,12,0,78,W,12)
 s.drawImage(c,0,54,W,24,dx,54+dy,W,24-dy)
 }else s.drawImage(c,0,54,W,40,dx,54+dy,W,40)
 s.drawImage(c,0,12,W,42,dx,12+dy+head,W,42)
 if(win){
 for(const [u,v,start] of [[24,36,1.03],[89,19,1.16],[65,12,1.24],[19,64,1.4],[84,49,1.57],[30,26,1.83],[77,34,2.04]]){
 const f=clamp((t-start)/.58);star(u,v-r(f*5),r(4*Math.sin(f*Math.PI)))
 }
 }else{
 if(t>.79&&t<1.21){box(77,36,2,6,'#b45f39');box(77,44,2,2,'#b45f39')}

 const cloud=pulse(1.8,2.20,4.25,4.68)
 if(cloud>0){
 s.globalAlpha=cloud;const h=11+r((1-cloud)*4)+up
 for(const [u,v,w,z] of [[39,0,23,4],[41,-2,18,6],[45,-5,10,6],[47,-6,6,2],[56,-3,4,4]])box(u,h+v,w,z,'#727e94')
 box(42,h-2,4,1,'#a5afbd');box(46,h-5,7,1,'#a5afbd')
 for(let k=0;k<3;k++){const f=(t*2+k*.34)%1;box(43+7*k,h+5+r(4*f),1,2,'#6d9ec7')}
 s.globalAlpha=1
 }
 }
}


 return (mode,time,showShadow)=>{
   pose(mode,time,showShadow)
   return stage
 }
};

factories.lute=function(img){
function lute(g,img){
 const layer=()=>{const c=createCanvas(112,98);c.width=112;c.height=98;return c.getContext('2d')}
 const raw=layer(),base=layer(),arm=layer(),scarf=layer()
 raw.drawImage(img,0,98,112,98,0,0,112,98)
 const data=raw.getImageData(0,0,112,98)
 for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>127?255:0
 for(let y=87;y<=90;y++)for(let x=30;x<80;x++)if(x<40||x>70||(x>=54&&x<58))data.data[(y*112+x)*4+3]=0
 base.putImageData(data,0,0)
 const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const ink='#27130e'
 // Rebuild the soundboard and strings under the picking hand.
 const spans=[[45,49],[44,50],[43,51],[42,52],[42,53],[41,54],[41,55],[41,56],[42,57],[42,58],[43,59],[43,59],[44,59],[44,59],[45,58],[46,58],[47,57]]
 spans.forEach(([x,end],i)=>{
   const y=50+i
   arm.drawImage(base.canvas,x,y,end-x+1,1,x,y,end-x+1,1)
   for(let u=x;u<=end;u++){
     const d=(u-59)**2+(y-61)**2
     let col=y<=51?'#b94a32':u<47||u+y<104?'#423650':'#cf8041'
     if(y===51||u===46||u+y===104)col=ink
     if(d<=33)col='#512d1c'
     if(d<22)col='#27120f'
     if((u+y===118||u+y===121||u+y===124)&&u>48)col='#ffe1a8'
     box(base,u,y,1,1,col)
   }
 })
 for(let y=53;y<=67;y++){
   const r=y<55?42:y<61?41:43
   scarf.drawImage(base.canvas,31,y,r-31,1,31,y,r-31,1)
   base.clearRect(31,y,r-31,1)
   if(y>=60)box(base,41,y,3,1,ink)
 }
 return function draw(t,blink,sw,rest=false,act=null){
  g.clearRect(0,0,112,98);g.imageSmoothingEnabled=false
  if(rest){g.drawImage(raw.canvas,0,0);return}
  const c=t%2880,up=+(c>=520&&c<2050),lift=+(c>=350&&c<2200)
  const beat=[0,-1,-2,-3,-3,-2,0,2,3,3,2,1,0,-1,-2,-2,0,2,3,2,1,0]
  const step=Math.floor(sw/74),pick=act?act.pick:beat[step]||0
  const nod=act?act.nod:+(step>=5&&step<=10||step>=15&&step<=20)
  const neck=nod-up
  g.drawImage(base.canvas,0,78,112,20,0,78,112,20)
  g.drawImage(base.canvas,0,70,112,8,0,70-lift,112,8+lift)
  g.drawImage(base.canvas,0,46,112,24,0,46-lift,112,24)
  g.drawImage(base.canvas,0,44,112,2,0,44+neck,112,Math.max(1,2-neck-lift))
  g.drawImage(base.canvas,0,12,112,32,0,12+neck,112,32)
  if(blink>=0&&blink<180||step>=6&&step<=18){
    for(const x of [54,61]){
     box(g,x,38+neck,2,3,'#fbc5a3')
     box(g,x-1,40+neck,3,1,ink)
     if(step>=6&&step<=18)box(g,x===54?x-1:x+1,39+neck,1,1,ink)
    }
  }
  for(let y=53;y<=67;y++){
    const offset=Math.round((y-53)/14*(Math.sin(t*Math.PI/1440)*1.15-nod))
    g.drawImage(scarf.canvas,30,y,15,1,30+offset,y-lift,15,1)
  }
  // Pivot the sleeve at the shoulder and move the wrist across the strings.
  for(let x=40;x<=60;x++){
    const dy=Math.round(pick*Math.max(0,Math.min(1,(x-43)/10)))
    g.drawImage(arm.canvas,x,49,1,18,x,49+dy-lift,1,18)
  }
  const frame=g.getImageData(0,0,112,98),out=new Uint32Array(frame.data.buffer)
  const stack=[112*41+56],seen=new Uint8Array(out.length)
  while(stack.length){
   const i=stack.pop()
   if(seen[i]||!out[i])continue
   seen[i]=1;stack.push(i-112,i+112,i-1,i+1)
  }
  for(let i=0;i<out.length;i++)if(!seen[i])out[i]=0
  g.putImageData(frame,0,0)
  function note(ms,x,y,color){
   if(ms<0||ms>=1160)return
   const f=ms/1160
   x+=Math.round(Math.sin(f*4)*2);y-=Math.floor(16*f)
   g.globalAlpha=Math.min(1,(1-f)*4)
   box(g,x+3,y,2,9,color);box(g,x+5,y+1,2,2,color);box(g,x+7,y+2,1,3,color)
   box(g,x+1,y+6,3,4,color);box(g,x,y+7,5,2,color)
   g.globalAlpha=1
  }
  if(act)return
  note(sw-475,75,27,'#93405e')
  note(sw-1215,81,33,'#98601b')
 }
}
const W=104,H=102
const clamp=x=>Math.min(1,Math.max(x,0)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x)),r=Math.round
const c=createCanvas(112,98),g=c.getContext('2d'),draw=lute(g,img)
const stage=createCanvas(W,H),s=stage.getContext('2d');s.imageSmoothingEnabled=false
const box=(x,y,w,h,col)=>{s.fillStyle=col;s.fillRect(r(x),r(y),w,h)}
const ink='#271a1b',gold='#f2a92b'
function star(x,y,d){
 if(d<=0)return
 box(x-d,y,2*d+1,1,gold);box(x,y-d,1,2*d+1,gold)
 if(d>=3)box(x-1,y-1,3,3,'#ffcf44')
 box(x,y,1,1,'#fffde2')
}
function pose(i,t,showShadow){
 s.clearRect(0,0,W,H)
 const ramp=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const breath=(t*1200)%2880,up=+(breath>=350&&breath<2200)
 const win=i===1,loss=i===2
 if(showShadow)drawShadow(s,51,90)
 const beats=win?[.68,1,1.32,1.64,2.12]:[.8]
 const age=t-beats.filter(b=>b<=t+.13).pop()
 const pick=Number.isFinite(age)?r(-3*ease((age+.13)/.105)+6*ease((age+.025)/.095)-3*ease((age-.07)/.115)):0
 const nod=win?+(age>=0&&age<.135):r(2*pulse(1.25,1.79,4.1,4.66))
 const bounce=win?r(2*beats.reduce((v,z)=>v+pulse(z-.12,z,z+.03,z+.18),0)):loss?-r(2*pulse(1.38,1.87,4,4.66)):0
 const shift=win?r(2*Math.sin((t-.62)*9.817)*pulse(.48,.69,1.9,2.1)):loss?-r(3*pulse(.8,.91,1,1.25)):0
 const hop=win?r(6*Math.max(0,1-((t-2.23)/.22)**2)):0
 const closed=win?t>.69&&t<3.86:loss?t>1.32&&t<4.14:false
 draw(t*1200,closed?88:t*1200-580,i?-1:t*1200-1280,false,i?{pick,nod}:null)
 s.drawImage(c,0,0,112,73,-4+shift,1-bounce-hop,112,73)
 for(let y=73;y<80;y++){
 const a=r((y-73)*bounce/7),b=r((y-72)*bounce/7)
 s.drawImage(c,0,y,112,1,-4+r(shift*(80-y)/7),1+y-bounce-hop+a,112,1+b-a)
 }
 s.drawImage(c,0,80,112,18,-4,81-hop,112,18)
 if(!i)return
 function music(x,y,col,angle,pair=false){
 const rows=pair?['...########','...########','...##....##','...##....##','...##....##','...##..####','.####.#####','#####.####.','####.......']:['...##...','...####.','...#####','...##.##','...##..#','...##...','.####...','#####...','.###....']
 const co=Math.cos(angle),si=Math.sin(angle)
 for(let j=-8;j<=8;j++)for(let k=-8;k<=8;k++){
 const v=r(4+j*co-k*si),u=r((pair?5:3)+j*si+k*co)
 if(rows[v]?.[u]==='#')box(x+k,y+j,1,1,col)
 }
 }
 if(win){
 beats.forEach((z,n)=>{
 const f=(t-z)/(n===4?2.13:1.15);if(f<0||f>1)return
 const left=n%2===1
 s.globalAlpha=Math.min(1,(1-f)*5)
 music((left?25:80)+(left?-1:1)*(n===4?0:n*2)+3*Math.sin(f*5), (left?46:35)-26*f,['#c7821b','#a54361','#c7821b','#a54361','#aa5711'][n],.16*Math.sin(7*f),n===4)
 s.globalAlpha=1
 })
 for(const [x,y,z] of [[27,28,.81],[87,46,1.24],[21,59,1.56],[33,18,2.03],[64,11,2.15],[76,60,2.22],[29,48,2.45],[89,28,2.55]])star(x,y-5*clamp((t-z)/.64),r(4*Math.sin(Math.PI*clamp((t-z)/.64))))
 return
 }
 {
 const f=clamp((t-.8)/1.18)
 if(f>0&&t<2.44){
 const fall=clamp((f-.28)/.72)
 s.globalAlpha=1-ramp(2.09,2.44)
 music(81+6*Math.sin(f*3.14)+5*fall,34-12*ease(f/.28)+62*fall*fall-4*pulse(1.98,2.07,2.07,2.18),'#765977',fall*4.7+.18*Math.sin(f*17))
 s.globalAlpha=1
 }
 if(t>.93&&t<1.38){box(27,31,2,6,'#b45f39');box(27,39,2,2,'#b45f39')}
 const cloud=pulse(1.92,2.32,4.25,4.68)
 if(cloud>0){
 s.globalAlpha=cloud;const h=8+r((1-cloud)*4)+up
 for(const [u,v,w,z] of [[39,0,23,4],[41,-2,18,6],[45,-5,10,6],[47,-6,6,2],[56,-3,4,4]])box(u,h+v,w,z,'#727e94')
 box(42,h-2,4,1,'#a5afbd');box(46,h-5,7,1,'#a5afbd')
 for(let k=0;k<3;k++){const f=(t*2+k*.34)%1;box(43+7*k,h+5+r(4*f),1,2,'#6d9ec7')}
 s.globalAlpha=1
 }
 }
}


 return (mode,time,showShadow)=>{
   pose(mode,time,showShadow)
   return stage
 }
};

factories.perfume=function(img){
function perfume(g,img){
 const layer=()=>{const c=createCanvas(112,98);c.width=112;c.height=98;return c.getContext('2d')}
 const raw=layer(),base=layer(),pump=layer(),hand=layer()
 raw.drawImage(img,0,98,112,98,0,0,112,98)
 const data=raw.getImageData(0,0,112,98)
 for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>127?255:0
 for(let y=86;y<90;y++)for(let x=30;x<80;x++)if(x<42||x>69||(x>=54&&x<=57))data.data[(112*y+x)*4+3]=0
 base.putImageData(data,0,0)
 const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const ink='#20131b',coat='#48516e'
 const bulb=[[46,52],[45,53],[45,54],[45,54],[45,54],[45,54],[46,54],[47,53],[48,52]]
 bulb.forEach(([l,r],j)=>{
   const y=46+j
   pump.drawImage(base.canvas,l,y,r-l+1,1,l,y,r-l+1,1)
   box(base,l,y,r-l+1,1,y<48?ink:y===48?'#784232':'#30334a')
 })
 const rows=[[49,53],[48,55],[47,55],[46,55],[45,55],[45,55],[45,55],[46,54],[48,53]]
 rows.forEach(([l,r],j)=>{
  const y=59+j
  hand.drawImage(base.canvas,l,y,r-l+1,1,l,y,r-l+1,1)
  box(base,l,y,r-l+1,1,coat)
  if(y<63){box(base,l,y,2,1,ink);box(base,l+2,y,2,1,'#83533b')}
 })
 for(let y=63;y<=67;y++)box(base,53,y,5,1,coat)
 return function draw(t,blink,sw,rest=false,mode=0){
  g.clearRect(0,0,112,98);g.imageSmoothingEnabled=false
  if(rest){g.drawImage(raw.canvas,0,0);return}
  const ease=v=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u)}
  const motion=(a,b,c,d)=>ease((sw-a)/(b-a))-ease((sw-c)/(d-c))
  const reach=motion(0,580,1080,1730),press=motion(560,765,840,1060)
  const smell=mode?0:motion(860,1470,2120,2820)
  const c=t%2880,up=+(c>=520&&c<2050),lift=+(c>=350&&c<2200)
  const hx=-Math.round(3*smell),hy=Math.round(smell)-up
  const ax=Math.round(5*reach-2*press),ay=-Math.round(12*reach)-lift
  g.drawImage(base.canvas,0,74,112,24,0,74,112,24)
  g.drawImage(base.canvas,0,68,112,6,0,68-lift,112,6+lift)
  g.drawImage(base.canvas,0,46,112,22,0,46-lift,112,22)
  g.drawImage(base.canvas,0,16,112,30,hx,16+hy,112,30)
  const closed=(blink>=0&&blink<185)||(!mode&&sw>1140&&sw<2280)
  const face=(x,y,w,h,col)=>box(g,x+hx,y+hy,w,h,col)
  const peach='#fbc098', brown='#4e3035'
  face(45,40,1,5,brown)
  face(47,40,9,4,peach)
  face(46,43,2,1,'#f3a58a')
  face(56,43,2,1,'#f3a58a')
  face(46,45,1,1,'#aa6452')
  face(47,45,10,1,'#f8bb92')
  face(47,46,9,1,'#b36a57')
  for(const x of [48,55]){
   if(closed)face(x-1,42,3,1,brown)
   else face(x,40,1,3,'#342029')
  }
  box(g,53,46-lift,4,1,'#e59b73')
  box(g,54,47-lift,3,1,'#924f45')
  box(g,57,46-lift,4,2,'#553039')
  const squeeze=Math.round(press*3)
  g.drawImage(pump.canvas,45,46,10,9,45,46-lift,10-squeeze,9)
  if(reach>0){
   const x=54+ax,y=63+ay
   for(let j=0;j<3;j++)for(let i=0;i<=12;i++){
    const u=Math.round(60+(x-60)*i/12),v=Math.round(59-lift+(y-59+lift)*i/12)
    if(j<2){box(g,u-4+j,v-2+j,8-j*2,5-j*2,j?coat:ink);box(g,u-3+j,v-3+j,6-j*2,7-j*2,j?coat:ink)}
    else if(i>8)box(g,u-2,v-2,4,5,'#6c7391')
   }
  }
  g.drawImage(hand.canvas,ax,ay)
  const frame=g.getImageData(0,0,112,98),out=new Uint32Array(frame.data.buffer)
  const stack=[112*41+51],seen=new Uint8Array(out.length)
  while(stack.length){
   const i=stack.pop()
   if(seen[i]||!out[i])continue
   seen[i]=1;stack.push(i-112,i+112,i-1,i+1)
  }
  for(let i=0;i<out.length;i++)if(!seen[i])out[i]=0
  g.putImageData(frame,0,0)
  if(mode)return;const f=(sw-665)/1240
  if(f>=0&&f<1){
   const a=1-Math.pow(1-f,4)
   if(f<.28){g.globalAlpha=.78*(1-f/.28);box(g,30,48-lift,6,1,'#9571a7')}
   for(const [dist,rise,r,col] of [[12,0,3,'#b695cc'],[9,4,3,'#b591bb'],[6,-2,2,'#ac8acd'],[14,5,2,'#b5a0d3']]){
    const x=35-Math.round(dist*a)+Math.round(5*f*f),y=48-lift-Math.round(12*f+rise*a)
    const size=Math.max(1,Math.round(r*a))
    g.globalAlpha=Math.min(1,f*8)*(1-f)*.68
    box(g,x-size,y-size+1,size*2+1,size*2-1,col)
    box(g,x-size+1,y-size,size*2-1,1,col)
    box(g,x-size+1,y+size,size*2-1,1,col)
   }
   g.globalAlpha=1
  }
 }
}
const W=104,H=102
const clamp=x=>Math.min(1,Math.max(x,0)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x)),r=Math.round
const c=createCanvas(112,98),g=c.getContext('2d'),draw=perfume(g,img)
const stage=createCanvas(W,H),s=stage.getContext('2d');s.imageSmoothingEnabled=false
const box=(x,y,w,h,col)=>{s.fillStyle=col;s.fillRect(r(x),r(y),w,h)}
const ink='#271a1b',gold='#f2a92b'
function star(x,y,d){
 if(d<=0)return
 box(x-d,y,2*d+1,1,gold);box(x,y-d,1,2*d+1,gold)
 if(d>=3)box(x-1,y-1,3,3,'#ffcf44')
 box(x,y,1,1,'#fffde2')
}
function pose(i,t,showShadow){
 s.clearRect(0,0,W,H)
 const ramp=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const breath=(t*1200)%2880,up=+(breath>=350&&breath<2200)
 const win=i===1,loss=i===2
 if(showShadow)drawShadow(s,51,90)
 const sneeze=loss?pulse(1.83,1.96,2.03,2.34):0
 const inhale=loss?pulse(1.48,1.78,1.81,1.98):0
 const sag=loss?pulse(2.30,2.65,4.1,4.75):0
 const lift=r(win?3*pulse(.90,1.29,1.65,2.18):2*inhale-3*sneeze-2*sag)
 const dx=0
 draw(t*1200,loss&&t>1.73&&t<4.12?95:t*1200-520,(t-(i?.24:.9))*1200,false,i)
 s.drawImage(c,0,0,112,76,-4+dx,2-lift,112,76)
 s.drawImage(c,0,76,112,5,-4,78-lift,112,5+lift)
 s.drawImage(c,0,81,112,17,-4,83,112,17)
 if(!i)return
 function puff(x,y,d,col){
 if(d<1)return
 box(x-d,y-d+1,2*d+1,2*d-1,col);box(x-d+1,y-d,2*d-1,2*d+1,col)
 }
 if(win){
 for(let j=0;j<13;j++){
 const f=clamp((t-.79-j*.042)/1.04)
 if(!f||f===1)continue
 const x=31-14*Math.sin(f*2.6)+3*Math.cos(j*4),y=49-27*f+2*Math.sin(j*4)
 s.globalAlpha=.64*Math.sin(Math.PI*f)
 puff(x,y,r(1+2*Math.sin(Math.PI*f)),j%2?'#dc8e9b':'#f1ae43')
 }
 s.globalAlpha=1
 for(const [x,y,z,n] of [[19,29,1.13,3],[32,14,1.51,2],[15,48,1.74,2],[61,11,1.96,2],[81,31,2.26,2]]){
 const f=clamp((t-z)/(n===2?2.04:1.76)),k=Math.min(1,f*4,(1-f)*5)
 if(k<=0)continue
 for(let j=0;j<5;j++){
 const a=j*2*Math.PI/5+f*1.6
 puff(x+r(n*1.65*k*Math.sin(a)),y-r(f*6)+r(n*1.65*k*Math.cos(a)),r(n*k),j%2?'#f7b451':'#ee9160')
 }
 puff(x,y-r(f*6),r((n-1)*k),'#fff8dc')
 }
 for(const [x,y,z] of [[11,16,1.41],[30,35,1.7],[47,9,2],[75,15,2.24],[81,47,2.44]])star(x,y,r(3*Math.sin(Math.PI*clamp((t-z)/.8))))
 return
 }
 for(let j=0;j<9;j++){
 const f=clamp((t-.78-j*.032)/.89)
 if(!f||f===1)continue
 s.globalAlpha=.65*Math.sin(Math.PI*f)
 puff(31-15*Math.sin(f*Math.PI)+16*f+2*Math.cos(j),49-10*Math.sin(f*2.2)+3*Math.sin(j),r(1+3*Math.sin(f*Math.PI)),'#ac83bc')
 }
 s.globalAlpha=1
 if(t>1.53&&t<1.85){box(73,28,2,6,'#b45f39');box(73,36,2,2,'#b45f39')}
 for(let j=0;j<3;j++){
 const f=clamp((t-1.9)/.42)
 if(f>0&&f<1){
 const x=31-15*f,y=41+(j-1)*(3+9*f)
 s.globalAlpha=1-f
 puff(x,y,2,'#729ebd');box(x+2,y+(1-j),3,1,'#729ebd')
 }
 }
 s.globalAlpha=1
 {
 const cloud=pulse(2.12,2.52,4.25,4.68)
 if(cloud>0){
 s.globalAlpha=cloud;const h=8+r((1-cloud)*4)+up
 for(const [u,v,w,z] of [[39,0,23,4],[41,-2,18,6],[45,-5,10,6],[47,-6,6,2],[56,-3,4,4]])box(u,h+v,w,z,'#727e94')
 box(42,h-2,4,1,'#a5afbd');box(46,h-5,7,1,'#a5afbd')
 for(let k=0;k<3;k++){const f=(t*2+k*.34)%1;box(43+7*k,h+5+r(4*f),1,2,'#6d9ec7')}
 s.globalAlpha=1
 }
 }
}


 return (mode,time,showShadow)=>{
   pose(mode,time,showShadow)
   return stage
 }
};

factories.camera=function(img){
function photo(g,img){
 const layer=()=>{const c=createCanvas(112,98);c.width=112;c.height=98;return c.getContext('2d')}
 const raw=layer(),base=layer(),cam=layer(),head=layer()
 raw.drawImage(img,0,98,112,98,0,0,112,98)
 const data=raw.getImageData(0,0,112,98)
 for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>127?255:0
 for(let y=85;y<90;y++)for(let x=30;x<80;x++)if(x<42||x>68||(x>=53&&x<=56))data.data[(112*y+x)*4+3]=0
 base.putImageData(data,0,0)
 const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 head.drawImage(base.canvas,0,0,112,45,0,0,112,45)
 base.clearRect(0,0,112,45)
 box(head,46,36,2,4,'#ffc59e');box(head,53,36,2,4,'#ffc59e')
 const ink='#291821'
 const edges=[[40,44],[39,54],[38,59],[38,60],[38,61],[38,61],[38,61],[38,61],[39,61],[42,60],[42,58],[42,58],[42,58],[42,58],[42,58],[42,58],[42,58],[42,58],[43,57]]
 edges.forEach(([x,r],j)=>{
   const y=51+j
   cam.drawImage(base.canvas,x,y,r-x+1,1,x,y,r-x+1,1)
 })
 box(cam,55,52,4,1,ink)
 base.clearRect(30,51,45,21)
 for(let y=51;y<=71;y++){
   const l=y<56?41:y<65?40:y<68?39:38,r=y<64?65:y<68?67:69
   box(base,l,y,r-l,1,ink)
   box(base,l+1,y,r-l-2,1,y>69?'#583441':'#78505c')
   box(base,49,y,2,1,'#4c303e')
   box(base,51,y,1,1,'#996978')
   if(y===57||y===63||y===68)box(base,52,y,2,2,'#482c38')
   if(y>62&&y<70){box(base,l+1,y,3,1,"#592e3f");box(base,r-4,y,3,1,"#623a48");box(base,46,y,2,1,"#875666")}
   if(y===66)box(base,58,y,6,1,'#563341')
 }
 box(base,45,51,3,2,'#a95e30');box(base,55,51,2,2,'#bb713c')
 return function draw(t,blink,sw,rest=false,loss=false,knock=0,sag=0){
  g.clearRect(0,0,112,98);g.imageSmoothingEnabled=false
  if(rest){g.drawImage(raw.canvas,0,0);return}
  const ease=v=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u)}
  const motion=(a,b,c,d)=>ease((sw-a)/(b-a))-ease((sw-c)/(d-c))
  const aim=motion(0,690,1920,2690),snap=motion(1300,1360,1410,1570)
  const c=t%2880,up=+(c>=520&&c<2050),lift=+(c>=350&&c<2200)
  const hx=-Math.round(aim),hy=Math.round(aim)-up+sag
  const dx=-Math.round(2*aim),dy=-Math.round(12*aim+snap)-lift
  g.drawImage(base.canvas,0,76,112,22,0,76,112,22)
  g.drawImage(base.canvas,0,72,112,4,0,72-lift,112,4+lift)
  g.drawImage(base.canvas,0,45,112,27,0,45-lift,112,27)
  g.drawImage(head.canvas,hx,hy)
  for(const x of [46,53]){
   if(blink>=0&&blink<150||x===53&&aim>.5)box(g,x+hx-1,37+hy,3,1,'#54332d')
   else box(g,x+hx,36+hy,1,4,'#38201e')
  }
  function arm(x1,y1,x2,y2,x3,y3){
   for(let k=0;k<3;k++)for(let j=0;j<=28;j++){
    const u=j/14,v=u-1
    const x=Math.round(u<=1?x1+(x2-x1)*u:x2+(x3-x2)*v)
    const y=Math.round(u<=1?y1+(y2-y1)*u:y2+(y3-y2)*v)
    const r=[5,4,3][k],col=[ink,'#64404f','#926473'][k]
    box(g,x-r,y-r+2-k%2,2*r,2*r-4,col)
    box(g,x-r+2,y-r-k%2,2*r-4,2*r,col)
    box(g,x-r+1,y-r+1-k%2,2*r-2,2*r-2,col)
   }
  }
  arm(45,54-lift,40-Math.round(3*aim),59-lift-Math.round(10*aim),41+dx,56+dy)
  arm(62,54-lift,65,59-lift-Math.round(10*aim),59+dx+knock,57+dy-knock)
  if(knock){g.drawImage(cam.canvas,0,0,55,98,dx,dy,55,98);g.drawImage(cam.canvas,55,60,12,12,55+dx,60+dy,12,12);g.drawImage(cam.canvas,55,51,12,9,55+dx+knock,51+dy-knock,12,9)}else g.drawImage(cam.canvas,dx,dy)
  const flash=sw-1330
  if(!loss&&flash>=0&&flash<280){
   const x=49+dx,y=62+dy,r=Math.round(6*(1-flash/280))
   g.globalAlpha=1-flash/280
   box(g,x-r,y,2*r+1,1,'#fff8bd');box(g,x,y-r,1,2*r+1,'#fff8bd')
   box(g,x-1,y-1,3,3,'#ffffff')
   g.globalAlpha=1
  }
  const frame=g.getImageData(0,0,112,98),out=new Uint32Array(frame.data.buffer)
  const stack=[112*40+58],seen=new Uint8Array(out.length)
  while(stack.length){const i=stack.pop();if(seen[i]||!out[i])continue;seen[i]=1;stack.push(i-112,i+112,i-1,i+1)}
  for(let i=0;i<out.length;i++)if(!seen[i])out[i]=0
  g.putImageData(frame,0,0)
 }
}
const W=104,H=102
const clamp=x=>Math.min(1,Math.max(x,0)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x)),r=Math.round
const c=createCanvas(112,98),g=c.getContext('2d'),draw=photo(g,img)
const stage=createCanvas(W,H),s=stage.getContext('2d');s.imageSmoothingEnabled=false
const box=(x,y,w,h,col)=>{s.fillStyle=col;s.fillRect(r(x),r(y),w,h)}
const ink='#271a1b',gold='#f2a92b'
function star(x,y,d){
 if(d<=0)return
 box(x-d,y,2*d+1,1,gold);box(x,y-d,1,2*d+1,gold)
 if(d>=3)box(x-1,y-1,3,3,'#ffcf44')
 box(x,y,1,1,'#fffde2')
}
const print=createCanvas(24,28),p=print.getContext('2d')
p.imageSmoothingEnabled=false
draw(0,-1,-1)
p.fillStyle='#9e6239';p.fillRect(0,0,24,28)
p.fillStyle='#fffdf2';p.fillRect(1,1,22,26)
p.fillStyle='#ffcf77';p.fillRect(3,3,18,19)
p.drawImage(c,25,12,56,60,3,3,18,19)
p.fillStyle='#b45636';p.fillRect(9,24,6,1)
function pose(i,t,showShadow){
 s.clearRect(0,0,W,H)
 const ramp=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const breath=(t*1200)%2880,up=+(breath>=350&&breath<2200)
 const win=i===1,loss=i===2
 if(showShadow)drawShadow(s,51,90)
 const knock=loss?r(4*(pulse(1.84,2.02,2.04,2.16)+pulse(2.18,2.35,2.38,2.50))):0
 const sag=loss?r(2*pulse(1.57,1.91,4.06,4.6)):0
 const sw=i?(t-.31)*1680:t*1200-1280
 draw(t*1200,loss&&t>2.58&&t<4.15?80:t*1200-460,sw,false,loss,knock,sag)
 const jump=win?r(4*Math.max(0,1-((t-1.99)/.25)**2)):0
 s.drawImage(c,-4,2-jump)
 if(!i)return
 if(win){
  const light=clamp(1-(t-1.11)/.24)
  if(t>=1.11&&light>0){
   s.globalAlpha=light
   star(43,49,r(12*light))
   box(41,47,5,5,'#fffdf1')
   s.globalAlpha=1
  }
  const f=ramp(1.22,2.03),scale=f-ramp(3.8,4.28)
  if(scale>0){
   const w=r(24*scale),h=r(28*scale)
   const x=r(42-26*Math.sin(f*1.65)),y=r(49-26*f-5*Math.sin(f*Math.PI))
   if(w&&h)s.drawImage(print,x-r(w/2),y-r(h/2),w,h)
  }
  for(const [x,y,z] of [[29,51,1.18],[73,35,1.31],[9,42,1.64],[34,16,1.84],[80,52,2.02],[66,15,2.28],[16,8,2.53],[31,33,2.73]])star(x,y,r(3*Math.sin(Math.PI*clamp((t-z)/.62))))
  return
 }
 {
 if(t>1.15&&t<1.91){
 const rows=['011110','110011','000011','000110','001100','001100','000000','001100','001100']
 rows.forEach((row,j)=>[...row].forEach((v,k)=>{if(v==='1')box(22+k,31+j-r(4*ramp(1.15,1.56)),1,1,'#815477')}))
 }
 for(const hit of [2.15,2.49]){
   const f=(t-hit)/.18
   if(f>=0&&f<1){
    s.globalAlpha=1-f
    box(56,46-r(3*f),1,4,'#ad6336');box(60+r(2*f),48-r(2*f),2,2,'#ad6336')
    box(62+r(3*f),51,3,1,'#ad6336');s.globalAlpha=1
   }
 }
 const cloud=pulse(2.16,2.56,4.25,4.68)
 if(cloud>0){
 s.globalAlpha=cloud;const h=8+r((1-cloud)*4)+up
 for(const [u,v,w,z] of [[39,0,23,4],[41,-2,18,6],[45,-5,10,6],[47,-6,6,2],[56,-3,4,4]])box(u,h+v,w,z,'#727e94')
 box(42,h-2,4,1,'#a5afbd');box(46,h-5,7,1,'#a5afbd')
 for(let k=0;k<3;k++){const f=(t*2+k*.34)%1;box(43+7*k,h+5+r(4*f),1,2,'#6d9ec7')}
 s.globalAlpha=1
 }
 }
}


 return (mode,time,showShadow)=>{
   pose(mode,time,showShadow)
   return stage
 }
};

factories.reader=function(img){
function reader(g,img){
 const layer=()=>{const c=createCanvas(104,102);c.width=104;c.height=102;return c.getContext('2d')}
 const raw=layer(),base=layer(),book=layer(),hand=layer(),tail=layer()
 raw.drawImage(img,0,0,104,102,0,0,104,102)
 const data=raw.getImageData(0,0,104,102)
 for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>127?255:0
 for(let y=83;y<90;y++)for(let x=30;x<75;x++)if((x>=50&&x<=53)||x<36||x>65)data.data[(104*y+x)*4+3]=0
 base.putImageData(data,0,0)
 const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const ink='#271415',navy='#393043'
 const edge=x=>Math.round(55-Math.abs(53-x)*.47)
 for(let x=34;x<=71;x++){
  const y=Math.max(49,edge(x)-1)
  book.drawImage(base.canvas,x,y,1,69-y,x,y,1,69-y)
 }
 for(let y=61;y<=67;y++){
  let x=y===61?63:62,w=y===61?5:7
  hand.drawImage(base.canvas,x,y,w,1,x,y,w,1)
 }
 for(let y=69;y<=78;y++){
  const end=y<71?61:63
  tail.drawImage(base.canvas,54,y,end-54,1,54,y,end-54,1)
  box(base,54,y,end-54,1,navy)
 }
 return function draw(t,blink,sw,rest=false,victory=null){
  g.clearRect(0,0,104,102);g.imageSmoothingEnabled=false
  if(rest){g.drawImage(raw.canvas,0,0);return}
  const cycle=t%2880,up=+(cycle>=520&&cycle<2050),lift=+(cycle>=350&&cycle<2200)
  const action=sw>=0&&sw<1800,head=up+(victory?victory.head:-(action&&sw>150&&sw<1290?1:0))
  const step=(a,delay,ms)=>a[Math.floor((sw-delay)/ms)]||0
  const arm=step([1,2,4,5,6,7,7,7,6,5,3,2,1],90,90)
  const sway=step([1,2,2,1,0,-1,-2,-2,-1,0,1,1],380,105)
  const tilt=+(cycle>=850&&cycle<1450)
  g.drawImage(base.canvas,0,78,104,24,0,78,104,24)
  g.drawImage(base.canvas,0,69,104,9,0,69-lift,104,9+lift)
  g.drawImage(base.canvas,0,49,104,20,0,49-lift,104,20)
  g.drawImage(base.canvas,0,45,104,4,0,45-head,104,4+head-lift)
  g.drawImage(base.canvas,0,28,104,17,0,28-head,104,17)
  g.drawImage(base.canvas,0,15,104,13,0,15-head-tilt,104,13+tilt)
  if(victory&&victory.smile){
   for(const x of [51,59]){
    box(g,x-1,40-head,4,5,'#fcc6a5')
    box(g,x,41-head,2,1,ink)
    box(g,x-1,42-head,1,1,ink)
    box(g,x+2,42-head,1,1,ink)
    box(g,x+(x===51?-2:2),44-head,2,1,'#eb997f')
   }
  }else if(blink>=0&&blink<190){
   for(let x of [51,59]){
    box(g,x,40-head,2,4,'#fcc6a5')
    if(blink<45||blink>150)box(g,x,42-head,2,2,ink)
    else box(g,x-1,43-head,4,1,ink)
   }
  }
  // A curled leaf pivots around the book's spine, behind the covers.
  const turn=(sw-355)/975
  if(turn>0&&turn<1){
   const f=Math.floor(turn*19)/18, angle=f*Math.PI
   const tipX=Math.round(53+14*Math.cos(angle)),tipY=Math.round(49-4*Math.sin(angle))-lift
   const width=Math.max(4,Math.abs(tipX-53)),dir=tipX<53?-1:1
   for(let j=0;j<=width;j++){
    const r=j/width,x=53+dir*j
    const y=Math.round((54-lift)*(1-r)+tipY*r-1.5*Math.sin(Math.PI*r))
    const h=56-lift-y
    box(g,x,y,1,h,ink)
    if(j>0&&j<width){
     box(g,x,y+1,1,h-1,f>.52?'#ffeaba':'#fff6dc')
     if(width>4&&(j===width-1||j===1))box(g,x,y+1,1,h-1,'#d59b68')

    }
   }
   g.drawImage(book.canvas,0,-lift)
  }
  if(arm){
   g.save();g.translate(0,-lift)
   box(g,62,61,7,7,navy);box(g,62,61,4,5,'#dfaa78')
   box(g,61,66,5,1,ink);box(g,66,61,1,5,ink)
   const dx=Math.round(arm*.42)
   for(let i=0;i<arm;i++){
    box(g,66+Math.round(dx*i/arm),65-i,6,1,ink)
    box(g,67+Math.round(dx*i/arm),65-i,4,1,navy)
   }
   g.drawImage(hand.canvas,dx,-arm)
   g.restore()
  }
  for(let y=69;y<=78;y++){
   const shift=Math.round((sway+Math.sin(t/2880*Math.PI*2)*.55)*(y-69)/9)
   g.drawImage(tail.canvas,54,y,9,1,54+shift,y-lift,9,1)
  }
  const frame=g.getImageData(0,0,104,102),out=new Uint32Array(frame.data.buffer)
  const stack=[104*43+53],seen=new Uint8Array(out.length)
  while(stack.length){
    const i=stack.pop()
    if(seen[i]||!out[i])continue
    seen[i]=1;stack.push(i-104,i+104,i-1,i+1)
  }
  for(let i=0;i<out.length;i++)if(!seen[i])out[i]=0
  g.putImageData(frame,0,0)
 }
}
const W=104,H=102
const clamp=x=>Math.min(1,Math.max(x,0)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x)),r=Math.round
const c=createCanvas(W,H),g=c.getContext('2d'),draw=reader(g,img)
const stage=createCanvas(W,H),s=stage.getContext('2d');s.imageSmoothingEnabled=false
const box=(x,y,w,h,col)=>{s.fillStyle=col;s.fillRect(r(x),r(y),w,h)}
const ink='#271a1b',gold='#f2a92b'
function star(x,y,d){
 if(d<=0)return
 box(x-d,y,2*d+1,1,gold);box(x,y-d,1,2*d+1,gold)
 if(d>=3)box(x-1,y-1,3,3,'#ffcf44')
 box(x,y,1,1,'#fffde2')
}
function pose(i,t,showShadow){
 s.clearRect(0,0,W,H)
 const ramp=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const breath=(t*1200)%2880,up=+(breath>=350&&breath<2200)
 const win=i===1,loss=i===2
 if(showShadow)drawShadow(s,51,90)
 if(!i){draw(t*1200,t*1200-1150,t*1200-1630);s.drawImage(c,0,0);return}
 if(win){
   draw(t*1200,-1,-1)
   const rise=r(3*pulse(.76,1.10,1.25,1.71)+pulse(2.29,2.53,2.74,3.14))
   s.drawImage(c,0,0,W,77,0,-rise,W,77)
   s.drawImage(c,0,77,W,5,0,77-rise,W,5+rise)
   s.drawImage(c,0,82,W,20,0,82,W,20)
   const path=q=>[r(55+28*ease((q-.65)/.66)-6*ease((q-1.68)/.72)),r(55-9*ease((q-.80)/.45)-32*ease((q-1.06)/1.34)+1.5*Math.sin(10*q))]
   const light=pulse(.36,.74,.91,1.41)
   if(light>0){
    s.globalAlpha=light
    for(let k=0;k<13;k++){
     const yy=53-rise-r(k*.41)
     box(53-k,yy,1,2,'#ffcf51');box(54+k,yy,1,2,'#ffcf51')
    }
    star(54,52-rise,r(4*light));s.globalAlpha=1
   }
   for(const [u,v,start] of [[70,53,.91],[77,45,1.16],[88,42,1.51],[78,35,1.75],[91,27,1.94],[72,15,2.2],[85,12,2.32],[78,22,2.43],[27,39,2.31],[27,22,2.56]]){
    const f=clamp((t-start)/.6);star(u,v-r(f*5),r(3*Math.sin(f*Math.PI)))
   }
   if(t>.65&&t<4.24){
    const [x,y]=path(t),z=pulse(.65,1.03,3.82,4.24)
    const flap=Math.cos((t-1.04)*16)
    const wing=r(8*flap)
    const dot=(a,b,col)=>box(x+r(a*z),y+r(b*z),1,1,col)
    for(let n=0;n<=10;n++){
      const h=r((10-n)*.46)
      for(let k=0;k<=h;k++)dot(1-n,-k-r(n*(wing+3)/12),k===h?'#ad651e':'#f6b731')
    }
    for(let n=-11;n<=9;n++){
     const top=n<0?r(n*.35):n<4?-1:n<7?-4:-3
     const low=n<0?r(3+n*.52):n<4?3-n:n<7?-1:-2
     for(let k=top;k<=low;k++)dot(n,k,k===low||k===top?'#9e5517':k>0?'#e48a1c':'#ffe38a')
    }
    dot(5,-3,'#5c3615')
    for(let n=0;n<=7;n++){
     let end=r((wing<0?1:-1)*(3+Math.abs(wing))*n/7)
     let begin=n<5?0:r(end*(n-4)/3)
     for(let k=Math.min(begin,end);k<=Math.max(begin,end);k++)dot(2-n,k,k===end||k===begin?'#b96715':'#ffce47')
    }
    for(let n=0;n<7;n++)dot(1-n,r(n*0.22),'#ed9d1c')
   }
   return
 }
 const hide=pulse(.88,1.43,3.8,4.46)-.72*pulse(2.48,2.79,3.09,3.36)
 const lift=r(14*hide)
 draw(0,-1,-1)
 s.drawImage(c,0,0)
 if(lift>0){
   const spans=[
   [[38,44],[61,67]],[[36,46],[59,69]],[[36,48],[57,69]],[[34,50],[55,71]],
   [[34,50],[54,71]],[[34,71]],[[34,71]],[[34,71]],[[35,70]],[[35,70]],[[35,70]],
   [[31,73]],[[31,73]],[[31,73]],[[31,73]],[[31,73]],[[31,73]],[[31,73]],[[33,71]],[[34,70]],[[34,70]]]
   // Fit the coat to the existing hem. The placket stays on the torso.
   for(let y=54;y<=70;y++){
     const left=[36,36,36,37,37,38,38,39,39,39,39,38,38,37,36,35,34][y-54]
     const right=104-left
     s.clearRect(29,y,47,1)
     box(left,y,right-left+1,1,'#201217')
     box(left+2,y,right-left-3,1,'#302a3d')
     box(left+4,y,right-left-7,1,'#40384d')
     box(54,y,right-56,1,'#393044')
     if(y>=63){
       const fold=r((y-63)*.42)
       box(43-fold,y,1,1,'#51485c')
       box(60+fold,y,2,1,'#2c2536')
     }
     s.drawImage(c,45,73,9,1,45,y,9,1)
   }
   for(const [y,l,h] of [[70,35,69],[71,34,70],[72,33,71]]){s.clearRect(28,y,l-28,1);s.clearRect(h+1,y,77-h,1);box(l,y,2,1,ink);box(h-1,y,2,1,ink)}
   for(const y of [56,61,66])s.drawImage(c,46,71,5,2,46,y,5,2)
   for(let y=71;y<=78;y++)s.drawImage(c,63,y,4,1,54,y,9,1)
   // Taper the two existing cuffs towards the shoulders as the book rises.
   for(let j=0;j<Math.min(10,lift);j++){
     const y=67-lift+j
     const x=32+Math.floor(j*.5),w=11-Math.floor(j*.6)
     for(const left of [x,105-x-w]){
       box(left,y,w,1,'#21161e')
       box(left+1,y,w-3,1,'#2c2738')
       if(j<7)box(left+2,y,Math.max(1,w-6),1,j<4?'#443c50':'#393244')
     }
   }
   for(let j=0;j<spans.length;j++)for(const [l,h] of spans[j]){
     const y=49+j
     s.drawImage(c,l,y,h-l+1,1,l,y-lift,h-l+1,1)
   }
   for(let y=70;y<=78;y++)s.drawImage(c,54,y,9,1,54,y-lift,9,1)
 }
 {
 if(t>.79&&t<1.21){box(77,36,2,6,'#b45f39');box(77,44,2,2,'#b45f39')}

 const cloud=pulse(1.8,2.20,4.25,4.68)
 if(cloud>0){
 s.globalAlpha=cloud;const h=8+r((1-cloud)*4)+up
 for(const [u,v,w,z] of [[39,0,23,4],[41,-2,18,6],[45,-5,10,6],[47,-6,6,2],[56,-3,4,4]])box(u,h+v,w,z,'#727e94')
 box(42,h-2,4,1,'#a5afbd');box(46,h-5,7,1,'#a5afbd')
 for(let k=0;k<3;k++){const f=(t*2+k*.34)%1;box(43+7*k,h+5+r(4*f),1,2,'#6d9ec7')}
 s.globalAlpha=1
 }
 }
}


 return (mode,time,showShadow)=>{
   pose(mode,time,showShadow)
   return stage
 }
};

factories.tea=function(img){
function tea(g,img){
 const layer=()=>{const c=createCanvas(112,98);c.width=112;c.height=98;return c.getContext('2d')}
 const raw=layer(),base=layer(),cup=layer()
 raw.drawImage(img,0,0,112,98,0,0,112,98)
 const data=raw.getImageData(0,0,112,98)
 for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>127?255:0
 for(let y=85;y<90;y++)for(let x=30;x<80;x++)if(x<41||x>69||(x>=53&&x<=57))data.data[(y*112+x)*4+3]=0
 base.putImageData(data,0,0)
 const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const ink='#271410',cream='#ffe0bf',shade='#c08b65'
 const spans=[[65,72],[63,74],[62,76],[62,77],[62,77],[62,77],[63,76],[64,75],[65,72],[67,70]]
 spans.forEach(([l,r],j)=>{
   const y=44+j
   cup.drawImage(base.canvas,l,y,r-l+1,1,l,y,r-l+1,1)
   base.clearRect(l,y,r-l+1,1)
   if(y>=45&&y<=51)box(base,l,y,1,1,ink)
   if(y===51)box(base,64,y,12,1,ink)
   if(y===52)box(base,65,y,8,1,shade)
   if(y===53)box(base,67,y,4,1,cream)
 })
 function steam(x,y,time,phase,opacity){
   const k=(time/1920+phase)%1
   const h=Math.round(6+4*Math.sin(k*Math.PI))
   const offset=Math.floor(k*10)
   const strength=Math.min(1,k*5,(1-k)*5)*opacity
   for(let i=0;i<h;i++){
     const u=x+Math.round(Math.sin(i*.51+k*4)*1.5)+Math.floor((offset+i)*.23)
     g.globalAlpha=strength*(.66-.36*i/h)
     box(g,u,y-offset-i,2,1,'#9a7663')
   }
   g.globalAlpha=1
 }
 return function draw(t,blink,sw,rest=false,tilt=0){
   g.clearRect(0,0,112,98);g.imageSmoothingEnabled=false
   if(rest){g.drawImage(raw.canvas,0,0);return}
   const cycle=t%2880,lift=+(cycle>=350&&cycle<2200),up=+(cycle>=520&&cycle<2050)
   g.drawImage(base.canvas,0,71,112,27,0,71,112,27)
   g.drawImage(base.canvas,0,63,112,8,0,63-lift,112,8+lift)
   g.drawImage(base.canvas,0,44,112,19,0,44-lift,112,19)
   g.drawImage(base.canvas,0,12,112,32,0,12-up,112,32+up-lift)
   if(blink>=0&&blink<185){
     for(const x of [55,62]){
       box(g,x,36-up,2,3,'#fac4a2')
       box(g,x-1,38-up,3,1,ink)
     }
   }
   // Pivot at the contact edge of the cup, with smaller rebounds.
   const beats=[0,.075,.14,.14,.09,0,-.10,-.115,-.07,0,0,.075,.09,.055,0,-.06,-.045,0]
   const theta=tilt||beats[Math.floor(sw/70)]||0
   const pivot=theta>0?70:67
   const lean=Math.round(8*theta)
   for(let x=62;x<=77;x++){
     const rise=Math.min(0,Math.round((x-pivot)*theta))
     g.drawImage(cup.canvas,x,44,1,7,x+lean,44+rise-lift,1,7)
     g.drawImage(cup.canvas,x,51,1,3,x,51+rise-lift,1,3)
   }

   const trail=Math.round(7*(beats[Math.floor(sw/70)-2]||0))
   steam(70+trail,42-lift,t,0,1)
   steam(74+trail,42-lift,t,.5,.76)
 }
}
const W=104,H=102
const clamp=x=>Math.min(1,Math.max(x,0)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x)),r=Math.round
const c=createCanvas(112,98),g=c.getContext('2d'),draw=tea(g,img)
const stage=createCanvas(W,H),s=stage.getContext('2d');s.imageSmoothingEnabled=false
const box=(x,y,w,h,col)=>{s.fillStyle=col;s.fillRect(r(x),r(y),w,h)}
const ink='#271a1b',gold='#f2a92b'
function star(x,y,d){
 if(d<=0)return
 box(x-d,y,2*d+1,1,gold);box(x,y-d,1,2*d+1,gold)
 if(d>=3)box(x-1,y-1,3,3,'#ffcf44')
 box(x,y,1,1,'#fffde2')
}
function pose(i,t,showShadow){
 s.clearRect(0,0,W,H)
 const ramp=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const breath=(t*1200)%2880,up=+(breath>=350&&breath<2200)
 const win=i===1,loss=i===2
 if(showShadow)drawShadow(s,51,90)
 const toast=win?pulse(.54,1.19,3.8,4.38):0
 const tilt=loss?(.29*pulse(.66,.94,1,1.19)-.14*pulse(1.03,1.2,1.25,1.48)+.08*pulse(1.3,1.5,1.54,1.72)):0
 const sad=loss&&t>1.65&&t<4.34
 draw(t*1200,sad?92:t*1200-464,i?-1:t*1200-1280,false,tilt)
 const dx=r(3*toast),dy=-r(5*toast+1.1*pulse(1.24,1.47,1.53,1.79)*toast)
 const shift=loss?-r(3*pulse(.76,.94,1.1,1.42)):0
 const bob=loss?r(2*pulse(1.49,1.91,4.21,4.65)):0
 if(!dx&&!dy){
  s.drawImage(c,0,0,112,72,-4+shift,3+bob,112,72)
  s.drawImage(c,0,72,112,7,-4,75+bob,112,7-bob)
  s.drawImage(c,0,79,112,19,-4,82,112,19)
 }else{
  const tray=createCanvas(112,98),q=tray.getContext('2d')
  for(let y=12;y<=61;y++){
   const l=y<44?71:y<51?62:y<53?61:y===53?55:y===54?52:y<=59?51:y===60?54:66
   const end=y===61?73:83
   q.drawImage(c,l,y-up,end-l,1,l,y-up,end-l,1)
   g.clearRect(l,y-up,end-l,1)
   if(y>=51&&y<=60){
    g.fillStyle=ink;g.fillRect(l,y-up,67-l,1)
    g.fillStyle=y<56?'#883e29':'#b8573c';g.fillRect(l,y-up,65-l,1)
    if(y>=54){g.fillStyle="#34201c";g.fillRect(51,y-up,2,1);g.fillStyle="#883e29";g.fillRect(53,y-up,1,1);g.fillRect(63,y-up,2,1);g.fillStyle="#ce6f4e";g.fillRect(55,y-up,1,1);if(y===59){g.fillStyle="#783524";g.fillRect(53,y-up,12,1)}}
   }
  }
  s.drawImage(c,-4,3)
  s.drawImage(tray,dx-4,3+dy)
 }
 if(!i)return
 if(win){
  for(const [x,y,z] of [[83,44,.79],[90,33,1.05],[23,45,1.25],[83,53,1.48],[33,26,1.81],[87,41,2.08]])star(x,y-6*clamp((t-z)/.68),r(3*Math.sin(Math.PI*clamp((t-z)/.68))))
  const f=clamp((t-1.04)/3.24)
  if(f>0&&f<1){
   const heart=['0111001110','1222112221','1233222221','1222222221','1222222221','0122222210','0012222100','0001221000','0000110000']
   s.globalAlpha=Math.min(1,f*7,(1-f)*7)
   for(let j=0;j<9;j++)for(let k=0;k<10;k++)if(+heart[j][k])box(68+k+2*Math.sin(6*f),34-r(20*f)+j,1,1,['','#a14230','#ef7453','#ffeacf'][heart[j][k]])
   s.globalAlpha=1
  }
  return
 }
 {
 if(t>.9&&t<1.46){box(25,31,2,6,'#b45f39');box(25,39,2,2,'#b45f39')}
 for(let j=0;j<5;j++){
  const f=clamp((t-.82-j*.044)/(.72+j*.05))
  if(f<=0||f>=1)continue
  const x=66+23*f+j*Math.sin(Math.PI*f),y=47+41*f*f-(17-j*2)*Math.sin(f*Math.PI)
  box(x,y,2,3,'#803f22');box(x,y,1,1,'#d3833f')
 }
 const puddle=pulse(1.53,1.85,3.67,4.19)
 if(puddle>0){const w=r(7*puddle);box(88-w,89,2*w,2,'#a3633d');box(89-w,88,w,1,'#d79b60')}
 const cloud=pulse(1.92,2.32,4.25,4.68)
 if(cloud>0){
 s.globalAlpha=cloud;const h=8+r((1-cloud)*4)+up
 for(const [u,v,w,z] of [[39,0,23,4],[41,-2,18,6],[45,-5,10,6],[47,-6,6,2],[56,-3,4,4]])box(u,h+v,w,z,'#727e94')
 box(42,h-2,4,1,'#a5afbd');box(46,h-5,7,1,'#a5afbd')
 for(let k=0;k<3;k++){const f=(t*2+k*.34)%1;box(43+7*k,h+5+r(4*f),1,2,'#6d9ec7')}
 s.globalAlpha=1
 }
 }
}


 return (mode,time,showShadow)=>{
   pose(mode,time,showShadow)
   return stage
 }
};

const renderers = new Map();
export function motion(role, mode, seconds, showShadow=true){
 if(!renderers.has(role.key))renderers.set(role.key,factories[role.key](role.atlas.image));
 // Keep attack timing intact. Ease the final second into a hold instead of resetting to idle.
 const t=mode===0 ? seconds%4.8 : seconds<=2.8 ? seconds : 2.8 + Math.min(1,(seconds-2.8)/2)**0.65;
 return renderers.get(role.key)(mode,Math.floor(t*25)/25,showShadow);
}
