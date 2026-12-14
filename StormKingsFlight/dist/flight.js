'use strict';
(()=>{
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search);
const loc=[
 ['Лес Ардип','Ardeep Forest',246],['Найтстоун','Nightstone',293],['Башня Зефироса','Tower of Zephyros',274],['Брин-Шандер','Bryn Shander',260],
 ['Золотые Поля','Goldenfields',272],['Трибор','Triboar',271],['Каменный мост','Stone Bridge',258],['Древо Праотца','The Grandfather Tree',284],
 ['Хребет Мира','Spine of the World',297],['Око Всеотца','Eye of the All-Father',301],['Воронья скала','Raven Rock',296],['Грудд Хауг','Grudd Haug',241],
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
const strip=$('strip'),catalog=$('catalog'),keyboard=$('keyboard'),saga=$('saga'),verdict=$('benchResult'),dialogs=[catalog,keyboard,saga,verdict],tagBox=$('labels');
let canvas=$('world'),selected=0,count=22,total,phase='home',region=-1,at=0,anim=0,elapsed=0;
let isPaused=false,clean=false,busy=false,manualAudio=false,pending=null,returnSpot=null,zoom=1;
let g,u,renderer,quality='auto',gpuBlocked=false,plain=false,dirty=false;
let cam=[0,0,0,0,0,0],vel=[0,0,0],pressed=new Set(),look=null,stick=[0,0],lift=0;
let hintUntil=0,notifyTimer,lastTime=performance.now(),lastMeter=0,scale=1,perf=0,samples=0;
let nav,atlas,tour,grid=null,anchor=null,lastMesh=null,focus=0,destination=null,auto=null,loose=false;
let nextEvent=6,drift=null,weatherTime=0,speed=10,localClock=0,biome=0,lastRadar=0,climate,env={wind:1,flash:0,expose:1};
let world,progress=12,stageBits=0xffffffff,ownClock=false,seenBeing=null,seenAt=-99,skyStamp='',nightIcon=null,bench=null,moving=0;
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
if(['low','high','ultra','cpu'].includes(q.get('quality'))){quality=q.get('quality');$('quality').value=quality}
const allowed=i=>i>=0&&i<loc.length&&North.enabled(i,progress);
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
$('music').onclick=()=>{if($('jukebox').hidden)autoAudio();$('almanac').hidden=true;music.toggle()};
$('sound').onclick=()=>{manualAudio=true;silent(!sound.enabled)};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Полноэкранный режим недоступен в этом браузере.')}};
if(!document.fullscreenEnabled)$('full').hidden=true;
// Set window.northSandbox before the scripts when the page is embedded where downloads and foreign frames are refused.
if(window.northSandbox){$('capture').hidden=true;document.body.classList.add('hosted')}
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
 count=Math.max(1,Saga.tourCount(progress));
 $('chronicleText').textContent='Хроника · '+(progress>=12?'вся книга':'глава '+progress);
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
// How far the group has played. Kept between visits. A link can set it with ?chapter=4, and the old ?safe=1 still works.
try{const kept=+localStorage.getItem('north.chapter');if(kept>=1&&kept<=12)progress=kept}catch{}
if(q.get('safe')==='1')progress=3;
if(+q.get('chapter')>=1&&+q.get('chapter')<=12)progress=Math.floor(+q.get('chapter'));
buildList();
function setProgress(n){
 progress=n;try{localStorage.setItem('north.chapter',n)}catch{}
 destination=auto=anchor=lastMesh=grid=null;buildList();select(allowed(selected)?selected:0);renderSaga();
 notify(n>=12?'Открыта вся книга, включая финал.':'Открыто до главы '+n+'. Остальное скрыто.');
}
const plural=n=>n%10===1&&n%100!==11?'событие':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'события':'событий';
function visit(i){if(phase==='home')launch(false,i);else jump(i)}
function renderSaga(){
 const pick=$('progress'),box=$('sagaList');
 if(!pick.options.length){
  Saga.chapters.forEach(([ru],i)=>pick.add(new Option(i===11?'главы 12 · вся книга':'главы '+(i+1)+' · '+ru,i+1)));
  pick.onchange=()=>setProgress(+pick.value);
 }
 pick.value=progress;box.replaceChildren();
 Saga.chapters.forEach(([ru,en],i)=>{
  if(!Saga.open(i+1,progress))return;
  const head=document.createElement('h3');head.innerHTML='Глава '+(i+1)+' · '+ru+'<small>'+en+'</small>';box.append(head);
  for(const e of Saga.events.filter(e=>e.ch===i+1&&Saga.seen(e,progress))){
   const card=document.createElement('article');if(!e.after)card.id='tale'+e.at;
   card.innerHTML='<h4>'+e.name+(e.after?'<small>чем кончилось</small>':'')+'</h4><p>'+e.text+'</p>'+
    (e.cast?'<ul>'+e.cast.map(([ru,en,role])=>'<li><b>'+ru+'</b> <i lang="en">'+en+'</i>'+(role?' · '+role:'')+'</li>').join('')+'</ul>':'')+
    '<div class="go"><button data-go="map">На карте</button><button data-go="fly">Перенестись</button><span class="ref">Книга: '+e.ref+'</span></div>';
   card.querySelector('[data-go=map]').onclick=()=>{saga.close();show(catalog).then(()=>atlas.pick(e.at))};
   card.querySelector('[data-go=fly]').onclick=()=>{saga.close();visit(e.at)};
   box.append(card);
  }
 });
 const ahead=Saga.events.filter(e=>!Saga.seen(e,progress)).length;
 if(ahead){const p=document.createElement('p');p.className='hush';p.textContent='Впереди ещё '+ahead+' '+plural(ahead)+'. Они откроются, когда вы до них дойдёте.';box.append(p)}
}
// Sky panel: the hour, how fast time runs and the weather.
function skyText(force){
 const s=climate.label(),stamp=s.time+s.sky+s.date;
 if(s.night!==nightIcon){nightIcon=s.night;setIcon('sky',s.night?'moon':'sun','Небо и время • N')}
 if(!$('almanac').hidden&&(force||stamp!==skyStamp)){
  skyStamp=stamp;$('skyNow').innerHTML=s.time+'<small>'+s.date+' · '+s.sky+'</small>';
  if(document.activeElement!==$('hourSlider'))$('hourSlider').value=climate.hour;
 }
 return s;
}
function setHour(h,by){
 if(by)climate.skip(by);else climate.hour=h;
 ownClock=true;dirty=true;const s=skyText(true);if(by)hint(s.time+' · '+s.sky,1300);
}
function toggleSky(){
 if(!climate)return;
 const box=$('almanac');box.hidden=!box.hidden;
 if(!box.hidden){if(!$('jukebox').hidden)music.close();skyText(true)}else if(phase!=='home')canvas.focus({preventScroll:true});
}
function initSky(){
 for(const [v,t] of climate.rates)$('pace').add(new Option(t,v));
 for(const k in climate.modes)$('weather').add(new Option(climate.modes[k],k));
 if(![...$('pace').options].some(o=>+o.value===climate.rate))$('pace').add(new Option('×'+climate.rate,climate.rate));
 $('pace').value=climate.rate;$('weather').value=climate.mode;
 $('pace').onchange=()=>{climate.rate=+$('pace').value;canvas.focus({preventScroll:true})};
 $('weather').onchange=()=>{climate.mode=$('weather').value;dirty=true;canvas.focus({preventScroll:true})};
 $('hourSlider').oninput=e=>setHour(+e.target.value);
 for(const b of document.querySelectorAll('.dayparts button'))b.onclick=()=>setHour(+b.dataset.h);
}
$('sky').onclick=$('closeSky').onclick=toggleSky;
$('stage').onclick=()=>{stageBits=(stageBits^(1<<focus))>>>0;g.stage(stageBits);lastMesh=null;dirty=true;canvas.focus({preventScroll:true})};
$('loreName').onclick=()=>show(saga).then(()=>document.getElementById('tale'+focus)?.scrollIntoView({block:'center'}));
async function show(d){
 if(d.open){d.close();return}
 if(dialogs.some(x=>x.open)||busy)return;
 clearMotion();
 if(d===catalog){
  await ready();if(d.open)return;
  // Put the living world where the clock says it is, even if nothing has been flown yet.
  world.tick(0,current(),climate.hours,weatherTime);
  d.showModal();atlas.open(current(),phase==='home'?selected:focus,destination,progress);
 }else d.showModal();
}
for(const d of dialogs){
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
 d.addEventListener('close',()=>{lastTime=performance.now();if(phase!=='home')canvas.focus({preventScroll:true})});
}
$('help').onclick=()=>show(keyboard);$('chronicle').onclick=()=>show(saga);$('open').onclick=$('atlas').onclick=$('explore').onclick=$('radar').onclick=()=>show(catalog);
function ready(){
 if(!pending)pending=(async()=>{
  const bytes=window.northBytes?Uint8Array.from(atob(window.northBytes),c=>c.charCodeAt(0)):await (await fetch('north.wasm')).arrayBuffer();
  const m=await WebAssembly.instantiate(bytes,{env:{sinf:Math.sin,cosf:Math.cos,atanf:Math.atan,powf:Math.pow,atan2f:Math.atan2}});
  g=m.instance.exports;g.__wasm_call_ctors();
  installSurvey(g);nav=createNavigation(g,loc);
  u=new Float32Array(g.memory.buffer,g.worldInfo(),80);climate=createClimate(g,q);
  world=createWorld(g);atlas=createAtlas(g,loc,nav,chooseMap,world);
  buildList();renderSaga();initSky();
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
    // The top level steps down to the detailed one first: it differs only in shaders a driver may refuse.
    let r;const want=plain||quality==='low'?'low':quality==='ultra'?'ultra':quality==='high'?'high':'mid';
    for(const tier of [...new Set([want,...(want==='ultra'?['high']:[]),'low'])]){
     try{r=graphics(gl,g,tier);break}catch(err){console.warn('WebGL '+tier,err);if(tier!=='ultra')plain=true}
    }
    if(!r)throw Error('WebGL');
    if(want==='ultra'&&r.tier!=='ultra')notify('«Ультра» на этом устройстве не запустилась. Включён уровень попроще.',5200);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(e.target===canvas){if(bench)endBench(false);gpuBlocked=true;resetRenderer();notify('Продолжаем без аппаратного ускорения.')}});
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
 let pixels=gpu?quality==='high'||quality==='ultra'?3600000:quality==='low'?590000:1900000:quality==='high'?490000:quality==='low'?82000:171000;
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
 // The tour always plays its scenes. In free flight each place keeps the choice made for it.
 if(g){g.stage(auto?0xffffffff:stageBits);lastMesh=null}
 if(auto)ownClock=false;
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
   (coarse?'Слева — движение · Справа — высота и скорость':'WASD — движение   ·   M — карта   ·   N — небо   ·   K — хроника'),4500);
 }catch(e){
  console.error(e);home();notify('Не удалось открыть 3D. Обнови страницу в браузере с WebAssembly.',7500);
 }finally{busy=false;$('mask').hidden=true}
}
function home(){
 setClean(false);mode('home');resetTarget();returnSpot=null;
 if(focus>=0&&focus<count)select(focus);else if(selected>=count)select(0);if(!manualAudio&&$('jukebox').hidden)silent(false);
 $('almanac').hidden=true;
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
 if(phase==='home'||window.northSandbox)return;
 canvas.toBlob(blob=>{
  if(!blob)return;const a=document.createElement('a');a.download=photoName(region);a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),6000);notify('Кадр сохранён без интерфейса');
 },'image/png');
}
// Speed check: a fixed flight, timed. The plan and the arithmetic live in bench.js.
function benchDevice(b){
 let gpu='нет WebGL';
 try{
  const gl=renderer.gpu&&canvas.getContext('webgl2');
  if(gl){const e=gl.getExtension('WEBGL_debug_renderer_info');gpu=String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}
 }catch{}
 return {gpu,ua:navigator.userAgent,cores:navigator.hardwareConcurrency||0,mem:navigator.deviceMemory||0,
  webgpu:b.webgpu??(navigator.gpu?'есть':''),power:b.power,
  screen:[screen.width,screen.height],dpr:devicePixelRatio,canvas:[canvas.width,canvas.height],quality,tier:renderer.tier,hdr:renderer.hdr};
}
async function startBench(){
 if(busy||bench)return;
 for(const d of dialogs)if(d.open)d.close();
 $('almanac').hidden=true;if(!$('jukebox').hidden)music.close();
 if(phase==='home'){await launch(false,Bench.plan[0].stop,0,false);if(phase==='home')return}
 else if(phase==='tour')takeover();
 resetTarget();clearMotion();setClean(false);
 // Where the browser allows it, the video chip reports its own time per frame.
 let gl=null,ext=null;
 try{gl=renderer.gpu?canvas.getContext('webgl2'):null;ext=gl&&gl.getExtension('EXT_disjoint_timer_query_webgl2')}catch{}
 const b=bench={i:-1,t:0,first:false,held:false,rest:45,idle:[],scenes:Bench.plan.map(()=>({frames:[],cpu:[],gpu:[],full:[],load:0,verts:0,seen:0})),
  gl,ext,open:null,pending:[],pixel:new Uint8Array(4),origin:null,power:'',
  kept:{mode:climate.mode,rate:climate.rate,hours:climate.hours,ownClock,zoom,cam:cam.slice()}};
 // What the browser tells about WebGPU and about power. Both answers come later, and neither is required.
 try{navigator.gpu?.requestAdapter({powerPreference:'high-performance'}).then(a=>{
  b.webgpu=a?[a.info?.vendor,a.info?.architecture].filter(Boolean).join(' ')||'есть':'';
 },()=>{b.webgpu=''})}catch{}
 try{navigator.getBattery?.().then(p=>{b.power=p.charging?'от сети':'от батареи'},()=>{})}catch{}
 // The same picture for everyone: full resolution for the level, every scene staged, no chance meetings.
 scale=zoom=1;samples=perf=0;drift=null;nextEvent=Infinity;
 document.body.classList.add('benching');$('benchBar').hidden=false;
 g.stage(0xffffffff);benchNext();
}
function benchNext(){
 const b=bench;b.i++;
 if(b.i>=Bench.plan.length){endBench(true);return false}
 const s=Bench.plan[b.i];
 b.t=0;b.first=true;b.origin=nav.spot(s.stop);
 climate.rate=60;climate.mode=s.weather;climate.skip(s.hour-climate.hours);ownClock=true;
 lastMesh=null;dirty=true;
 $('benchStep').textContent=(b.i+1)+' из '+Bench.plan.length+' · '+s.name;
 return true;
}
// Where the camera is at this moment of the check. False once the last scene is done.
function benchPose(dt){
 const b=bench;
 if(!b.first){b.t+=dt;if(b.t>=Bench.seconds&&!benchNext())return false}
 const s=Bench.plan[b.i],t=b.t,p=b.origin,was=cam;
 if(s.kind==='path'){cam=nav.shot(s.stop,Math.min(t,nav.sceneTime(s.stop)-.02));region=s.stop}
 else if(s.kind==='orbit')cam=[p[0],p[1]+8,p[2],p[3]+.5*Math.sin(t*.42),p[4]-.03,0];
 else{const a=.9,d=Bench.lead+130*t;cam=[p[0]+Math.sin(a)*d,p[1]+230,p[2]+Math.cos(a)*d,a,-.2,0]}
 if(reduced)cam[5]=0;
 vel=dt>0&&t>0?cam.slice(0,3).map((v,j)=>clamp((v-was[j])/dt,-400,400)):[0,0,0];
 localClock=t;anim=t%nav.sceneTime(s.stop);
 $('benchFill').style.width=((b.i+t/Bench.seconds)/Bench.plan.length*100).toFixed(1)+'%';
 return true;
}
function benchSample(b,ms,began){
 const s=b.scenes[b.i],cpu=performance.now()-began;
 // The first frame of a scene builds its land and uploads it. That is loading, not flying.
 if(b.first){s.load=cpu;b.first=false;b.held=true;return}
 if(b.t<Bench.warm){b.held=false;return}
 // ms is the time since the frame before, so it is the price of that frame. One that was made to wait does not count.
 if(!b.held)s.frames.push(ms);
 s.cpu.push(cpu);s.verts+=g.count()+moving;s.seen++;
 // In a few short stretches each frame waits until the video chip has finished it: the whole price of a frame.
 b.held=Bench.waits(b.t);
 if(b.held){
  try{if(b.gl)b.gl.readPixels(0,0,1,1,b.gl.RGBA,b.gl.UNSIGNED_BYTE,b.pixel)}catch{}
  s.full.push(performance.now()-began);
 }
}
function gpuBegin(b){
 if(!b.ext)return;
 try{b.open=b.gl.createQuery();b.gl.beginQuery(b.ext.TIME_ELAPSED_EXT,b.open)}catch{b.ext=b.open=null}
}
function gpuEnd(b){
 if(!b.ext||!b.open)return;
 try{
  const gl=b.gl;gl.endQuery(b.ext.TIME_ELAPSED_EXT);
  b.pending.push([b.open,b.i,!b.first&&b.t>=Bench.warm&&b.i<b.scenes.length]);b.open=null;
  // Answers come a few frames late. One that never comes is dropped.
  while(b.pending.length){
   const [query,i,keep]=b.pending[0];
   if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){if(b.pending.length<30)break}
   else if(keep&&!gl.getParameter(b.ext.GPU_DISJOINT_EXT))b.scenes[i].gpu.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6);
   gl.deleteQuery(query);b.pending.shift();
  }
 }catch{b.ext=null}
}
function endBench(done,why='Замер прерван.'){
 const b=bench;if(!b)return;
 bench=null;
 try{
  if(b.gl&&b.ext){
   if(b.open){b.gl.endQuery(b.ext.TIME_ELAPSED_EXT);b.gl.deleteQuery(b.open)}
   for(const [query] of b.pending)b.gl.deleteQuery(query);
  }
 }catch{}
 b.open=b.ext=null;b.pending=[];
 const k=b.kept;
 climate.mode=k.mode;climate.rate=k.rate;climate.skip(k.hours-climate.hours);ownClock=k.ownClock;
 g.stage(stageBits);lastMesh=null;cam=k.cam;zoom=k.zoom;
 document.body.classList.remove('benching');$('benchBar').hidden=true;
 scale=1;samples=perf=0;nextEvent=weatherTime+8;clearMotion();dirty=true;lastTime=performance.now();
 if(done)showVerdict(b);else notify(why,3600);
}
function showVerdict(b){
 const r=Bench.report({device:benchDevice(b),idle:b.idle,when:new Date().toLocaleString('ru',{dateStyle:'short',timeStyle:'short'}),
  scenes:b.scenes.map(s=>({...s,verts:s.seen?s.verts/s.seen:0}))});
 const n=(x,d=1)=>x===null?'—':x.toLocaleString('ru',{maximumFractionDigits:d});
 $('benchGrade').textContent=r.grade+' · '+n(r.all.fps)+' кадров в секунду';
 $('benchGrade').dataset.grade=r.grade;
 $('benchNote').textContent='Худший 1% кадров: '+n(r.all.low)+' к/с. '+
  (r.full!==null?'Кадр целиком рисуется за '+n(r.full)+' мс':'Процессор тратит на кадр '+n(r.cpu)+' мс')+
  (r.hz?'. Экран обновляется '+r.hz+' раз в секунду, выше этого счёт не поднимается':'')+'.'+
  (r.all.fps<40&&quality!=='low'?' Попробуйте уровень «Экономная».':r.room!==null&&r.room>=40&&quality!=='high'?' Запас большой: попробуйте уровень «Детальная».':'');
 $('benchRows').replaceChildren(...r.scenes.map(s=>{
  const row=document.createElement('tr');
  for(const v of [s.name,n(s.fps),n(s.low),n(s.full),n(s.cpu),n(s.gpu),n(s.load,0)]){const c=document.createElement('td');c.textContent=v;row.append(c)}
  return row;
 }));
 $('benchText').value=r.text;$('benchLevel').value=quality;
 $('benchCopy').textContent='Скопировать результат';$('benchMore').open=false;
 verdict.showModal();
}
$('benchStart').onclick=()=>startBench();
$('benchAgain').onclick=()=>{
 const level=$('benchLevel').value;verdict.close();
 if(level!==quality){$('quality').value=level;$('quality').onchange()}
 startBench();
};
$('benchCopy').onclick=async()=>{
 const box=$('benchText');let ok=false;
 // Inside a frame the clipboard may be closed to the page. Then the text is selected and copied the old way.
 try{
  if(document.featurePolicy&&!document.featurePolicy.allowsFeature('clipboard-write'))throw Error('clipboard');
  await navigator.clipboard.writeText(box.value);ok=true;
 }catch{$('benchMore').open=true;box.focus();box.select();try{ok=document.execCommand('copy')}catch{}}
 $('benchCopy').textContent=ok?'Скопировано':'Текст выделен: скопируйте его вручную';
};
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
 const {index,d}=nav.nearest(cam,progress);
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
 ['Ледяные великаны','Налётчики высматривают хутор или караван.'],
 ['Холмовые великаны','Великаны ищут хутор, который можно обобрать.'],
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
 if(phase!=='tour'&&!(biome===16&&cam[1]<0)&&![9,14,2,15].includes(biome)&&Math.random()<.5){
  // Half the meetings are creatures of the living world, chosen by the country below.
  const [mx,my]=North.sheet([cam[0],cam[2]]),cold=[3,8,10,13].includes(biome);
  const moor=Math.hypot(mx-965,my-400)<70,wood=biome===0||biome===7,sand=[12,20,21].includes(biome);
  const pool=sea?[9,25,33,10]:high?[11,34,28,29,30]:cold?[15,16,17,18,26,35,13]:sand?[27,31,29,2]:moor?[20,20,16]:wood?[16,19,23,35,32,13]:[16,21,12,32,13,2,1,26,22,35,14];
  const kind=pool[Math.floor(Math.random()*pool.length)],fly=world.kinds[kind][6]>0,a=cam[3],turn=Math.random()<.5?1:-1;
  const d=fly?260:kind===18||kind===31?70:48,side=-turn*(fly?90:24);
  world.spawn(kind,cam[0]+Math.sin(a)*d+Math.cos(a)*side,cam[2]+Math.cos(a)*d-Math.sin(a)*side,a+turn*1.25,weatherTime,cold,fly?cam[1]+12:undefined);
  nextEvent=weatherTime+18+(6+Math.random()*22)*(+$('chance').value);
  return;
 }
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
  badge.querySelector('span').textContent='Встреча в пути';
  badge.querySelector('strong').textContent=name;badge.querySelector('small').textContent=detail;
 }
 if(badge.hidden&&phase!=='tour'&&enabled){
  // Nothing staged ahead: say what of the living world has come into view.
  const e=world.near.find(e=>e.dist<world.kinds[e.kind][5]*.55);
  if(e&&e!==seenBeing&&weatherTime-seenAt>9){seenBeing=e;seenAt=weatherTime}
  if(seenBeing&&weatherTime-seenAt<6.5&&world.near.includes(seenBeing)){
   badge.hidden=false;
   if(badge.dataset.event!=='w'+seenBeing.id+seenAt){
    badge.dataset.event='w'+seenBeing.id+seenAt;const d=world.describe(seenBeing);
    badge.querySelector('span').textContent=d.family==='road'||d.family==='ship'?'В пути':'Живой мир';
    badge.querySelector('strong').textContent=d.name;badge.querySelector('small').textContent=d.detail;
   }
  }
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
 const direct=phase==='tour',k=direct?region:focus,sky=skyText();
 const tale=grid.d<900&&focus<22?Saga.at(focus,progress)[0]:null;
 $('lore').hidden=!tale;
 if(tale){
  const on=stageBits>>>focus&1,key=focus+':'+on+phase;
  if($('lore').dataset.key!==key){
   $('lore').dataset.key=key;$('loreName').querySelector('span').textContent='Глава '+tale.ch+' · '+tale.name;
   $('stage').hidden=!tale.scene||direct;$('stage').textContent=on?'Убрать сцену':'Показать сцену';
  }
 }
 if(direct){
  $('passed').textContent=clock(at);$('seek').value=at;
  $('measure').textContent=loose?'До цели · '+describe(nav.dist(cam,nav.spot(k+1))):loc[k][1];
  $('place').textContent=loose?'Курс на '+loc[k+1][0]:loc[k][0];
  $('placeMode').textContent=(isPaused?'Пауза':'Большой тур')+'  ·  '+fmt(k+1)+' / '+count;
 }else{
  const m=grid.agl;
  $('placeMode').textContent=auto?'Автопилот':grid.d<2000?'Свободный полёт':loc[k][0]+' · '+describe(grid.d);
  $('place').textContent=grid.d<2000?loc[k][0]:area[biome]||'Дикие земли';
  $('measure').textContent=(cam[1]<0?'Глубина '+describe(-cam[1]):describe(m)+' над землёй')+'  ·  '+describe(Math.hypot(...vel))+'/с  ·  '+sky.time+', '+sky.sky;
  routeHUD();
 }
 if(now-lastRadar>190||dirty){atlas.radar(cam,progress,destination,Math.hypot(...vel));lastRadar=now}
 for(const [k,next] of [['prev',region<count?(region-1+count)%count:count-1],['next',region<count?(region+1)%count:0]])$(k).title=loc[next][0]+' • '+(k==='prev'?'[':']');
}
function draw(dt){
 if(!isPaused)weatherTime+=dt;
 if(bench){if(!benchPose(dt))return}
 else if(phase==='tour'){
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
 if(phase==='tour'&&!isPaused&&!ownClock)climate.hour=6.4+13.2*at/total;
 env=climate.tick(isPaused?0:dt,cam,grid,[3,8,13].includes(biome)||u[44]+anchor.y>1500,weatherTime);
 world.limit=coarse?4:6;world.tick(isPaused?0:dt,cam,climate.hours,weatherTime);
 let n=g.motionAt(anim,weatherTime)+encounter()+world.draw(relative,weatherTime);
 if(env.bolt){const [x,,z]=relative(env.bolt.p);n+=g.strike(weatherTime-env.bolt.at,env.bolt.salt,x,z,env.bolt.size)}
 moving=n;
 env.expose=1+.5*u[59];
 const f=size();renderer.frame(view,weatherTime,f,n,env);nameTags(view,f);
 const v=Math.min(100,Math.hypot(...vel));
 sound.tick(biome,v,Math.min(300,grid.agl),u[34],!isPaused,{rain:env.rain,night:u[59]});
 music.place(biome,grid.d<1100?focus:-1,phase==='tour'&&loose);
 hud(performance.now());dirty=false;
}

// Named figures: the engine leaves a tag above each head, and the page pins a label to it.
function nameTags(view,f){
 const n=clean?0:u[70],w=innerWidth,h=innerHeight,pool=tagBox.children,taken=[];let used=0;
 if(n){
  const t=new Float32Array(g.memory.buffer,g.tagData(),n*4),a=view[3],b=view[4];
  const fw=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)],rt=[Math.cos(a),0,-Math.sin(a)];
  const up=[fw[1]*rt[2],fw[2]*rt[0]-fw[0]*rt[2],-fw[1]*rt[0]];
  for(let i=0;i<n;i++){
   const d=[t[i*4]-view[0],t[i*4+1]-view[1],t[i*4+2]-view[2]],z=d[0]*fw[0]+d[1]*fw[1]+d[2]*fw[2],name=Saga.names[t[i*4+3]];
   if(z<2||z>260||!name)continue;
   const x=(.5+(d[0]*rt[0]+d[2]*rt[2])*f/z)*w,half=name.length*3.9+6;
   let y=(.5-(d[0]*up[0]+d[1]*up[1]+d[2]*up[2])*f*canvas.width/canvas.height/z)*h;
   if(x<-60||x>w+60||y<34||y>h)continue;
   // Neighbours standing close would print over each other. Lift the later label clear.
   for(let turn=0;turn<5&&taken.some(b=>Math.abs(b[0]-x)<b[2]+half&&Math.abs(b[1]-y)<17);turn++)y-=18;
   taken.push([x,y,half]);
   let el=pool[used++];if(!el){el=document.createElement('span');tagBox.append(el)}
   if(el.textContent!==name)el.textContent=name;
   el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';
   el.style.opacity=Math.min(1,(260-z)/60).toFixed(2);el.hidden=false;
  }
 }
 for(let i=used;i<pool.length;i++)pool[i].hidden=true;
}
function frame(t){
 requestAnimationFrame(frame);
 const raw=(t-lastTime)/1000;lastTime=t;
 if(document.hidden||dialogs.some(d=>d.open)||busy)return;
 if(phase==='home'){if(sound.enabled)sound.tick(2,0,0,0,false);return}
 // Before the timed flight a few idle frames show how often the display itself refreshes.
 if(bench&&bench.rest>0){bench.rest--;if(raw>.002&&raw<.1)bench.idle.push(raw*1000);return}
 if(isPaused&&!dirty){hud(t);return}
 const b=bench,began=performance.now();
 if(b)gpuBegin(b);
 // The check keeps to real time even when frames are slow, so that it lasts as long as promised.
 try{draw(Math.min(b?.5:.175,Math.max(0,raw)))}catch(e){
  console.error(e);
  if(bench)endBench(false,'Замер прерван: ошибка рендера.');
  if(renderer?.gpu&&renderer.tier!=='low'&&!plain){plain=true;resetRenderer();notify('Графика упрощена: устройство не потянуло эффекты.')}
  else if(renderer?.gpu){gpuBlocked=true;resetRenderer();notify('Продолжаем без WebGL.')}
  else{home();notify('Ошибка рендера. Попробуй запустить полёт заново.',5000)}
 }finally{if(b)gpuEnd(b)}
 if(b&&b===bench)benchSample(b,raw*1000,began);
 if(quality==='auto'&&!bench&&raw>0&&raw<.26){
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
  if(e.button!==0||bench)return;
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
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(bench)return;zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.68,2.8);dirty=true},{passive:false});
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
document.addEventListener('visibilitychange',()=>{if(document.hidden&&bench)endBench(false,'Замер прерван: вкладка была скрыта.');clearMotion();lastTime=performance.now();sound.suspend(document.hidden)});
addEventListener('resize',()=>{dirty=true});
const bindings=new Set(['KeyW','KeyS','KeyD','KeyA','KeyQ','KeyE','ControlLeft','ControlRight','ShiftLeft','ShiftRight','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
addEventListener('keydown',e=>{
 const k=e.code;
 if(e.metaKey||e.altKey||busy)return;
 if(e.ctrlKey&&!bindings.has(k))return;
 if(e.target.tagName==='SELECT'||e.target.type==='search'||e.target.tagName==='TEXTAREA')return;
 if(bench){if(k==='Escape')endBench(false);e.preventDefault();return}
 const shown=dialogs.find(d=>d.open);
 if(shown){if(k==='KeyM'||k==='KeyC'||k==='Slash'||k==='KeyK')shown.close();return}
 if(k==='KeyK'){if(!e.repeat)show(saga);return}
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
 if(k==='Comma'||k==='Period'){e.preventDefault();setHour(0,k==='Comma'?-1:1);return}
 if(e.repeat)return;
 if(/^Digit[1-6]$/.test(k)){adjust(devices[+k.slice(-1)-1]);return}
 switch(k){
  case 'KeyT':changeMode();break;
  case 'KeyG':if(phase==='tour')takeover();if(destination)pilot();else show(catalog);break;
  case 'KeyH':setClean(!clean);break;
  case 'KeyN':toggleSky();break;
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
 get climate(){return climate},get world(){return world},get cam(){return cam},set cam(v){cam=v;stopPilot();dirty=true},jump:i=>jump(i),get g(){return g},get u(){return u},
 stage:b=>{stageBits=b>>>0;g.stage(stageBits);lastMesh=null;dirty=true},setProgress,show:n=>show($(n)),get bench(){return bench},startBench,get renderer(){return renderer}};
requestAnimationFrame(frame);
const toNumber=(name,def=0)=>{const n=Number(q.get(name));return Number.isFinite(n)?n:def};
if(q.get('mode')==='tour'||q.get('route')==='13')launch(true,0,toNumber('t'),false);
else if(q.has('bench'))ready().then(startBench).catch(e=>console.error(e));
else if(q.has('start')){
 const i=Math.floor(toNumber('start'))-1;
 launch(false,allowed(i)?i:0,toNumber('t'),false).then(()=>{
  const j=Math.floor(toNumber('to'))-1;
  if(phase!=='free'||!allowed(j))return;
  destination={i:j,p:nav.spot(j),name:loc[j][0]};pilot();
 });
}
})();
