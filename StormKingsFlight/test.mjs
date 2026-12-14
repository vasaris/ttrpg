// Headless checks for the map, continuous routes, rebasing, encounters, the clock,
// the living world, the chronicle and the rasterizer.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const Saga=globalThis.Saga=require('./dist/saga.js');
const N=globalThis.North=require('./dist/geography.js');
const createNavigation=require('./dist/navigation.js');
const createClimate=require('./dist/climate.js');
const createWorld=require('./dist/world.js');
const file=fs.readFileSync('dist/north.wasm');
const g=new WebAssembly.Instance(new WebAssembly.Module(file),{
 env:{atanf:Math.atan,sinf:Math.sin,cosf:Math.cos,powf:Math.pow,atan2f:Math.atan2}
}).exports;
g.__wasm_call_ctors();
N.installSurvey(g);
const frames=[246,293,274,260,272,271,258,284,297,301,296,241,243,259,256,322,288,262,179,327,306,437];
const loc=N.coords.map((_,i)=>[null,null,frames[i]||900]);
const nav=createNavigation(g,loc),u=new Float32Array(g.memory.buffer,g.worldInfo(),80);
const close=(a,b,m=1e-4)=>assert.ok(Math.abs(a-b)<m,a+' differs from '+b);
assert.equal(N.coords.length,95);
// Progress through the book: chapter 3 shows what the old spoiler switch showed.
assert.equal(N.coords.filter((_,i)=>N.enabled(i,3)).length,71);
assert.equal(N.coords.filter((_,i)=>N.enabled(i,true)).length,71);
assert.equal(N.coords.filter((_,i)=>N.enabled(i,12)).length,95);
assert.deepEqual([1,3,4,8,10,12].map(Saga.tourCount),[3,8,11,11,17,22]);
assert.ok(N.enabled(14,8)&&!N.enabled(13,8)&&N.enabled(13,10),'the giant lairs are alternatives');
assert.equal(Saga.chapters.length,12);
for(const e of Saga.events){
 assert.ok(e.at>=0&&e.at<22&&e.name&&e.text.length>40);
 assert.equal(e.ch,Saga.chapterOf(e.at),'event and stop disagree at '+e.at);
 assert.match(e.ref,/^с\. \d+/,'no book pages for '+e.name);
 for(const c of e.cast||[])assert.ok(c.length===3&&/[А-я]/.test(c[0])&&/^[A-Za-z’ ]+$/.test(c[1])&&c[2],'cast of '+e.name);
}
// One card per stop, plus endings that stay hidden until the group has left the chapter behind.
const main=Saga.events.filter(e=>!e.after);
assert.equal(new Set(main.map(e=>e.at)).size,main.length);
for(const e of Saga.events.filter(e=>e.after)){
 assert.ok(!Saga.seen(e,e.ch)&&Saga.seen(e,e.ch+1)&&Saga.seen(e,12),'ending shown too early: '+e.name);
 assert.equal(Saga.at(e.at,e.ch).length,1);assert.equal(Saga.at(e.at,12)[0].after,undefined);
}
assert.equal(Saga.names.length,28);
for(const k in Saga.rulers)assert.ok(N.extra.some(e=>e[1]===k),'no such seat '+k);
assert.equal(new Set(N.spots.map(p=>p.join(','))).size,N.spots.length);
close(285*N.U,200*N.mile);
close(g.datum(16),-914.4);
const table=new Float32Array(g.memory.buffer,g.datums(),3*N.coords.length);
close(g.datum(15)-table[15*3+1],N.mile,.001);
for(const i of [0,1,11,16,22,44,57,94])N.sheet(N.coords[i]).forEach((num,k)=>close(num,N.spots[i][k]));
let tests=0,maxGeometry=0;
for(const count of [8,22]){
 const tour=nav.tour(count);
 assert.equal(tour.stops.length,count);assert.equal(tour.parts.length,2*count-1);
 let previous=null;
 for(const part of tour.parts){
  if(!part.path)continue;
  const {length,along,a,b}=part.path;
  assert.ok(length>=nav.dist(a,b)-1e-5);
  for(const [t,p] of [[0,a],[length,b]]){
   const v=along(t);close(nav.dist(v,p),0);
   for(let i=3;i<6;i++)close(Math.cos(v[i]-p[i]),1);
  }
  const step=Math.min(1,length/1000);
  close(nav.dist(along(0),along(step)),step,.08);
 }
 for(let f=0;f<=Math.ceil(tour.total*30);f++){
  const c=tour.at(f/30).cam;
  assert.ok(c.every(Number.isFinite));
  if(previous)assert.ok(nav.dist(c,previous)<15000,'camera cut at '+f/30);
  previous=c;tests++;
 }
 console.log(count,'stops,',tour.total.toFixed(2),'seconds');
}
const route=nav.waypoint(nav.spot(24),nav.spot(23),true);
const midpoint=route.along(route.length/2);
const floor=g.relief(...N.sheet([midpoint[0],midpoint[2]]));
close(midpoint[1],Math.max(0,floor)+54,.04);
assert.ok(nav.dist(nav.spot(24),nav.spot(23))>204000);
assert.ok(nav.dist(nav.spot(24),nav.spot(23))<205000);
const shot=(cam,t,w=160,h=96,contrast=7)=>{
 const p=g.draw(w,h,Math.max(.595*w,.81*h),...cam,t);
 assert.ok(p>0);
 const img=new Uint8Array(g.memory.buffer,p,4*w*h);assert.equal(img[3],255);
 let low=255,high=0;
 for(let i=0;i<img.length;i+=76){low=Math.min(low,img[i+1]);high=Math.max(high,img[i+1])}
 assert.ok(high-low>contrast,'No contrast '+[...cam]);
 return (low+high)/2;
};
// The clock: a full day and a storm, everything finite, the light pointing down, noon brighter than midnight.
const climate=createClimate(g,new Map());
for(let h=0;h<24;h+=.5)for(const wet of [0,1]){
 g.anchor(...N.coords[30],g.datum(30),-1);g.landscape(0,300,0,20,0);
 g.clock(h,.47,wet,wet,0,wet*.5,1-wet,wet);
 assert.ok(u.every(Number.isFinite),'clock at '+h);
 assert.ok(u[1]>.05&&Math.abs(Math.hypot(u[0],u[1],u[2])-1)<1e-3,'key light at '+h);
 assert.ok(u[59]>=0&&u[59]<=1&&u[21]<1.2);
}
g.clock(12,.5,0,0,0,0,0,0);const noon=u[47]+u[50];g.clock(0,.5,0,0,0,0,0,0);assert.ok(noon>2*(u[47]+u[50]));
assert.ok(u[59]>.95,'midnight is night');
let label=climate.label();assert.ok(/^\d\d:\d\d$/.test(label.time)&&label.date&&label.sky);
for(let i=0;i<loc.length;i++){
 const start=nav.spot(i),[x,z]=N.coords[i],y=g.datum(i);
 const camera=[start[0]-x,start[1]-y,start[2]-z,...start.slice(3)];
 const dur=nav.sceneTime(i);
 // Story stops are checked both staged and at peace.
 g.stage(i%2?0xffffffff:0);
 g.anchor(x,z,y,i);
 const before=g.surface(camera[0],camera[2]);
 g.landscape(...camera.slice(0,3),dur,12);
 g.clock(i%24,.5,0,0,0,0,0,0);
 const mesh=g.count();
 assert.ok(mesh>300,'Empty site '+i);assert.equal(mesh%3,0);
 g.softwareInit();
 if(i<22)assert.ok(fs.existsSync('dist/views/'+String(i).padStart(2,'0')+'.webp'));
 for(let j=0;j<=(i<22?20:2);j++){
  const t=j*dur/20, n=g.motionAt(t,t);
  const event=j%17;
  const ex=g.life(event===16?3:3.4,j+200,event,0,7,40,0,1)+g.being((i+j)%36,4,30,44,j,t,1,i*37+j)+g.strike(.1,j,30,60,2);
  assert.ok(n>=0&&ex>=0);assert.ok(u.every(Number.isFinite));
  assert.ok(u[35]<5200&&u[36]<256&&u[70]<40);
  for(let k=0;k<u[70];k++)assert.ok(Saga.names[new Float32Array(g.memory.buffer,g.tagData(),u[70]*4)[k*4+3]],'unnamed tag at stop '+i);
  maxGeometry=Math.max(maxGeometry,mesh+n+ex);
  if(j===0)shot(camera,t,...(i%9===8?[112,200]:[160,96]),3);
 }
 close(g.surface(camera[0],camera[2]),before,.002);
}
g.stage(0xffffffff);
// Every creature draws something at any size, by day and by night.
g.anchor(...N.coords[30],g.datum(30),-1);g.landscape(0,40,0,20,0);g.clock(14,.5,0,0,0,0,0,0);g.motionAt(0,0);
// The dust devil is made of sprites alone, so it adds no triangles.
for(let k=0;k<36;k++)for(const size of [1,2]){const was=u[35],n=g.being(k,0,60,30,k,1.7,size,k*991);assert.ok(n%3===0&&(n>0||u[35]>was),'being '+k)}
for(const [x,z,y] of [[-1234567,305000,73000],[2019,54332,1100],[67000,-22633,4000],[4350,-8000,13000],[0,600,100000]]){
 g.anchor(x,z,0,-1);g.landscape(0,y,0,20,35);g.clock(15,.5,0,0,0,0,0,0);g.softwareInit();g.motionAt(0,35);
 shot([0,y,0,1.1,-.64,0],35);
 const h=g.surface(2050,1234);g.anchor(x+4096,z,0,-1);close(g.surface(2050-4096,1234),h,.6);
}
// The living world: a full roster, every route on its own ground, and the same place at the same hour.
const world=createWorld(g);
assert.ok(world.roster>90,'roster '+world.roster);
const cam=[...N.coords[22].slice(0,1),200,N.coords[22][1],0,0,0];
world.tick(0,cam,9.5,0);
const where=world.all.map(e=>[e.x,e.z]);
for(const e of world.all){
 assert.ok([e.x,e.y,e.z,e.yaw].every(Number.isFinite));
 const h=g.relief(...N.sheet([e.x,e.z])),family=world.kinds[e.kind][2];
 if(e.kind===9||e.kind===10)assert.ok(h<30,'ship ashore '+world.describe(e).name+' '+h);
 if(family==='giant')assert.ok(h>-40,'giant at sea '+h);
}
world.tick(0,cam,33.5,0);world.tick(0,cam,9.5,0);
world.all.forEach((e,i)=>{if(!e.awake)close(Math.hypot(e.x-where[i][0],e.z-where[i][1]),0,1)});
world.spawn(16,cam[0]+30,cam[2]+30,1,0,false);world.tick(.1,cam,9.5,1);
assert.ok(world.near.length>0&&world.near.length<=6);
world.tick(.1,cam,9.5,100);assert.equal(world.all.length,world.roster,'chance meetings expire');
assert.ok(maxGeometry<1199996);
// What solids are made of, for the top level of graphics: Nightstone has stone towers, a timber wall and both kinds of roof.
{
 const s=1,p=nav.spot(s),y=g.datum(s);
 g.stage(0xffffffff);g.anchor(N.coords[s][0],N.coords[s][1],y,s);
 g.landscape(p[0]-N.coords[s][0],p[1]-y,p[2]-N.coords[s][1],nav.sceneTime(s),0);
 const n=g.count(),v=new DataView(g.memory.buffer,g.vertices(),n*20),made=Array(11).fill(0);
 // Builders name roofs and rock as they go. Everything else is told by colour only when a renderer asks.
 let named=0,solid=0;
 for(let i=0;i<n;i+=3)if(!(v.getUint32(i*20+12,true)>>>24)&&!(v.getUint32(i*20+16,true)&255)){solid++;if(v.getUint32(i*20+16,true)>>>16&255)named++}
 assert.ok(named>500&&named<solid/2,'named '+named+' of '+solid);
 g.dress(0,n);g.dress(0,n);
 for(let i=0;i<n;i+=3){
  const paint=v.getUint32(i*20+12,true),key=v.getUint32(i*20+16,true),k=key>>>16&255;
  assert.ok(k<=10&&key>>>24===0,'unknown stuff '+k);
  // Only a plain solid that does not glow is made of anything. Ground, leaves, glass and the rest say so by their material.
  if(paint>>>24||key&255)assert.equal(k,0,'a material or a light was also given a stuff');else assert.ok(k>0,'a solid made of nothing');
  assert.equal(key,v.getUint32(i*20+36,true));assert.equal(key,v.getUint32(i*20+56,true));
  made[k]++;
 }
 const [,plaster,masonry,timber,clay,slates,,rock]=made;
 assert.ok(plaster>100&&masonry>2000&&timber>10000&&clay>50&&slates>200&&rock>1000,'Nightstone is made of '+made);
}
// Speed check: the plan is flyable and the report survives the trip through its short code.
const Bench=require('./dist/bench.js');
assert.equal(Bench.total,45);assert.equal(Bench.plan.length,5);
for(const s of Bench.plan){
 assert.ok(s.stop>=0&&s.stop<N.coords.length&&N.enabled(s.stop,12)&&s.name,'no such place in the check: '+s.name);
 assert.ok(s.weather in climate.modes&&s.hour>=0&&s.hour<24,'weather of '+s.name);
 assert.ok(['path','orbit','cruise'].includes(s.kind));
 // An authored camera path has to last about as long as the scene is timed.
 if(s.kind==='path'){assert.ok(s.stop<22&&nav.sceneTime(s.stop)>Bench.seconds-1.5,'camera path too short for '+s.name)}
 if(s.kind==='cruise'){
  // The straight flight keeps well clear of the ground all the way.
  const p=nav.spot(s.stop);
  for(let t=0;t<=Bench.seconds;t+=.25){
   const d=Bench.lead+130*t,x=p[0]+Math.sin(.9)*d,z=p[2]+Math.cos(.9)*d;
   assert.ok(p[1]+230-g.relief(...N.sheet([x,z]))>120,'the cruise of the check flies too low');
  }
 }
}
{
 let waiting=0;for(let t=0;t<Bench.seconds;t+=.01)if(Bench.waits(t))waiting++;
 close(waiting/100,1.5,.03);assert.ok(!Bench.waits(Bench.warm)&&!Bench.waits(0)&&Bench.waits(Bench.seconds-.01));
 const even=Bench.summarize(Array(200).fill(1000/60));
 close(even.fps,60,.06);close(even.low,60,.06);assert.equal(even.n,200);
 const uneven=Bench.summarize([...Array(198).fill(10),50,50]);
 close(uneven.low,20,.01);assert.ok(uneven.fps>90&&uneven.fps<100);close(uneven.ms,10);
 assert.deepEqual(Bench.summarize([]),{n:0,fps:0,low:0,ms:0});
 assert.deepEqual([[16.7],[8.33],[6.94],[20.1],[]].map(a=>Bench.refresh(a.length?Array(30).fill(a[0]):[])),[60,120,144,50,0]);
 assert.deepEqual([60,55,54.9,40,39,28,27].map(Bench.grade),['Плавно','Плавно','Хорошо','Хорошо','Терпимо','Терпимо','Тяжело']);
 assert.equal(Bench.browser('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15'),'Safari 26 · macOS');
 assert.equal(Bench.browser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0'),'Edge 143 · Windows');
 assert.equal(Bench.browser('Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0'),'Firefox 146 · Linux');
 const device={gpu:'Test GPU',ua:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
  cores:8,mem:8,webgpu:'apple metal-3',power:'от сети',screen:[1440,900],dpr:2,canvas:[1744,1088],quality:'auto',tier:'mid',hdr:true};
 const run=(gpu,full)=>({when:'сейчас',idle:Array(40).fill(16.67),device,scenes:Bench.plan.map((_,i)=>({frames:Array(300).fill(17+i),cpu:Array(300).fill(5+i),
  gpu:gpu?Array(200).fill(7):[],full:full?Array(80).fill(10+i):[],load:250+i,verts:400000+i*1000}))});
 const r=Bench.report(run(true,true)),back=Bench.parse(r.code);
 assert.equal(r.hz,60);close(r.full,12);assert.equal(r.room,28);assert.equal(r.grade,'Хорошо');
 assert.ok(r.text.endsWith('Код: '+r.code)&&r.text.includes('Test GPU')&&r.text.includes('Chrome 143 · macOS')&&r.text.includes('запас 28%'));
 assert.equal(r.text.split('\n').length,8+Bench.plan.length);
 assert.deepEqual([back.quality,back.tier,back.hdr,back.canvas,back.hz,back.fps,back.cpu,back.gpu,back.full],['auto','mid',true,[1744,1088],60,r.all.fps,r.cpu,7,12]);
 back.scenes.forEach((s,i)=>assert.deepEqual([s.name,s.fps,s.cpu,s.gpu,s.full,s.load,s.verts],[Bench.plan[i].name,r.scenes[i].fps,5+i,7,10+i,250+i,400+i]));
 assert.deepEqual(Bench.parse(r.text.split('\n').pop()),back);
 // A browser that tells nothing about the video chip still gets a report, without the parts it cannot know.
 const bare=Bench.report(run(false,false)),thin=Bench.parse(bare.code);
 assert.ok(bare.gpu===null&&bare.full===null&&bare.room===null&&thin.gpu===null&&thin.full===null&&thin.scenes[0].gpu===null);
 assert.ok(!bare.text.includes('запас')&&!bare.text.includes('null')&&!bare.text.includes('NaN'));
 // Slower than the display: no room is left, and the text says so plainly.
 const slow=run(true,true);slow.scenes.forEach(s=>{s.full=Array(80).fill(40)});
 assert.ok(Bench.report(slow).room<0&&Bench.report(slow).text.includes('запаса нет'));
 assert.equal(Bench.parse('SKF1;x'),null);assert.equal(Bench.parse(''),null);
}
console.log('OK.',tests,'tour poses, 95 sites, 17 events, 36 beings,',world.roster,'on the roads, peak vertices',maxGeometry);
