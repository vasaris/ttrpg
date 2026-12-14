'use strict';
// Speed check. A fixed flight through five heavy scenes, the same on every machine, so two results
// can be compared. Nothing leaves the page: the reader copies the report by hand.
const Bench=(()=>{
 // stop: place index. kind: 'path' follows the tour camera of the stop, 'orbit' looks around a place
 // that has no authored camera, 'cruise' flies a straight line over open country and makes the land rebuild.
 const plan=[
  {name:'Трибор, пожар',stop:5,kind:'path',hour:15,weather:'clear'},
  {name:'Лес Ардип',stop:0,kind:'path',hour:8.2,weather:'clear'},
  {name:'Уотердип, ночная гроза',stop:22,kind:'orbit',hour:22.5,weather:'storm'},
  {name:'Золотые Поля',stop:4,kind:'path',hour:9,weather:'clear'},
  {name:'Перелёт над Высоким лесом',stop:7,kind:'cruise',hour:17.5,weather:'cloud'}
 ];
 // Seconds per scene. The first of them go to loading and settling and are not timed.
 const seconds=9,warm=1.2;
 // Three short stretches in every scene where each frame waits until the video chip has finished it. That gives
 // the whole price of a frame, which the count per second hides once it reaches the rate of the display.
 const every=2.6,wait=.5;
 const waits=t=>t>=warm&&(t-warm)%every>=every-wait;
 // The cruise begins this many metres out from its place, so the land under it is open country.
 const lead=6000;
 const rates=[24,30,48,50,60,72,75,90,100,120,144,165,240];
 const round=(x,d=1)=>Number.isFinite(x)?+x.toFixed(d):0;
 const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
 function median(a){
  if(!a.length)return 0;
  const s=[...a].sort((x,y)=>x-y),m=s.length>>1;
  return s.length%2?s[m]:(s[m-1]+s[m])/2;
 }
 // frames: milliseconds between frames. low is the rate of the slowest hundredth of them.
 function summarize(frames){
  if(!frames.length)return {n:0,fps:0,low:0,ms:0};
  const s=[...frames].sort((x,y)=>y-x),worst=s.slice(0,Math.max(1,Math.round(s.length/100)));
  return {n:frames.length,fps:round(1000/mean(frames)),low:round(1000/mean(worst)),ms:round(median(frames),2)};
 }
 // Idle frames give the rhythm of the display itself. Snap to a rate displays actually have.
 function refresh(idle){
  const hz=idle.length?1000/median(idle):0;
  const near=rates.reduce((a,b)=>Math.abs(b-hz)<Math.abs(a-hz)?b:a);
  return hz&&Math.abs(near-hz)/near<.07?near:Math.round(hz);
 }
 function browser(ua){
  const pick=(re,name)=>{const m=ua.match(re);return m?name+' '+m[1]:''};
  const app=pick(/Edg\/(\d+)/,'Edge')||pick(/OPR\/(\d+)/,'Opera')||pick(/YaBrowser\/(\d+)/,'Яндекс Браузер')||pick(/Firefox\/(\d+)/,'Firefox')||
   pick(/Chrome\/(\d+)/,'Chrome')||pick(/Version\/(\d+)[\d.]* .*Safari/,'Safari')||'Неизвестный браузер';
  const os=/iPhone|iPad|iPod/.test(ua)?'iOS':/Android/.test(ua)?'Android':/Mac OS X/.test(ua)?'macOS':/Windows/.test(ua)?'Windows':/CrOS/.test(ua)?'ChromeOS':/Linux/.test(ua)?'Linux':'';
  return os?app+' · '+os:app;
 }
 const grade=fps=>fps>=55?'Плавно':fps>=40?'Хорошо':fps>=28?'Терпимо':'Тяжело';
 const ru=(x,d=1)=>round(x,d).toLocaleString('ru',{maximumFractionDigits:d});
 // run: {device, scenes:[{frames,cpu,gpu,full,load,verts}], idle, when}. Returns the numbers, a text to send and a short code.
 // frames: time between frames. cpu: the page's own work per frame. gpu: the video chip's own time, where the browser
 // tells it. full: a frame from its start until the video chip has finished it.
 function report(run){
  const d=run.device,part=a=>a&&a.length?round(mean(a)):null;
  const scenes=run.scenes.map((s,i)=>({name:plan[i].name,...summarize(s.frames),cpu:round(mean(s.cpu)),
   gpu:part(s.gpu),full:part(s.full),load:Math.round(s.load||0),verts:Math.round((s.verts||0)/1000)}));
  const all=summarize(run.scenes.flatMap(s=>s.frames)),cpu=round(mean(run.scenes.flatMap(s=>s.cpu)));
  const gpu=part(run.scenes.flatMap(s=>s.gpu||[])),full=part(run.scenes.flatMap(s=>s.full||[])),hz=refresh(run.idle||[]);
  // The share of the display's frame that stays free. Below zero the page cannot keep up with the display.
  const room=full!==null&&hz?Math.round((1-full/(1000/hz))*100):null;
  const levels={auto:'автоматически',low:'экономная',high:'детальная',ultra:'ультра',cpu:'без WebGL'};
  const lines=[
   'Замер StormKingsFlight · '+run.when,
   'Видеочип: '+d.gpu,
   'WebGPU: '+(d.webgpu||'нет'),
   'Браузер: '+browser(d.ua)+' · ядер '+(d.cores||'?')+(d.mem?' · память '+(d.mem>=8?'от 8':'около '+d.mem)+' ГБ':'')+(d.power?' · '+d.power:''),
   'Экран '+d.screen[0]+'×'+d.screen[1]+' ×'+ru(d.dpr,2)+' · холст '+d.canvas[0]+'×'+d.canvas[1]+' · графика: '+(levels[d.quality]||d.quality)+
    ' ('+d.tier+(d.hdr?', HDR':'')+')'+(hz?' · обновление '+hz+' Гц':''),
   'Итог: '+ru(all.fps)+' к/с, худший 1% — '+ru(all.low)+' к/с · '+grade(all.fps),
   (full!==null?'Кадр целиком '+ru(full)+' мс · процессор ':'Процессор ')+ru(cpu)+' мс'+(gpu!==null?' · видеочип '+ru(gpu)+' мс':'')+
    (room===null?'':room<0?' · запаса нет':' · запас '+room+'%'),
   ...scenes.map((s,i)=>(i+1)+'. '+s.name+' — '+ru(s.fps)+' к/с (1%: '+ru(s.low)+')'+(s.full!==null?' · кадр '+ru(s.full)+' мс':'')+' · ЦП '+ru(s.cpu)+' мс'+
    (s.gpu!==null?' · ГП '+ru(s.gpu)+' мс':'')+' · загрузка '+s.load+' мс · '+s.verts+' тыс. вершин')
  ];
  const dash=x=>x===null?'-':x;
  const code=['SKF1',d.quality,d.tier,d.hdr?1:0,d.canvas[0]+'x'+d.canvas[1],hz,all.fps,all.low,cpu,dash(gpu),dash(full),
   scenes.map(s=>[s.fps,s.low,s.cpu,dash(s.gpu),dash(s.full),s.load,s.verts].join('/')).join(',')].join(';');
  lines.push('Код: '+code);
  return {scenes,all,cpu,gpu,full,hz,room,grade:grade(all.fps),text:lines.join('\n'),code};
 }
 // The short code back into numbers, for whoever collects results.
 function parse(code){
  const p=String(code).trim().replace(/^Код:\s*/,'').split(';');
  if(p[0]!=='SKF1'||p.length!==12)return null;
  const num=x=>x==='-'?null:+x,[w,h]=p[4].split('x').map(Number);
  return {quality:p[1],tier:p[2],hdr:p[3]==='1',canvas:[w,h],hz:+p[5],fps:+p[6],low:+p[7],cpu:+p[8],gpu:num(p[9]),full:num(p[10]),
   scenes:p[11].split(',').map((s,i)=>{
    const [fps,low,cpu,gpu,full,load,verts]=s.split('/');
    return {name:plan[i]?.name,fps:+fps,low:+low,cpu:+cpu,gpu:num(gpu),full:num(full),load:+load,verts:+verts};
   })};
 }
 return {plan,seconds,warm,waits,lead,total:plan.length*seconds,summarize,refresh,browser,grade,report,parse};
})();
if(typeof module!=='undefined')module.exports=Bench;
