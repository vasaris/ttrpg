'use strict';
(()=>{
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search);
const loc=[
 ['Лес Ардип','Ardeep Forest',246],['Найтстоун','Nightstone',293],['Башня Зефироса','Tower of Zephyros',274],['Брин-Шандер','Bryn Shander',260],
 ['Золотые Поля','Goldenfields',272],['Трибор','Triboar',271],['Каменный мост','Stone Bridge',258],['Древо Праотца','The Grandfather Tree',284],
 ['Хребет Мира','Spine of the World',297],['Око Всеотца','Eye of the All-Father',301],['Воронья скала','Raven Rock',296],['Градд Хог','Grudd Haug',241],
 ['Ущелье Мёртвых Камней','Deadstone Cleft',243],['Свардборг','Svardborg',259],['Айронслаг','Ironslag',256],['Лин Армаал','Lyn Armaal',322],
 ['Мальстрём','Maelstrom',288],['Яртар · «Великая дама»','Yartar · The Grand Dame',262],['Пурпурные скалы','The Purple Rocks',179],['«Моркот»','The Morkoth',327],
 ['Аскор','Ascore',306],['Погибель пустыни','Doom of the Desert',437]
];
loc.push(...North.extra.map(row=>[row[0],row[1],900]));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const fmt=n=>String(n).padStart(2,'0');
const clock=s=>Math.floor(s/60)+':'+fmt(Math.floor(s%60));
const dur=i=>loc[i][2]/30;
const icon=k=>'<svg aria-hidden="true"><use href="#i-'+k+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)));
const setIcon=(id,k,title)=>{const el=$(id);el.innerHTML=icon(k);el.setAttribute('aria-label',title);el.title=title};
const sound=createSound(),music=createMusic(sound),coarse=matchMedia('(pointer:coarse)').matches;
$('lowPass').checked=q.get('low')==='1';
const safe=$('safe'),strip=$('strip'),catalog=$('catalog'),keyboard=$('keyboard');
let canvas=$('world'),selected=0,count=22,total,phase='home',region=-1,at=0,anim=0,elapsed=0;
let isPaused=false,clean=false,busy=false,manualAudio=false,pending=null,returnSpot=null,zoom=1;
let g,u,renderer,quality='auto',gpuBlocked=false,plain=false,dirty=false;
let cam=[0,0,0,0,0,0],vel=[0,0,0],pressed=new Set(),look=null,stick=[0,0],lift=0;
let hintUntil=0,notifyTimer,lastTime=performance.now(),lastMeter=0,scale=1,perf=0,samples=0;
let nav,atlas,tour,grid=null,anchor=null,lastMesh=null,focus=0,destination=null,auto=null,loose=false;
let nextEvent=6,drift=null,weatherTime=0,speed=10,localClock=0,biome=0,lastRadar=0,climate,env={wind:1,flash:0,expose:1};
const describe=m=>m>=1000?(m/1000).toLocaleString('ru',{maximumFractionDigits:m>100000?0:1})+' км':Math.round(m)+' м';
const devices=[0,100,200,300,400,500];
function adjust(n){
 const v=Math.round(clamp(n,0,500));$('speed').value=v;speed=10**(v/100);
 $('topSpeed').textContent=(speed>=1000?+(speed/1000).toFixed(2)+' км/с':+speed.toFixed(speed<10?2:1)+' м/с');
 $('speed').setAttribute('aria-valuetext',$('topSpeed').textContent);
 for(const el of $('presets').children)el.classList.toggle('lit',+el.dataset.sp===v);
 dirty=true;
}
$('speed').oninput=e=>adjust(+e.target.value);
$('speed').onchange=()=>canvas.focus({preventScroll:true});
$('faster').onclick=()=>adjust(+$('speed').value+25);
$('slower').onclick=()=>adjust(+$('speed').value-25);
for(const el of $('presets').children)el.onclick=()=>adjust(+el.dataset.sp);
adjust(q.has('speed')&&Number(q.get('speed'))>0?100*Math.log10(+q.get('speed')):100);
if(['low','high','cpu'].includes(q.get('quality'))){quality=q.get('quality');$('quality').value=quality}
const allowed=i=>i>=0&&i<loc.length&&North.enabled(i,safe.checked);
const current=()=>phase==='home'?nav.spot(selected):cam;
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
 const on=sound.toggle(v);music.mute(!on);setIcon('sound',on?'sound':'mute',on?'Выключить звук':'Включить звук');
 $('sound').setAttribute('aria-pressed',String(on));
}
function autoAudio(){if(!manualAudio&&!sound.enabled)silent(true)}
$('music').onclick=()=>{if($('jukebox').hidden)autoAudio();music.toggle()};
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
 for(const group of [strip]) [...group.children].forEach((b,j)=>{b.classList.toggle('chosen',j===i);b.setAttribute('aria-pressed',String(j===i))});
 if(center&&phase==='home'&&strip.children[i])strip.children[i].scrollIntoView({block:'nearest',inline:'nearest',behavior:reduced?'instant':'smooth'});
 $('fly').title='Начать полёт • '+loc[i][0];$('fly').setAttribute('aria-description',loc[i][0]);
}
function buildList(){
 count=safe.checked?8:22;
 if(nav){
  tour=nav.tour(count);total=tour.total;
  $('duration').textContent=$('end').textContent=clock(Math.round(total));$('seek').max=total;
 }
 $('atlasText').textContent='Карта · '+loc.filter((_,i)=>allowed(i)).length;
 strip.replaceChildren();
 for(let i=0;i<count;i++){
  const el=document.createElement('button');el.className='tile';
  el.innerHTML='<img draggable="false" alt="" src="'+viewSrc(i)+'"><strong>'+loc[i][0]+'</strong><small>'+loc[i][1]+'</small>';
  el.title=loc[i][1];el.onclick=()=>select(i);strip.append(el);
 }
 select(allowed(selected)?selected:0,false);
}
safe.checked=q.get('safe')==='1';buildList();
safe.onchange=()=>{
 destination=auto=anchor=lastMesh=grid=null;buildList();select(selected);
 notify(safe.checked?'Сюжетные места финала скрыты.':'Открыты все места, включая финал.');
};
async function show(d){
 if(d.open){d.close();return}
 if(keyboard.open||catalog.open||busy)return;
 clearMotion();
 if(d===catalog){
  await ready();if(d.open)return;
  d.showModal();atlas.open(current(),phase==='home'?selected:focus,destination,safe.checked);
 }else d.showModal();
}
for(const d of [catalog,keyboard]){
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
 d.addEventListener('close',()=>{lastTime=performance.now();if(phase!=='home')canvas.focus({preventScroll:true})});
}
$('help').onclick=()=>show(keyboard);$('open').onclick=$('atlas').onclick=$('explore').onclick=$('radar').onclick=()=>show(catalog);
function ready(){
 if(!pending)pending=(async()=>{
  const bytes=window.northBytes?Uint8Array.from(atob(window.northBytes),c=>c.charCodeAt(0)):await (await fetch('north.wasm')).arrayBuffer();
  const m=await WebAssembly.instantiate(bytes,{env:{sinf:Math.sin,cosf:Math.cos,atanf:Math.atan,powf:Math.pow,atan2f:Math.atan2}});
  g=m.instance.exports;g.__wasm_call_ctors();
  installSurvey(g);nav=createNavigation(g,loc);
  u=new Float32Array(g.memory.buffer,g.worldInfo(),80);climate=createClimate(g,q);
  atlas=createAtlas(g,loc,nav,chooseMap);
  buildList();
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
    // Try the chosen level first, then the plain one. A shader a driver refuses must not end the flight.
    let r;
    for(const tier of [...new Set([quality==='high'?'high':quality==='low'||plain?'low':'mid','low'])]){
     try{r=graphics(gl,g,tier);break}catch(err){console.warn('WebGL '+tier,err);plain=true}
    }
    if(!r)throw Error('WebGL');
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
 if(anchor){renderer.load(u,g.sky());dirty=true}
 scale=1;samples=perf=0;
}
$('quality').onchange=()=>{
 quality=$('quality').value;scale=1;samples=perf=0;dirty=true;lastMesh=null;plain=false;
 resetRenderer();
};
function size(){
 const aspect=innerWidth/innerHeight,gpu=renderer.gpu;
 let pixels=gpu?quality==='high'?3600000:quality==='low'?590000:1900000:quality==='high'?490000:quality==='low'?82000:171000;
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
function remember(){
 if(phase==='tour')returnSpot={time:at,paused:isPaused};
}
function freeButton(){
 $('switch').innerHTML=icon('play')+(returnSpot?'Вернуться в тур':'Большой тур');
}
function stopPilot(){
 if(!auto)return;
 auto=null;vel.fill(0);$('pilot').textContent='Лететь';
}
function resetTarget(){
 stopPilot();destination=null;
 $('course').hidden=$('gateway').hidden=$('compassGate').hidden=true;
}
function pilot(){
 if(!destination)return;
 if(auto){stopPilot();return}
 clearMotion();
 auto={leg:nav.waypoint(cam.slice(),destination.p,$('lowPass').checked),s:0};
 $('pilot').textContent='Стоп';
 hint($('lowPass').checked?'Автопилот · низкий полёт':'Автопилот · меняй скорость в полёте',2400);
}
$('pilot').onclick=pilot;$('clearRoute').onclick=resetTarget;
function guide(dt){
 const {leg,s}=auto,left=leg.length-s;
 // End the last few metres at walking speed even after a supersonic crossing.
 const rate=Math.min(speed*(pressed.has('ShiftLeft')||pressed.has('ShiftRight')?4:1),Math.max(7,left*2.15));
 const advance=Math.min(left,rate*dt);
 auto.s+=advance;
 const p=leg.along(auto.s);
 vel=p.slice(0,3).map((k,i)=>dt?(k-cam[i])/dt:0);cam=p;
 if(leg.length-auto.s<.24){
  cam=destination.p.slice();const n=destination.name;
  resetTarget();vel.fill(0);hint('Прибыли · '+n,2700);
 }
}
function moveTo(seconds){
 at=clamp(seconds,0,total-.0001);
 dirty=true;lastTime=performance.now();
 const frame=tour.at(at);cam=frame.cam;region=frame.i;
}
async function launch(asTour,idx=0,seconds=0,gesture=true){
 if(busy)return;busy=true;if(gesture)autoAudio();
 $('mask').hidden=false;$('loading').textContent='Прокладываем маршрут…';
 try{
  await ready();
  if(!renderer)renderer=createRenderer();
  resetTarget();returnSpot=null;mode(asTour?'tour':'free');weatherTime=0;nextEvent=5;drift=null;
  anchor=lastMesh=grid=null;
  if(asTour)moveTo(seconds);
  else{
   region=focus=allowed(idx)?idx:0;
   localClock=seconds%nav.sceneTime(region);
   cam=nav.shot(region,localClock);select(region,false);
  }
  draw(0);lastTime=performance.now();
  hint(asTour?(coarse?'Потяни за экран, чтобы взять управление':'WASD или перетаскивание мышью — взять управление'):
   (coarse?'Слева — движение · Справа — высота и скорость':'WASD — движение   ·   M — карта   ·   − / + — скорость'),4500);
 }catch(e){
  console.error(e);home();notify('Не удалось открыть 3D. Обнови страницу в браузере с WebAssembly.',7500);
 }finally{busy=false;$('mask').hidden=true}
}
function home(){
 setClean(false);mode('home');resetTarget();returnSpot=null;
 if(focus>=0&&focus<count)select(focus);else if(selected>=count)select(0);if(!manualAudio&&$('jukebox').hidden)silent(false);
}
function jump(i){
 if(phase==='home'||busy||!allowed(i))return;
 lastMesh=null;
 resetTarget();clearMotion();drift=null;nextEvent=weatherTime+4;
 if(phase==='tour'&&i<count)moveTo(tour.stops[i]);
 else{
  if(phase==='tour')takeover();
  region=focus=i;cam=nav.spot(i);
  localClock=0;select(i,false);dirty=true;
 }
 lastTime=performance.now();canvas.focus({preventScroll:true});
}
function hop(dir){
 const k=region<count?region:dir>0?-1:0;
 jump((k+dir+count)%count);
}
function takeover(){
 if(phase!=='tour')return;
 remember();localClock=anim;
 const z=zoom;mode('free');zoom=z;freeButton();
 hint(coarse?'Кнопка внизу вернёт на маршрут':'Теперь управляешь ты   ·   T — вернуться в тур',3200);
}
function changeMode(){
 if(phase==='home')return;
 if(phase==='tour')takeover();
 else{
  const spot=returnSpot;returnSpot=null;resetTarget();mode('tour');drift=null;
  moveTo(spot?spot.time:tour.stops[region<count?region:0]);setPaused(!!spot?.paused);
  hint('Большой тур   ·   '+(isPaused?'Пауза':'Маршрут продолжается'),2200);
 }
}
async function chooseMap(type,pin){
 if(phase==='home'){
  await launch(false,type==='jump'&&pin.i>=0?pin.i:selected);
  if(phase==='home')return;
 }
 if(phase==='tour')takeover();
 resetTarget();clearMotion();
 if(type==='jump'){
  if(pin.i>=0)jump(pin.i);else{cam=pin.p.slice();localClock=0;drift=null;dirty=true}
  hint('Прибыли · '+pin.name,1800);
 }else{
  destination=pin;
  if(type==='pilot')pilot();else hint('Метка · '+pin.name,2200);
 }
 canvas.focus({preventScroll:true});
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
$('next').onclick=()=>hop(1);$('prev').onclick=()=>hop(-1);
$('capture').onclick=capture;$('hide').onclick=()=>setClean(true);
$('seek').oninput=e=>{moveTo(+e.target.value)};$('seek').onchange=()=>canvas.focus();
function move(dt){
 const key=(...names)=>names.some(n=>pressed.has(n))?1:0;
 const yaw=key('ArrowRight')-key('ArrowLeft'),pitch=key('ArrowUp')-key('ArrowDown');
 cam[3]+=dt*1.33*yaw;cam[4]=clamp(cam[4]+dt*1.04*pitch,-1.485,1.485);
 const ahead=key('KeyW')-key('KeyS')+stick[1],side=key('KeyD')-key('KeyA')+stick[0];
 const rise=key('Space','KeyE')-key('ControlLeft','ControlRight','KeyQ')+lift;
 const max=speed*(key('ShiftLeft','ShiftRight')?4:1);
 const v=max/Math.max(1,Math.hypot(ahead,side,rise)),f=Math.cos(cam[4])*ahead,c=Math.cos(cam[3]),s=Math.sin(cam[3]);
 const desired=[(s*f+c*side)*v,(rise*.83+Math.sin(cam[4])*ahead)*v,(c*f-s*side)*v];
 const lerp=max>180?1:1-Math.exp(-dt*10.9);
 for(let i=0;i<3;i++){vel[i]=clamp(vel[i]+(desired[i]-vel[i])*lerp,-max,max);cam[i]+=vel[i]*dt}
 cam[5]+=((reduced?0:.048*side+.042*yaw)-cam[5])*(1-Math.exp(-dt*5.9));
}
const [west,north,east,south]=North.bounds;
const [xmin,zmax]=North.metres([west,north]),[xmax,zmin]=North.metres([east,south]);
function relative(p){
 return [p[0]-anchor.x,p[1]-anchor.y,p[2]-anchor.z,...p.slice(3)];
}
function setTerrain(){
 const x=clamp(cam[0],xmin,xmax),z=clamp(cam[2],zmin,zmax);
 if((x!==cam[0]||z!==cam[2])&&performance.now()>hintUntil)hint('Край карты Севера · M — открыть атлас');
 cam[0]=x;cam[2]=z;
 const {index,d}=nav.nearest(cam,safe.checked);
 focus=index;
 const local=d<4400?index:-1;
 const X=local<0?Math.round(x/4096)*4096:North.coords[local][0],Z=local<0?Math.round(z/4096)*4096:North.coords[local][1];
 if(!anchor||local!==anchor.i||anchor.x!==X||anchor.z!==Z){
  anchor={i:local,x:X,z:Z,y:local<0?0:nav.base[local]};
  lastMesh=null;g.anchor(X,Z,anchor.y,local);
 }
 if(phase==='free'&&region!==index){region=index;select(index,false);localClock=0}
 let view=relative(cam),height=g.surface(view[0],view[2]);
 if(local===16&&d>3490)height=Math.max(height,-anchor.y-914.4*clamp((3990-d)/500,0,1));
 cam[1]=clamp(cam[1],anchor.y+height+.89,300000);view[1]=cam[1]-anchor.y;
 const agl=view[1]-height;
 const margin=local>=0&&d<145?75:Math.max(24,Math.min(9400,agl*.31));
 const locationChange=local===16&&lastMesh&&((lastMesh[1]+anchor.y<0)!==(cam[1]<0));
 if(!lastMesh||locationChange||Math.hypot(lastMesh[0]-view[0],lastMesh[2]-view[2])>margin||
    Math.abs(lastMesh[1]-view[1])>Math.max(26,agl*.17)){
   g.anchor(X,Z,anchor.y,local);
   g.landscape(...view.slice(0,3),local<0?20:nav.sceneTime(local),weatherTime);
   climate.apply();renderer.load(u,g.sky());lastMesh=view.slice();
 }
 biome=g.theme();
 grid={d,local,agl,index};
 return view;
}
const encounters=[
 ['Паломники','Впереди путники в дорожных плащах.'],
 ['Стадо лосей','Вожак ведёт стадо поперёк ветра.'],
 ['Скальные кошки','Светлые спины мелькают среди камней.'],
 ['Ледяные великаны','Дозор возвращается с перевала.'],
 ['Холмовые великаны','Трое великанов идут по следу стада.'],
 ['Обоз из Трибора','Фургон с полотняным верхом сопровождают двое путников.'],
 ['Змей в небе','В небе расправляются огромные крылья.'],
 ['Воздушный корабль','На палубе дирижабля зажгли огни.'],
 ['Драккары','Два паруса северян держат общий курс.'],
 ['Киты','Над волнами поднимаются фонтаны брызг.'],
 ['Серебряный косяк','Рыбы плывут за течением.'],
 ['Облачная твердыня','На облаке дрейфует замок с пятью башнями.'],
 ['Раскопки','Огненный великан нашёл в земле обломок древней машины.'],
 ['Блуждающие огни','Огоньки вспыхивают один за другим.'],
 ['Перелётная стая','Птицы ловят восходящий поток.'],
 ['Всадники','Разведчики пересекают долину.'],
 ['Грозовой фронт','Впереди сверкают молнии.']
];
function roll(){
 const sea=biome===18||biome===19||biome===13;
 const high=grid.agl>80;
 let pool=biome===16&&cam[1]<0?[10,13]:[9,14].includes(biome)?[13,0]:
  high?[7,14,6,11,14]:sea?[8,8,9,16]:[2,15].includes(biome)?[7,14,6]:
  [3,8,10].includes(biome)?[2,3,1,0,6,14]:[20,21,12].includes(biome)?[0,4,6,12,15]:
  grid.d<119&&[1,5,17].includes(biome)?[0,14,5]:[0,1,4,5,6,12,13,14,15,1,15,7];
 if(phase==='tour')pool=pool.filter(i=>![12,4,3,5].includes(i));
 if(!pool.length)pool=[14];
 let variants=pool.filter(i=>i!==drift?.kind);
 if(!variants.length)variants=pool;
 const kind=variants[Math.floor(Math.random()*variants.length)],a=cam[3],fly=[6,7,11,14,16].includes(kind);
 const size=fly?clamp(1+grid.agl/1160,1,4):1;
 const d=fly?(kind===11?160:76)*size:kind===5?26:kind===8?76:40;
 const p=[cam[0]+Math.sin(a)*d,cam[1]+(fly?size*(kind===11?42:8):0),cam[2]+Math.cos(a)*d];
 const [x,y,z]=relative(p);if(fly)p[1]=Math.max(p[1],g.surface(x,z)+anchor.y+14);
 drift={kind,p,age:weatherTime,salt:Math.floor(Math.random()*1e8),yaw:a,size};
 nextEvent=weatherTime+16+(6+Math.random()*22)*(+$('chance').value);
}
function encounter(){
 const enabled=+$('chance').value>0,show=enabled&&grid.agl<3200&&Math.hypot(...vel)<260;
 if(show&&weatherTime>=nextEvent)roll();
 const age=drift?weatherTime-drift.age:100;
 const seen=drift&&enabled&&age<16&&nav.dist(drift.p,cam)<800*drift.size;
 const badge=$('sighting');
 badge.hidden=!seen||age>6.2||phase==='tour';
 if(!badge.hidden&&badge.dataset.event!==String(drift.salt)){
  badge.dataset.event=drift.salt;
  const [name,detail]=encounters[drift.kind];
  badge.querySelector('strong').textContent=name;badge.querySelector('small').textContent=detail;
 }
 return seen?g.life(age,drift.salt,drift.kind,...relative(drift.p),drift.yaw,drift.size):0;
}
function routeHUD(){
 const tag=$('gateway'),mark=$('compassGate');
 $('course').hidden=!destination;
 if(!destination){tag.hidden=mark.hidden=true;return}
 const p=destination.p,x=p[0]-cam[0],z=p[2]-cam[2],angle=Math.atan2(x,z)-cam[3],delta=Math.atan2(Math.sin(angle),Math.cos(angle));
 const m=nav.dist(p,cam);
 $('courseName').textContent=destination.name+' · '+describe(m);
 $('courseName').title=destination.name+' · '+(m/North.mile).toFixed(2)+' mi';
 mark.hidden=false;mark.style.transform='translateX('+clamp(delta*58/(Math.PI/4)-6,-90,81)+'px)';
 tag.hidden=!!auto||m<7||Math.abs(delta)>1.42;
 if(!tag.hidden){
  const elevation=Math.atan2(p[1]-cam[1],Math.hypot(x,z));
  tag.firstChild.textContent=destination.name+' · '+describe(m);
  tag.style.left=clamp(innerWidth*.5+Math.tan(delta)*innerWidth*.59*zoom,106,innerWidth-106)+'px';
  tag.style.top=clamp(innerHeight*.5-(elevation-cam[4])*innerWidth*.54*zoom,140,innerHeight-123)+'px';
 }
}
const area=['Лесные тропы','Северные земли','За облаками','Тундра','Дикие земли','Долина Дессарин','Над рекой','Высокий лес','Горный север','Северные горы','Тундра','Долина Дессарин','Скалы','Море Движущихся Льдов','Северные горы','За облаками','Подводное царство','Дессарин','Бескрайнее море','Бескрайнее море','Анауроч','Анауроч'];
function hud(now){
 if(now>hintUntil)$('hint').style.opacity=0;
 if(clean||now-lastMeter<90&&!dirty)return;lastMeter=now;
 const heading=(cam[3]/Math.PI*180%360+360)%360,step=Math.floor(heading/45);
 const card=['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'];
 const h=$('heading');if(h.dataset.step!==String(step)){
  h.innerHTML=Array.from({length:9},(_,i)=>'<div>'+card[(step+i+4)%8]+'</div>').join('');h.dataset.step=step;
 }
 h.style.transform='translateX('+(-58*(heading%45)/45)+'px)';
 const direct=phase==='tour',k=direct?region:focus;
 if(direct){
  $('passed').textContent=clock(at);$('seek').value=at;
  $('measure').textContent=loose?'До цели · '+describe(nav.dist(cam,nav.spot(k+1))):loc[k][1];
  $('place').textContent=loose?'Курс на '+loc[k+1][0]:loc[k][0];
  $('placeMode').textContent=(isPaused?'Пауза':'Большой тур')+'  ·  '+fmt(k+1)+' / '+count;
 }else{
  const m=grid.agl;
  $('placeMode').textContent=auto?'Автопилот':grid.d<2000?'Свободный полёт':loc[k][0]+' · '+describe(grid.d);
  $('place').textContent=grid.d<2000?loc[k][0]:area[biome]||'Дикие земли';
  $('measure').textContent=(cam[1]<0?'Глубина '+describe(-cam[1]):describe(m)+' над землёй')+'  ·  '+describe(Math.hypot(...vel))+'/с';
  routeHUD();
 }
 if(now-lastRadar>190||dirty){atlas.radar(cam,safe.checked,destination,Math.hypot(...vel));lastRadar=now}
 for(const [k,next] of [['prev',region<count?(region-1+count)%count:count-1],['next',region<count?(region+1)%count:0]])$(k).title=loc[next][0]+' • '+(k==='prev'?'[':']');
}
function draw(dt){
 if(!isPaused)weatherTime+=dt;
 if(phase==='tour'){
  if(!isPaused)at=Math.min(total,at+dt);
  const f=tour.at(at);
  if(dt>0)vel=f.cam.slice(0,3).map((v,j)=>(v-cam[j])/dt);
  cam=f.cam;region=f.i;loose=!!f.path;anim=loose?weatherTime%nav.sceneTime(region):f.dt;
  if(reduced)cam[5]=0;
  if(at>=total){
   returnSpot=null;mode('free');localClock=0;
   hint('Тур завершён. Можно продолжить свободный полёт.',5300);
  }
 }else{
  localClock+=dt;
  if(auto)guide(dt);else move(dt);
  anim=localClock%nav.sceneTime(region);
 }
 const view=setTerrain();
 if(phase==='tour'&&loose)anim=weatherTime%nav.sceneTime(grid.local>=0?grid.local:0);
 if(phase==='tour'&&!isPaused)climate.hour=6.4+13.2*at/total;
 env=climate.tick(isPaused?0:dt,cam,grid,[3,8,13].includes(biome)||u[44]+anchor.y>1500,weatherTime);
 let n=g.motionAt(anim,weatherTime)+encounter();
 if(env.bolt){const [x,,z]=relative(env.bolt.p);n+=g.strike(weatherTime-env.bolt.at,env.bolt.salt,x,z,env.bolt.size)}
 env.expose=1+.5*u[59];
 const f=size();renderer.frame(view,weatherTime,f,n,env);
 const v=Math.min(100,Math.hypot(...vel));
 sound.tick(biome,v,Math.min(300,grid.agl),u[34],!isPaused);
 music.place(biome,grid.d<1100?focus:-1,phase==='tour'&&loose);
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
  const p=look;if(phase==='tour'){takeover();look=p}if(auto)stopPilot()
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
pad.onpointerdown=e=>{stopPilot();pad.setPointerCapture(e.pointerId);joystick(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))joystick(e)};
pad.onlostpointercapture=()=>{stick=[0,0];pad.firstChild.style.transform=''};
for(const id of ['rise','drop']){
 $(id).onpointerdown=e=>{stopPilot();$(id).setPointerCapture(e.pointerId);lift=id==='rise'?1:-1};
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
 if(e.target.tagName==='SELECT'||e.target.type==='search')return;
 if(catalog.open||keyboard.open){if(k==='KeyM'||k==='KeyC'||k==='Slash'){(catalog.open?catalog:keyboard).close()}return}
 if(k==='KeyJ'){if(!e.repeat)$('music').click();return}
 if(k==='Escape'&&!$('jukebox').hidden){music.close();return}
 if(k==='Slash'){if(!e.repeat)show(keyboard);return}
 if(k==='KeyM'||k==='KeyC'){if(!e.repeat)show(catalog);return}
 if(phase==='home'){
  if(k==='KeyW'||k==='KeyT'){launch(k==='KeyT',selected);e.preventDefault()}
  return;
 }
 if(k==='Escape'){if(clean)setClean(false);else home();return}
 if(k==='Space'&&phase==='tour'){e.preventDefault();if(!e.repeat)setPaused(!isPaused);return}
 if(bindings.has(k)){
  e.preventDefault();if(!k.startsWith('Shift')){if(phase==='tour')takeover();stopPilot()}
  pressed.add(k);if(!manualAudio&&!sound.enabled)autoAudio();return;
 }
 if(k==='Equal'||k==='NumpadAdd'||k==='Minus'||k==='NumpadSubtract'){
  e.preventDefault();adjust(+$('speed').value+(k==='Equal'||k==='NumpadAdd'?20:-20));return;
 }
 if(e.repeat)return;
 if(/^Digit[1-6]$/.test(k)){adjust(devices[+k.slice(-1)-1]);return}
 switch(k){
  case 'KeyT':changeMode();break;
  case 'KeyG':if(phase==='tour')takeover();if(destination)pilot();else show(catalog);break;
  case 'KeyH':setClean(!clean);break;
  case 'KeyF':$('full').click();break;
  case 'KeyR':jump(region);break;
  case 'KeyP':capture();break;
  case 'BracketLeft':hop(-1);break;
  case 'BracketRight':hop(1);break;
  default:return;
 }
 e.preventDefault();
});
addEventListener('keyup',e=>pressed.delete(e.code));
ready().then(()=>{if(q.get('mode')==='map'&&!q.has('start'))show(catalog)}).catch(e=>console.error(e));
// Hooks for the headless checks: ?dev exposes the state a test needs and nothing else.
if(q.has('dev'))window.SKF={info:()=>({gpu:!!renderer?.gpu,tier:renderer?.tier,hdr:!!renderer?.hdr,phase,biome,mesh:g?g.count():0,hour:climate?+climate.hour.toFixed(2):0}),
 get climate(){return climate},get cam(){return cam},set cam(v){cam=v;stopPilot();dirty=true},jump:i=>jump(i),get g(){return g},get u(){return u}};
requestAnimationFrame(frame);
const toNumber=(name,def=0)=>{const n=Number(q.get(name));return Number.isFinite(n)?n:def};
if(q.get('mode')==='tour'||q.get('route')==='13')launch(true,0,toNumber('t'),false);
else if(q.has('start')){
 const i=Math.floor(toNumber('start'))-1;
 launch(false,allowed(i)?i:0,toNumber('t'),false).then(()=>{
  const j=Math.floor(toNumber('to'))-1;
  if(phase!=='free'||!allowed(j))return;
  destination={i:j,p:nav.spot(j),name:loc[j][0]};pilot();
 });
}
})();
