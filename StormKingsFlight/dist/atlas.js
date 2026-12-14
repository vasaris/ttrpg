'use strict';
function createAtlas(g,loc,nav,actions,world){
 const $=id=>document.getElementById(id), N=North;
 const canvas=$('atlasMap'), box=$('mapBox'),list=$('catalogList'),query=$('query');
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const [x0,y0,x1,y1]=N.bounds;
 let w,h,scale,homeScale,cx=0,cy=0,last=null,selection,mouse=null,pins=[],pos,live,focus=-1;
 let safe,base,hover=-1,herd=[],picked=null,life=true;
 const tones={road:'#f6dc9c',giant:'#ff9a61',dragon:'#ff5a4a',castle:'#e9f2ff',ship:'#a7dcf5',ally:'#8fc3ff',foe:'#d59cff',folk:'#c9d79a',wild:'#9fd08d'};
 const names=['Ориентир','Поселение','Город','Крепость','Святилище','Привал'];
 const terrain=new Float32Array(g.memory.buffer,g.topography(),690*320*4);
 const rad=Math.PI*2;
 function mapRaster(){
  const map=document.createElement('canvas');map.width=2590;map.height=1096;
  const c=map.getContext('2d'),data=c.createImageData(map.width,map.height);
  const linear=(n,m,d)=>n+(m-n)*d;
  let seed=12676;
  const random=()=>((seed=Math.imul(seed,16807)>>>0)>>>8)/16777216;
  for(let y=0,p=0;y<map.height;y++){
   const v=(y+30+64)*.25;
   for(let x=0;x<map.width;x++,p+=4){
    const u=(x-850+940)*.25;
    const a=(Math.floor(u)+Math.floor(v)*690)*4,b=a+2760,r=u%1,t=v%1;
    const read=i=>linear(linear(terrain[a+i],terrain[a+i+4],r),linear(terrain[b+i],terrain[b+i+4],r),t);
    const z=read(0),tree=read(1),ice=read(2),sand=read(3);
    let R,G,B,grain=random()*7-3.5;
    if(z<0){
     const shallow=Math.exp(z/231);
     R=13+shallow*18;G=40+shallow*57;B=55+shallow*58;
     if(z>-48||Math.floor(-z/6)%17===0&&z>-770)grain+=9;
     grain+=3*Math.sin(y*.125+x*.045+Math.sin(x*.04));
    }else{
     const mountain=clamp(z/1410,0,1),snow=clamp(ice*.65+Math.max(0,z-1200)/3100,0,1);
     const rise=(linear(terrain[b+4]-terrain[b-4],terrain[b+8]-terrain[b],r)*t+
      linear(terrain[a+4]-terrain[a-4],terrain[a+8]-terrain[a],r)*(1-t)+
      linear(terrain[b]-terrain[a-2760],terrain[b+4]-terrain[a-2756],r)*(1-t)+
      linear(terrain[b+2760]-terrain[a],terrain[b+2764]-terrain[a+4],r)*t);
     const light=clamp(rise*.0028,-.54,.48);
     R=87+31*mountain-42*tree+76*sand;G=109-8*mountain-21*tree+11*sand;B=92-3*mountain-17*tree-24*sand;
     R=linear(R,212,snow);G=linear(G,222,snow);B=linear(B,222,snow);
     grain+=light*79+(random()-.5)*tree*26;
     if((z%180)<8)grain-=12;
     if(z<23)grain+=32;
    }
    data.data[p]=R+grain;data.data[p+1]=G+grain;data.data[p+2]=B+grain;data.data[p+3]=255;
   }
  }
  c.putImageData(data,0,0);return map;
 }
 const px=(x,y)=>[(x-cx)*scale+w*.5,(y-cy)*scale+h*.5];
 const units=(x,y)=>[cx+(x-w*.5)/scale,cy+(y-h*.5)/scale];
 function here(){return N.sheet([pos[0],pos[2]])}
 function format(m){return m>=1000?(m/1000).toLocaleString('ru',{maximumFractionDigits:m>1e5?0:1})+' км':Math.round(m)+' м'}
 const dist=d=>Math.hypot(pos[0]-d[0],pos[2]-d[2]);
 function dot(c,x,y,r,fill,edge){
  c.beginPath();c.arc(x,y,r,0,rad);if(fill){c.fillStyle=fill;c.fill()}if(edge){c.strokeStyle=edge;c.stroke()}
 }
 function needle(c,x,y,facing,r){
  c.save();c.translate(x,y);c.rotate(facing);c.beginPath();c.moveTo(0,-r*1.33);c.lineTo(-r*.77,r*.89);c.lineTo(0,r*.49);c.lineTo(r*.77,r*.89);c.closePath();
  c.fillStyle='#9df9ff';c.strokeStyle='#0a252f';c.lineWidth=1.8;c.stroke();c.fill();c.restore();
 }
 function draw(){
  if(!$('catalog').open)return;
  if(!base)base=mapRaster();
  let dpr=Math.min(2,devicePixelRatio);
  w=box.clientWidth;h=box.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)){
   canvas.width=w*dpr;canvas.height=h*dpr;
  }
  const c=canvas.getContext('2d');
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#0e2635';c.fillRect(0,0,w,h);
  const [l,u]=px(x0,y0);
  c.drawImage(base,l,u,(x1-x0)*scale,(y1-y0)*scale);
  c.lineJoin='round';
  const poly=(arr,color,width,dash=[])=>{
   c.setLineDash(dash);c.lineWidth=width;c.strokeStyle=color;
   for(const stroke of arr){
    c.beginPath();stroke.forEach((p,i)=>{let [x,y]=px(...p);if(i)c.lineTo(x,y);else c.moveTo(x,y)});c.stroke()
   }
   c.setLineDash([]);
  };
  poly(N.rivers,'#7acbddce',Math.min(3,.77+scale*.38));
  poly(N.roads,'#322e25a0',Math.min(3.3,.98+scale*.54));
  poly(N.roads,'#f2ca87bd',Math.min(1.85,.7+scale*.38),[3,2]);
  c.strokeStyle='#c2def615';c.lineWidth=1;
  const grid=scale<1?200:scale<3?50:20;
  for(let i=x0;i<x1;i+=grid){let [x]=px(i,0);c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}
  for(let j=y0;j<y1;j+=grid){let [,y]=px(0,j);c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
  // The living world: an arrow for everything that travels, pointing the way it goes.
  herd=[];
  if(world&&life)for(const e of world.all){
   const family=world.kinds[e.kind][2],major=family==='giant'||family==='dragon'||family==='castle';
   if(!major&&scale<1.05&&e!==selection.being)continue;
   const [x,y]=px(...N.sheet([e.x,e.z]));if(x<-9||y<-9||x>w+9||y>h+9)continue;
   const r=major?5.2:3.5;
   c.save();c.translate(x,y);c.lineWidth=1.2;c.strokeStyle='#0c1c26';c.fillStyle=tones[family];
   if(family==='castle'){c.beginPath();c.arc(0,0,r,0,rad);c.fill();c.stroke();c.beginPath();c.arc(0,0,r+3,0,rad);c.strokeStyle='#e9f2ff88';c.stroke()}
   else{c.rotate(e.yaw);c.beginPath();c.moveTo(0,-r*1.35);c.lineTo(-r*.8,r*.85);c.lineTo(0,r*.4);c.lineTo(r*.8,r*.85);c.closePath();c.fill();c.stroke()}
   c.restore();herd.push([x,y,e]);
  }
  const used=[[0,0,w<500?205:310,w<500?64:88],[w-48,h-183,w,h],[0,h-51,158,h]];
  function label(text,x,y,size,color,align='center',force=false,italic=false){
   c.font=(italic?'italic ':'')+size+'px Georgia,serif';
   const tw=c.measureText(text).width,L=align==='center'?x-tw*.5:align==='right'?x-tw:x;
   if(L<4||L+tw>w-4||y<size||y>h-6||(!force&&used.some(b=>L<b[2]+6&&L+tw>b[0]-6&&y>=b[1]-3&&y-size<b[3]+3)))return false;
   used.push([L,y-size,L+tw,y]);c.textAlign=align;
   c.lineWidth=3.1;c.strokeStyle='#0a1e28bc';c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);return true;
  }
  const chart=N.sheet([selection.p[0],selection.p[2]]);
  if(dist(selection.p)>120){
   poly([[here(),chart]],'#f8d698e6',1.35,[5,5]);
  }
  const grad=c.createLinearGradient(0,0,0,Math.min(108,h*.3));grad.addColorStop(0,'#081c29d9');grad.addColorStop(1,'#081c2900');c.fillStyle=grad;c.fillRect(0,0,w,h*.3);
  pins=[];
  const order=[];
  for(let i=0;i<loc.length;i++){
   if(!N.enabled(i,safe))continue;
   let [x,y]=px(...N.spots[i]);if(x<-12||y<-12||x>w+12||y>h+12)continue;
   const s=i===selection.i||i===hover,major=i<22,minimal=!s&&!major&&scale<.9;
   order.push([i,x,y,s,major,minimal]);pins.push([x,y,i]);
  }
  order.sort((a,b)=>Number(b[3])-Number(a[3])||a[0]-b[0]);
  for(const [i,x,y,s,major,minimal] of order){
   if(minimal&&i>28)continue;
   const color=s?'#fff2b9':major?'#ffe5aa':'#edf4e7';
   const n=s?15:major?13:12;
   label(loc[i][0],x+9,y+4,n,color,'left')||label(loc[i][0],x-9,y+4,n,color,'right')||s&&label(loc[i][0],x,y+26,14,color,'center',true);
  }
  for(const [s,x,y] of N.districts){
   const a=px(x,y);label(s,...a,clamp(12+scale*3,12,20),'#d5e4d5bd','center',false,true);
  }
  for(const [i,x,y,s,major,minimal] of order.reverse()){
   c.lineWidth=1.5;
   if(major||s){
    c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=s?'#fff6d0':'#f2bc62';
    const r=s?5:3.5;c.fillRect(-r,-r,2*r,2*r);c.strokeStyle='#403324';c.strokeRect(-r,-r,2*r,2*r);c.restore();
   }else dot(c,x,y,minimal?2.15:3.6,'#f7e9ca','#26353a');
  }
  const [xx,yy]=px(...chart);c.lineWidth=1.7;
  dot(c,xx,yy,11,'#ffba351e','#ffe8a2');dot(c,xx,yy,14,null,'#fcdb8e6e');
  if(selection.i<0)dot(c,xx,yy,4,'#ffe08b');
  const [px1,py1]=px(...here());needle(c,px1,py1,pos[3],10);
  const miles=[.5,1,2,5,10,20,50,100,200,500].filter(k=>k*N.mile/N.U*scale<Math.min(w*.3,142)).pop()||.5;
  $('scaleBar').style.width=(miles*N.mile/N.U*scale)+'px';$('scaleBar').textContent=miles+' mi · '+format(miles*N.mile);
 }
 function fit(full=false){
  w=box.clientWidth;h=box.clientHeight;
  homeScale=Math.min(w/(x1-x0),h/(y1-y0))*.96;
  if(full){scale=homeScale;cx=(x0+x1)*.5;cy=(y0+y1)*.5}
  else{scale=Math.max(.41,Math.min(w/1330,h/1145)*1.13);cx=914;cy=556;
   let [a,b]=here();if(a<200||a>1500||w<600){cx=a;cy=b;scale=Math.max(scale,.98)}
  }
  draw();
 }
 function zoom(value,x=w*.5,y=h*.5){
  let [a,b]=units(x,y);scale=clamp(scale*value,homeScale,56);
  cx=a-(x-w*.5)/scale;cy=b-(y-h*.5)/scale;draw();
 }
 function update(){
  const i=selection.i;
  $('pinName').textContent=selection.name;
  const m=dist(selection.p);
  $('pinType').textContent=i===-2?'Живой мир':i<0?'Своя точка':i<22?'Большой тур  •  '+String(i+1).padStart(2,'0'):names[N.extra[i-22][4]];
  const story=i>=0&&i<22?Saga.at(i,safe)[0]:null,seat=i>=22?Saga.rulers[N.extra[i-22][1]]:null;
  $('pinNote').textContent=i===-2?world.describe(selection.being).detail:story?'Глава '+story.ch+' · '+story.name:seat?'Правит '+seat:'';
  $('pinDistance').textContent=(m<.8?'Вы здесь':format(m)+'  ·  '+(m/N.mile).toLocaleString('ru',{maximumFractionDigits:1})+' mi')+(i===16?'  ·  −914 м':i===15?'  ·  +1 609 м':'');
  $('teleport').disabled=false;
  $('autofly').disabled=nav.dist(pos,selection.p)<2;
  $('mark').disabled=nav.dist(pos,selection.p)<2;
  for(const b of list.children)b.classList.toggle('active',+b.dataset.key===i);
  draw();
 }
 function choose(i,center=true){
  selection={i,p:nav.spot(i),name:loc[i][0]};
  if(center){
   const [a,b]=N.spots[i];cx=a;cy=b;scale=Math.max(scale,.84);
  }else list.querySelector('[data-key="'+i+'"]')?.scrollIntoView({block:'nearest'});
  update();
 }
 function redrawList(){
  const q=query.value.trim().toLowerCase().replaceAll('ё','е');
  list.replaceChildren();
  const order=loc.map((l,i)=>i).filter(i=>N.enabled(i,safe)&&loc[i].slice(0,2).join(' ').toLowerCase().replaceAll('ё','е').includes(q));
  if(!q)order.sort((a,b)=>a===focus?-1:b===focus?1:a<22||b<22?a-b:dist(nav.spot(a))-dist(nav.spot(b)));
  for(let i of order){
   const b=document.createElement('button');b.dataset.key=i;
   b.innerHTML='<i>'+(i<22?String(i+1).padStart(2,'0'):'◇')+'</i><span>'+loc[i][0]+'<small>'+loc[i][1]+'</small></span><em>'+format(dist(nav.spot(i)))+'</em>';
   b.onclick=()=>choose(i);list.append(b);
  }
  for(const id of ['teleport','autofly','mark'])$(id).disabled=!order.length;
  if(!order.length)list.textContent='Место не найдено';
  else if(q)choose(order[0]);
 }
 query.oninput=redrawList;
 query.onkeydown=e=>{if(e.code==='Enter')list.querySelector('button')?.click()};
 function send(type){$('catalog').close();actions(type,selection)}
 $('teleport').onclick=()=>send('jump');$('autofly').onclick=()=>send('pilot');$('mark').onclick=()=>send('pin');
 $('zoomIn').onclick=()=>zoom(1.65);$('zoomOut').onclick=()=>zoom(.61);$('fit').onclick=()=>fit(true);
 $('locate').onclick=()=>{[cx,cy]=here();scale=Math.max(scale,2.45);draw()};
 $('lifeToggle').onclick=e=>{life=!life;e.currentTarget.setAttribute('aria-pressed',String(life));draw()};
 const position=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
 function find(x,y){
  let best=14,id=-1;
  for(let [a,b,i] of pins){let d=Math.hypot(a-x,b-y);if(d<best){best=d;id=i}}
  if(id<0){best=12;for(const [a,b,e] of herd){const d=Math.hypot(a-x,b-y);if(d<best){best=d;id=-2;picked=e}}}
  return id;
 }
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0016),...position(e))};
 const touches=new Map();let pinch=0;
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);const [a,b]=position(e);touches.set(e.pointerId,[a,b]);
  mouse={a,b,cx,cy,drag:false};pinch=0;
 };
 canvas.onpointermove=e=>{
  let [x,y]=position(e);
  const lastHover=hover;
  if(touches.has(e.pointerId))touches.set(e.pointerId,[x,y]);
  if(touches.size===2){
   const [[a,b],[u,v]]=Array.from(touches.values()),d=Math.hypot(a-u,b-v);
   if(pinch>0)zoom(d/pinch,(a+u)/2,(b+v)/2);
   pinch=d;mouse=null;return;
  }
  if(mouse){
   if(Math.hypot(x-mouse.a,y-mouse.b)>4)mouse.drag=true;
   if(mouse.drag){
    cx=clamp(mouse.cx-(x-mouse.a)/scale,x0,x1);cy=clamp(mouse.cy-(y-mouse.b)/scale,y0,y1);
    hover=-1;draw();
   }
  }else{
   hover=find(x,y);canvas.style.cursor=hover!==-1?'pointer':'crosshair';
   if(lastHover!==hover)draw();
  }
 };
 canvas.onpointerup=e=>{
  const start=mouse;mouse=null;touches.delete(e.pointerId);
  if(!start||start.drag)return;
  const [x,y]=position(e),i=find(x,y);
  if(i>=0){choose(i,false);return}
  if(i===-2){selection={i:-2,p:world.vantage(picked),name:world.describe(picked).name,being:picked};update();return}
  const [a,b]=units(x,y);if(a<x0||a>x1||b<y0||b>y1)return;
  const [X,Z]=N.metres([a,b]);
  selection={i:-1,p:[X,Math.max(0,g.relief(a,b))+78,Z,0,-.21,0],name:'Метка на карте'};
  update();
 };
 canvas.onpointercancel=e=>{touches.delete(e.pointerId);mouse=null};
 addEventListener('resize',()=>{if($('catalog').open)fit(false)});
 function open(cam,i,target,s){
  pos=cam.slice();focus=i;safe=s;selection=target||{i,p:nav.spot(i),name:loc[i][0]};
  query.value='';redrawList();hover=-1;fit(false);
  if(target){const [x,y]=N.sheet([selection.p[0],selection.p[2]]);const [a,b]=here();cx=(x+a)*.5;cy=(y+b)*.5;scale=Math.max(homeScale,Math.min(scale,w*.77/(Math.abs(x-a)+1),h*.74/(Math.abs(y-b)+1)))}
  update();
 }
 function radar(cam,s,target,speed){
  if(!base)base=mapRaster();
  const c=$('compass').getContext('2d'),[a,b]=N.sheet([cam[0],cam[2]]);
  const factor=clamp(2.15/Math.max(1,speed/3500)**.41,.24,2.15);
  c.setTransform(2,0,0,2,138,138);c.fillStyle='#112b3c';c.fillRect(-70,-70,140,140);
  c.drawImage(base,(x0-a)*factor,(y0-b)*factor,(x1-x0)*factor,(y1-y0)*factor);
  c.lineWidth=.84;
  for(const [paths,color] of [[N.roads,'#e4cc90a6'],[N.rivers,'#83cbe6d1']]){
   c.strokeStyle=color;c.beginPath();
   for(const r of paths)r.forEach(([x,y],i)=>{if(i)c.lineTo((x-a)*factor,(y-b)*factor);else c.moveTo((x-a)*factor,(y-b)*factor)});c.stroke();
  }
  for(let i=0;i<loc.length;i++)if(N.enabled(i,s)){
   const [x,y]=N.spots[i];dot(c,(x-a)*factor,(y-b)*factor,i<22?3.35:2.1,i<22?'#fbd788':'#faf2dc','#152727');
  }
  if(world)for(const e of world.all){
   const [x,y]=N.sheet([e.x,e.z]),u=(x-a)*factor,v=(y-b)*factor;
   if(u*u+v*v<4700)dot(c,u,v,world.kinds[e.kind][2]==='road'?1.3:2,tones[world.kinds[e.kind][2]],'#10202a');
  }
  if(target){
   const [x,y]=N.sheet([target.p[0],target.p[2]]);const f=Math.min(factor,57/Math.max(.001,Math.hypot(x-a,y-b)));
   c.setLineDash([3,3]);c.beginPath();c.moveTo(0,0);c.lineTo((x-a)*f,(y-b)*f);c.strokeStyle='#fff3b7';c.stroke();c.setLineDash([]);
   dot(c,(x-a)*f,(y-b)*f,5,'#dc9939','#fff6c7');
  }
  needle(c,0,0,cam[3],8);c.textAlign='center';c.font='bold 12px Georgia';c.fillStyle='white';c.fillText('С',0,-52);
 }
 return {open,radar,pick:i=>choose(i)};
}
