'use strict';
(()=>{
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search);
const loc=[
 ['Лес Ардип','Ardeep Forest',246],['Найтстоун','Nightstone',293],['Башня Зефироса','Tower of Zephyros',274],['Брин-Шандер','Bryn Shander',260],
 ['Золотые Поля','Goldenfields',272],['Трибор','Triboar',271],['Каменный мост','Stone Bridge',258],['Древо Праотца','The Grandfather Tree',284],
 ['Хребет Мира','Spine of the World',297],['Око Всеотца','Eye of the All-Father',301],['Воронья скала','Raven Rock',296],['Градд Хог','Grudd Haug',241],
 ['Ущелье Мёртвых Камней','Deadstone Cleft',243],['Свардборг','Svardborg',259],['Айронслаг','Ironslag',256],['Лин Армаал','Lyn Armaal',322],
 ['Мальстрём','Maelstrom',288],['«Великая дама»','The Grand Dame',262],['Пурпурные скалы','The Purple Rocks',179],['«Моркот»','The Morkoth',327],
 ['Аскор','Ascore',306],['Погибель пустыни','Doom of the Desert',437]
];
const start=[0];for(let i=0;i<loc.length;i++)start.push(start[i]+loc[i][2]/30);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const fmt=n=>String(n).padStart(2,'0');
const clock=s=>Math.floor(s/60)+':'+fmt(Math.floor(s%60));
const dur=i=>loc[i][2]/30;
const icon=k=>'<svg aria-hidden="true"><use href="#i-'+k+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)));
const setIcon=(id,k,title)=>{const el=$(id);el.innerHTML=icon(k);el.setAttribute('aria-label',title);el.title=title};
const sound=createSound(),coarse=matchMedia('(pointer:coarse)').matches;
const safe=$('safe'),strip=$('strip'),catalog=$('catalog'),keyboard=$('keyboard');
let canvas=$('world'),selected=0,count=22,total,phase='home',region=-1,at=0,anim=0,elapsed=0;
let isPaused=false,clean=false,busy=false,manualAudio=false,pending=null,returnSpot=null,zoom=1;
let g,u,renderer,quality='auto',gpuBlocked=false,dirty=false;
let manualSceneTime=0,cam=[0,0,0,0,0,0],vel=[0,0,0],pressed=new Set(),look=null,stick=[0,0],lift=0;
let hintUntil=0,notifyTimer,lastTime=performance.now(),lastMeter=0,scale=1,perf=0,samples=0;
let gate=null, showGate=false, gateLock=0;
let nextEvent=7,drift=null,weatherTime=0;
const viewSrc=i=>window.northViews?window.northViews[i]:'views/'+fmt(i)+'.webp';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const photoName=i=>'North-'+fmt(i+1)+'-'+loc[i][1].replaceAll(' ','-')+'.png';
for(let i=0;i<32;i++){
 const el=document.createElement('i');
 el.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*104+'%;animation-duration:'+(7+Math.random()*7)+'s;animation-delay:-'+(Math.random()*14)+'s';
 $('motes').append(el)
}
function notify(t,ms=2600){
 $('notice').hidden=false;$('notice').textContent=t;clearTimeout(notifyTimer);
 notifyTimer=setTimeout(()=>$('notice').hidden=true,ms);
}
function hint(t,ms=4400){$('hint').textContent=t;$('hint').style.opacity=1;hintUntil=performance.now()+ms}
function silent(v){
 const on=sound.toggle(v);setIcon('sound',on?'sound':'mute',on?'Выключить звук':'Включить звук');
 $('sound').setAttribute('aria-pressed',String(on));
}
function autoAudio(){if(!manualAudio&&!sound.enabled)silent(true)}
$('sound').onclick=()=>{manualAudio=true;silent(!sound.enabled)};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Полноэкранный режим недоступен в этом браузере.')}};
if(!document.fullscreenEnabled)$('full').hidden=true;
document.addEventListener('fullscreenchange',()=>setIcon('full',document.fullscreenElement?'exit':'full',document.fullscreenElement?'Выйти из полного экрана':'На весь экран'));
function pageStep(){return Math.max(1,Math.round(strip.clientWidth/(strip.firstChild.offsetWidth+12))-1)}
function scrollStrip(dir){
 let i=Math.round(strip.scrollLeft/(strip.children[1].offsetLeft-strip.children[0].offsetLeft)),j=i+dir*pageStep();
 if(dir>0&&strip.scrollWidth-strip.clientWidth-strip.scrollLeft<4)j=0;
 else if(dir<0&&i===0)j=count-1;
 const el=strip.children[clamp(j,0,count-1)];
 strip.scrollTo({left:el.offsetLeft-strip.firstChild.offsetLeft,behavior:reduced?'instant':'smooth'});
}
$('back').onclick=()=>scrollStrip(-1);$('forward').onclick=()=>scrollStrip(1);
function select(i,center=true){
 selected=i;
 for(const group of [strip,$('tiles')]) [...group.children].forEach((b,j)=>{b.classList.toggle('chosen',j===i);b.setAttribute('aria-pressed',String(j===i))});
 if(center&&phase==='home')strip.children[i].scrollIntoView({block:'nearest',inline:'nearest',behavior:reduced?'instant':'smooth'});
 $('fly').title='Начать полёт • '+loc[i][0];$('fly').setAttribute('aria-description',loc[i][0]);
}
function buildList(){
 count=safe.checked?8:loc.length;total=start[count];$('duration').textContent=clock(Math.round(total));
 $('atlasText').textContent='Все локации · '+count;
 $('end').textContent=clock(Math.round(total));$('seek').max=total;
 for(const group of [strip,$('tiles')]){
  group.replaceChildren();
  for(let i=0;i<count;i++){
   const el=document.createElement('button');el.className='tile';
   el.innerHTML='<img draggable="false" alt="" src="'+viewSrc(i)+'"><strong>'+loc[i][0]+'</strong><small>'+loc[i][1]+'</small>';
   el.title=loc[i][1];el.onclick=()=>{
    if(catalog.open)catalog.close();
    if(phase==='home'){select(i);return}
    jump(i);
   };
   group.append(el);
  }
 }
 select(selected<count?selected:0,false);
}
safe.checked=q.get('safe')==='1';buildList();
safe.onchange=()=>{buildList();select(selected);notify(safe.checked?'Только первые восемь локаций. Финал скрыт.':'Открыты все 22 локации, включая финал.')};
function show(d){
 if(d.open){d.close();return}
 if(keyboard.open||catalog.open||busy)return;
 clearMotion();
 if(d===catalog)$('catHelp').textContent=phase==='home'?'Выбери место старта для свободного полёта. Большой тур начинается в лесу Ардип.':'Выбери, куда переместиться. Текущий режим полёта сохранится.';
 d.showModal();
 if(d===catalog)requestAnimationFrame(()=>{$('tiles').children[selected].scrollIntoView({block:'nearest'});$('tiles').children[selected].focus({preventScroll:true})})
}
for(const d of [catalog,keyboard]){
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
 d.addEventListener('close',()=>{lastTime=performance.now();if(phase!=='home')canvas.focus({preventScroll:true})});
}
$('help').onclick=()=>show(keyboard);$('open').onclick=$('atlas').onclick=()=>show(catalog);
function ready(){
 if(!pending)pending=(async()=>{
  const bytes=window.northBytes?Uint8Array.from(atob(window.northBytes),c=>c.charCodeAt(0)):await (await fetch('north.wasm')).arrayBuffer();
  const m=await WebAssembly.instantiate(bytes,{env:{sinf:Math.sin,cosf:Math.cos,atanf:Math.atan,powf:Math.pow,atan2f:Math.atan2}});
  g=m.instance.exports;g.__wasm_call_ctors();
 })().catch(e=>{pending=null;throw e});
 return pending;
}
function createCanvas(){
 let c=canvas.cloneNode(false);canvas.replaceWith(c);canvas=c;bindCanvas();
}
function createRenderer(){
 let gl;
 if(!gpuBlocked&&quality!=='cpu'){
  try{
   gl=canvas.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true,antialias:false,powerPreference:'high-performance'});
   if(gl){
    const r=graphics(gl,g);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(e.target===canvas){gpuBlocked=true;resetRenderer();notify('Продолжаем без аппаратного ускорения.')}});
    return r;
   }
  }catch(err){console.warn('WebGL',err);gpuBlocked=true;if(gl)createCanvas()}
 }
 return software(canvas,g);
}
function resetRenderer(){
 if(!renderer)return;
 renderer=null;createCanvas();renderer=createRenderer();
 if(region>=0){renderer.load(u,region);dirty=true}
 scale=1;samples=perf=0;
}
$('quality').onchange=()=>{
 const v=$('quality').value,restart=(v==='cpu')!==(quality==='cpu');
 quality=v;scale=1;samples=perf=0;dirty=true;
 if(restart)resetRenderer();
};
function size(){
 const aspect=innerWidth/innerHeight,gpu=renderer.gpu;
 let pixels=gpu?quality==='high'?3600000:quality==='low'?590000:1900000:quality==='high'?520000:quality==='low'?102000:214000;
 const maxW=gpu?Math.min(3456,innerWidth*devicePixelRatio):1056;
 let w=Math.min(maxW,Math.sqrt(pixels*aspect)*scale),h=w/aspect;
 if(!gpu&&h>1072){h=1072;w=h*aspect}
 w=Math.max(16,Math.floor(w/4)*4);h=Math.max(16,Math.floor(h/4)*4);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true}
 return Math.max(.595,.81*h/w)*zoom;
}
function clearMotion(){
 pressed.clear();vel.fill(0);stick=[0,0];look=null;lift=0;$('pad').firstChild.style.transform='';
}
function setPaused(val){
 isPaused=val;dirty=true;
 setIcon('pause',val?'play':'pause',val?'Продолжить • Пробел':'Пауза • Пробел');
 if(phase==='tour')$('placeMode').textContent=(val?'Пауза':'Большой тур')+'  ·  '+fmt(region+1)+' / '+count;
}
function mode(next){
 $('gateway').hidden=$('compassGate').hidden=true;phase=next;const auto=phase==='tour';
 document.body.dataset.screen=phase==='home'?'home':'fly';document.body.classList.toggle('tour',auto);
 $('inflight').hidden=phase==='home';$('timeline').hidden=$('pause').hidden=!auto;
 $('switch').innerHTML=icon(auto?'fly':'play')+(auto?'Взять управление':returnSpot?'Вернуться в тур':'Начать тур');
 $('switch').title='Переключить режим • T';
 setPaused(false);clearMotion();zoom=1;lastMeter=0;dirty=true;
 if(phase!=='home')canvas.focus({preventScroll:true});
}
function readCam(){
 const [x,y,z,a,b,c,roll]=u.subarray(27,34);
 cam=[x,y,z,Math.atan2(a-x,c-z),Math.atan2(b-y,Math.hypot(c-z,a-x)),reduced?0:roll*.78];
}
function regionAt(v){
 for(let i=0;i<count;i++)if(start[i+1]>v)return i;
 return count-1;
}
function travel(i,seconds=0){
 const change=region!==i;
 if(change){
  u=new Float32Array(g.memory.buffer,g.load(i,dur(i)),37);
  region=i;renderer.load(u,i);select(i,false);
 }
 elapsed=manualSceneTime=seconds;anim=seconds;at=start[i]+seconds;
 g.step(seconds);readCam();clearMotion();
 $('place').textContent=loc[i][0];$('placeMode').textContent=(phase==='tour'?(isPaused?'Пауза':'Большой тур'):'Свободный полёт')+'  ·  '+fmt(i+1)+' / '+count;
 for(const [k,label] of [['prev',loc[(i-1+count)%count][0]],['next',loc[(i+1)%count][0]]])$(k).title=label+' • '+(k==='prev'?'[':']');
 const [gx,gz,h]=[
  [0,98,7],[0,96,14],[21,119,45],[0,112,11],[0,97,8],[0,95,9],[0,112,18],[0,105,15],
  [0,105,9],[0,70,12],[5,127,24],[0,37,15],[0,121,14],[0,106,14],[0,66,14],[16,145,52],
  [0,81,15],[0,86,21],[0,127,13],[0,119,17],[0,138,22],[0,135,30]
 ][i];
 gate=[gx,Math.max(h,g.height(gx,gz)+5.5),gz];
 gateLock=weatherTime+1.1;
 $('gateway').hidden=$('compassGate').hidden=true;
 nextEvent=weatherTime+3+Math.random()*6;drift=null;lastMeter=0;dirty=true;
}
function moveTo(seconds){
 const t=clamp(seconds,0,total-.001),i=regionAt(t);travel(i,t-start[i]);lastTime=performance.now();
}
async function launch(tour,idx=0,seconds=0,gesture=true){
 if(busy)return;busy=true;if(gesture)autoAudio();
 $('mask').hidden=false;$('loading').textContent='Прокладываем маршрут…';
 try{
  await ready();
  if(!renderer)renderer=createRenderer();
  returnSpot=null;mode(tour?'tour':'free');weatherTime=0;
  if(tour)moveTo(seconds);else travel(clamp(idx,0,count-1),clamp(seconds,0,dur(clamp(idx,0,count-1))-.01));
  draw(0);lastTime=performance.now();
  hint(tour?(coarse?'Потяни за экран, чтобы взять управление':'WASD или перетаскивание мышью — взять управление'):
   (coarse?'Стик — движение · Обзор — пальцем · Справа — высота':'WASD — движение   ·   Мышь — обзор   ·   Пробел / Ctrl — высота'),5200);
 }catch(e){
  console.error(e);home();notify('Не удалось открыть 3D. Обнови страницу в современном браузере с WebAssembly.',7500);
 }finally{busy=false;$('mask').hidden=true}
}
function home(){
 setClean(false);mode('home');returnSpot=null;select(selected);if(!manualAudio)silent(false);
}
function jump(i){
 if(phase==='home'||busy)return;
 const idx=(i+count)%count;if(phase==='free'){returnSpot=null;$('switch').innerHTML=icon('play')+'Начать тур'}
 travel(idx);lastTime=performance.now();canvas.focus({preventScroll:true});
}
function takeover(){
 if(phase!=='tour')return;
 returnSpot={time:at,paused:isPaused};manualSceneTime=anim;
 const z=zoom;mode('free');zoom=z;
 $('placeMode').textContent='Свободный полёт  ·  '+fmt(region+1)+' / '+count;
 hint(coarse?'Кнопка внизу вернёт на маршрут':'Теперь управляешь ты   ·   T — вернуться в тур',3200);
}
function changeMode(){
 if(phase==='home')return;
 if(phase==='tour')takeover();
 else{
  const spot=returnSpot;returnSpot=null;mode('tour');
  moveTo(spot?spot.time:start[region]);setPaused(!!spot?.paused);hint('Большой тур   ·   '+(isPaused?'Пауза':'Маршрут продолжается'),2200);
 }
}
function setClean(v){
 clean=v;document.body.classList.toggle('clean',v);
 if(v){canvas.focus();notify(coarse?'Двойное касание вернёт интерфейс':'H — вернуть интерфейс',1600)}
}
function capture(){
 if(phase==='home')return;
 canvas.toBlob(blob=>{
  if(!blob)return;const a=document.createElement('a');a.download=photoName(region);a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),6000);notify('Кадр сохранён без интерфейса');
 },'image/png');
}
$('home').onclick=()=>{if(phase!=='home')home();else{select(0);strip.scrollLeft=0}};
$('fly').onclick=()=>launch(false,selected);
$('tour').onclick=()=>launch(true);
$('switch').onclick=changeMode;$('pause').onclick=()=>{setPaused(!isPaused);canvas.focus()};
$('next').onclick=()=>jump(region+1);$('prev').onclick=()=>jump(region-1);
$('capture').onclick=capture;$('hide').onclick=()=>setClean(true);
$('seek').oninput=e=>{moveTo(+e.target.value)};$('seek').onchange=()=>canvas.focus();
function move(dt){
 const key=(...names)=>names.some(n=>pressed.has(n))?1:0;
 const yaw=key('ArrowRight')-key('ArrowLeft'),pitch=key('ArrowUp')-key('ArrowDown');
 cam[3]+=dt*1.33*yaw;cam[4]=clamp(cam[4]+dt*1.04*pitch,-1.485,1.485);
 const ahead=key('KeyW')-key('KeyS')+stick[1],side=key('KeyD')-key('KeyA')+stick[0];
 const rise=key('Space','KeyE')-key('ControlLeft','ControlRight','KeyQ')+lift;
 const max=key('ShiftLeft','ShiftRight')?32:10.8;
 const v=max/Math.max(1,Math.hypot(ahead,side,rise)),f=Math.cos(cam[4])*ahead,c=Math.cos(cam[3]),s=Math.sin(cam[3]);
 const desired=[(s*f+c*side)*v,(rise*.83+Math.sin(cam[4])*ahead)*v,(c*f-s*side)*v];
 const lerp=1-Math.exp(-dt*10.9);
 for(let i=0;i<3;i++){vel[i]+=(desired[i]-vel[i])*lerp;cam[i]+=vel[i]*dt}
 cam[5]+=((reduced?0:.048*side+.042*yaw)-cam[5])*(1-Math.exp(-dt*5.9));
 const bound=region===9?[21.8,-4.5,84,33]:region===14?[15.3,-3,93,36]:region===15||region===2?[106,-65,168,128]:region===8?[35,-25,142,144]:region===21?[91,-48,171,116]:[88,-46,155,107];
 const ox=cam[0],oz=cam[2];cam[0]=clamp(ox,-bound[0],bound[0]);cam[2]=clamp(oz,bound[1],bound[2]);
 cam[1]=clamp(cam[1],g.height(cam[0],cam[2])+.69,bound[3]);
 if((ox!==cam[0]||oz!==cam[2])&&performance.now()>hintUntil)hint('Край локации   ·   '+(coarse?'Выбери другое место в атласе':'M — атлас   ·   R — к началу'),3200);
}
function gateHud(){
 const [x,y,z,a,b,r]=cam,dx=gate[0]-x,dy=gate[1]-y,dz=gate[2]-z;
 const sign=$('gateway'),marker=$('compassGate');
 const distance=Math.hypot(dx,dy,dz);
 if(distance<4.55&&weatherTime>gateLock){
   jump(region+1);hint('Переход   ·   '+loc[region][0],2300);return true;
 }
 const delta=Math.atan2(dx,dz)-a,angle=Math.atan2(Math.sin(delta),Math.cos(delta));
 marker.hidden=false;marker.style.transform='translateX('+clamp(angle*58/(Math.PI/4)-6,-90,81)+'px)';
 const side=dx*Math.cos(a)-dz*Math.sin(a),forward=dx*Math.sin(a)+dz*Math.cos(a);
 const vertical=dy*Math.cos(b)-forward*Math.sin(b),depth=forward*Math.cos(b)+dy*Math.sin(b);
 const ab=innerWidth*size()/Math.max(.01,depth);
 const sx=innerWidth/2+(side*Math.cos(r)+vertical*Math.sin(r))*ab;
 const sy=innerHeight/2-(vertical*Math.cos(r)-side*Math.sin(r))*ab;
 sign.hidden=clean||(!showGate&&distance>42)||(!showGate&&(depth<1||sx<12||sx>innerWidth-12||sy<55||sy>innerHeight-40));
 if(!sign.hidden){
  sign.firstChild.textContent=loc[(region+1)%count][0]+' · '+Math.round(distance)+' м';
  sign.style.left=clamp(depth<0?(angle<0?0:innerWidth):sx,105,innerWidth-105)+'px';
  sign.style.top=clamp(sy-5.2*ab,90,innerHeight-84)+'px';
 }
 return false;
}
function hud(now){
 if(now>hintUntil)$('hint').style.opacity=0;
 if(clean||now-lastMeter<120&&!dirty)return;lastMeter=now;
 const heading=(cam[3]/Math.PI*180%360+360)%360,step=Math.floor(heading/45);
 const card=['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'];
 const h=$('heading');if(h.dataset.step!==String(step)){
  h.innerHTML=Array.from({length:9},(_,i)=>'<div>'+card[(step+i+4)%8]+'</div>').join('');h.dataset.step=step;
 }
 h.style.transform='translateX('+(-58*(heading%45)/45)+'px)';
 if(phase==='tour'){
  $('passed').textContent=clock(at);$('seek').value=at;
  $('measure').textContent=loc[region][1];
 }else{
  const height=Math.max(0,cam[1]-g.height(cam[0],cam[2]));
  $('measure').textContent=Math.round(height)+' м над землёй   ·   '+Math.round(Math.hypot(...vel)*3.6)+' км/ч';
  if(region===16)$('measure').textContent=Math.round(height)+' м над дном   ·   '+Math.round(Math.hypot(...vel)*3.6)+' км/ч';
 }
}
// Free flight uses a separate timebase. This leaves the guided flight bookmark intact.
function draw(dt){
 if(phase==='tour'&&!isPaused){
  at+=dt;
  if(at>=total){
   if(region!==count-1)travel(count-1,dur(count-1)-.01);
   at=total-.001;manualSceneTime=dur(region)-.001;mode('free');
   $('placeMode').textContent='Свободный полёт  ·  '+fmt(region+1)+' / '+count;
   hint('Тур завершён. Можно продолжить свободный полёт.',5300);
  }else if(at>=start[region+1]){const n=regionAt(at);travel(n,at-start[n])}
 }
 if(!isPaused)weatherTime+=dt;
 if(phase==='tour')anim=at-start[region];
 else{
  manualSceneTime+=dt;
  anim=manualSceneTime%dur(region);move(dt);if(gateHud())anim=0;
 }
 const n=g.step(anim);
 if(phase==='tour')readCam();
 // Random local events. Flying animals and drifting lights appear in world coordinates.
 let extra=0;
 if(phase==='free'&&g.event){
  if(weatherTime>=nextEvent){
   drift={age:weatherTime,seed:Math.floor(Math.random()*1e6),x:cam[0],y:cam[1],z:cam[2],yaw:cam[3]};
   nextEvent=weatherTime+10+Math.random()*9;
  }
  if(drift&&weatherTime-drift.age<9)extra=g.event(weatherTime-drift.age,drift.seed,drift.x,drift.y,drift.z,drift.yaw);
 }
 if(phase==='free'&&g.portal){extra+=g.portal(...gate,weatherTime)}
 const f=size();renderer.frame(cam,weatherTime,f,n+extra);
 sound.tick(region,Math.hypot(...vel),cam[1],u[34],!isPaused);
 hud(performance.now());dirty=false;
}
function frame(t){
 requestAnimationFrame(frame);
 const raw=(t-lastTime)/1000;lastTime=t;
 if(document.hidden||keyboard.open||catalog.open||busy)return;
 if(phase==='home'){if(sound.enabled)sound.tick(2,0,0,0,false);return}
 if(isPaused&&!dirty){hud(t);return}
 try{draw(Math.min(.175,Math.max(0,raw)))}catch(e){
  console.error(e);
  if(renderer?.gpu){gpuBlocked=true;resetRenderer();notify('Продолжаем без WebGL.')}
  else{home();notify('Ошибка рендера. Попробуй запустить полёт заново.',5000)}
 }
 if(quality==='auto'&&raw>0&&raw<.26){
  perf+=raw;samples++;
  if(samples===26){
   const avg=perf/samples;
   if(avg>(renderer.gpu?.027:.055))scale=Math.max(renderer.gpu?.56:.68,scale*.88);
   else if(avg<(renderer.gpu?.0178:.032))scale=Math.min(1.12,scale*1.07);
   perf=samples=0;
  }
 }
}
function bindCanvas(){
 let tap=0;
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(clean&&e.pointerType==='touch'&&performance.now()-tap<345){setClean(false);tap=0;return}
  tap=performance.now();canvas.focus();canvas.setPointerCapture(e.pointerId);
  look={id:e.pointerId,x:e.clientX,y:e.clientY};if(!manualAudio&&!sound.enabled)autoAudio();
 });
 canvas.addEventListener('pointermove',e=>{
  if(!look||look.id!==e.pointerId)return;
  const dx=e.clientX-look.x,dy=e.clientY-look.y;
  if(phase==='tour'&&Math.hypot(dx,dy)<2)return;
  const p=look;if(phase==='tour'){takeover();look=p}
  const sensitivity=(coarse?.0065:.0042)/Math.sqrt(zoom);
  cam[3]+=dx*sensitivity;cam[4]=clamp(cam[4]-dy*sensitivity,-1.485,1.485);look.x=e.clientX;look.y=e.clientY;dirty=true;
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(e.pointerId===look?.id)look=null});
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.68,2.8);dirty=true},{passive:false});
}
bindCanvas();
const pad=$('pad');
function joystick(e){
 const r=pad.getBoundingClientRect(),x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2),m=Math.max(31,Math.hypot(x,y));
 stick=[x/m,-y/m];pad.firstChild.style.transform='translate('+x/m*31+'px,'+y/m*31+'px)';
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);joystick(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))joystick(e)};
pad.onlostpointercapture=()=>{stick=[0,0];pad.firstChild.style.transform=''};
for(const id of ['rise','drop']){
 $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);lift=id==='rise'?1:-1};
 $(id).onlostpointercapture=()=>lift=0;
}
addEventListener('blur',()=>{clearMotion();lastTime=performance.now()});
document.addEventListener('visibilitychange',()=>{clearMotion();lastTime=performance.now();sound.suspend(document.hidden)});
addEventListener('resize',()=>{dirty=true});
const bindings=new Set(['KeyW','KeyS','KeyD','KeyA','KeyQ','KeyE','ControlLeft','ControlRight','ShiftLeft','ShiftRight','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
addEventListener('keydown',e=>{
 const k=e.code;
 if(e.metaKey||e.altKey||busy)return;
 if(e.ctrlKey&&!bindings.has(k))return;
 if(catalog.open||keyboard.open){if(k==='KeyM'||k==='KeyC'||k==='Slash'){(catalog.open?catalog:keyboard).close()}return}
 if(k==='Slash'){if(!e.repeat)show(keyboard);return}
 if(k==='KeyM'||k==='KeyC'){if(!e.repeat)show(catalog);return}
 if(phase==='home'){
  if(k==='KeyW'||k==='KeyT'){launch(k==='KeyT',selected);e.preventDefault()}
  return;
 }
 if(k==='Escape'){if(clean)setClean(false);else home();return}
 if(k==='Space'&&phase==='tour'){e.preventDefault();if(!e.repeat)setPaused(!isPaused);return}
 if(bindings.has(k)){
  e.preventDefault();if(phase==='tour'&&!k.startsWith('Shift'))takeover();
  pressed.add(k);if(!manualAudio&&!sound.enabled)autoAudio();return;
 }
 if(e.repeat)return;
 switch(k){
  case 'KeyT':changeMode();break;
  case 'KeyG':if(phase==='tour')takeover();showGate=!showGate;hint(showGate?'Лети сквозь золотое кольцо':'Указатель скрыт',1800);break;
  case 'KeyH':setClean(!clean);break;
  case 'KeyF':$('full').click();break;
  case 'KeyR':jump(region);break;
  case 'KeyP':capture();break;
  case 'BracketLeft':jump(region-1);break;
  case 'BracketRight':jump(region+1);break;
  default:return;
 }
 e.preventDefault();
});
addEventListener('keyup',e=>pressed.delete(e.code));
requestAnimationFrame(frame);
const toNumber=(name,def=0)=>{const n=Number(q.get(name));return Number.isFinite(n)?n:def};
if(q.get('mode')==='tour'||q.get('route')==='13')launch(true,0,toNumber('t'),false);
else if(q.has('start'))launch(false,Math.floor(toNumber('start'))-1,toNumber('t'),false);
})();
