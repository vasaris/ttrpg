// Headless checks for the map, continuous routes, rebasing, encounters and rasterizer.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const N=globalThis.North=require('./dist/geography.js');
const createNavigation=require('./dist/navigation.js');
const file=fs.readFileSync('dist/north.wasm');
const g=new WebAssembly.Instance(new WebAssembly.Module(file),{
 env:{atanf:Math.atan,sinf:Math.sin,cosf:Math.cos,powf:Math.pow,atan2f:Math.atan2}
}).exports;
g.__wasm_call_ctors();
N.installSurvey(g);
const frames=[246,293,274,260,272,271,258,284,297,301,296,241,243,259,256,322,288,262,179,327,306,437];
const loc=N.coords.map((_,i)=>[null,null,frames[i]||900]);
const nav=createNavigation(g,loc),u=new Float32Array(g.memory.buffer,g.worldInfo(),47);
const close=(a,b,m=1e-4)=>assert.ok(Math.abs(a-b)<m,a+' differs from '+b);
assert.equal(N.coords.length,95);
assert.equal(N.coords.filter((_,i)=>N.enabled(i,true)).length,71);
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
const shot=(cam,t,w=160,h=96)=>{
 const p=g.draw(w,h,Math.max(.595*w,.81*h),...cam,t);
 assert.ok(p>0);
 const img=new Uint8Array(g.memory.buffer,p,4*w*h);assert.equal(img[3],255);
 let low=255,high=0;
 for(let i=0;i<img.length;i+=76){low=Math.min(low,img[i+1]);high=Math.max(high,img[i+1])}
 assert.ok(high-low>7,'No contrast '+[...cam]);
};
for(let i=0;i<loc.length;i++){
 const start=nav.spot(i),[x,z]=N.coords[i],y=g.datum(i);
 const camera=[start[0]-x,start[1]-y,start[2]-z,...start.slice(3)];
 const dur=nav.sceneTime(i);
 g.anchor(x,z,y,i);
 const before=g.surface(camera[0],camera[2]);
 g.landscape(...camera.slice(0,3),dur,12);
 const mesh=g.count();
 assert.ok(mesh>300,'Empty site '+i);assert.equal(mesh%3,0);
 g.softwareInit();
 if(i<22)assert.ok(fs.existsSync('dist/views/'+String(i).padStart(2,'0')+'.webp'));
 for(let j=0;j<=(i<22?20:2);j++){
  const t=j*dur/20, n=g.motionAt(t,t);
  const event=j%17;
  const ex=g.life(event===16?3:3.4,j+200,event,0,7,40,0,1);
  assert.ok(n>=0&&ex>=0);assert.ok(u.every(Number.isFinite));
  assert.ok(u[35]<5200&&u[36]<256);
  maxGeometry=Math.max(maxGeometry,mesh+n+ex);
  if(j===0)shot(camera,t,...(i%9===8?[112,200]:[160,96]));
 }
 close(g.surface(camera[0],camera[2]),before,.002);
}
for(const [x,z,y] of [[-1234567,305000,73000],[2019,54332,1100],[67000,-22633,4000],[4350,-8000,13000],[0,600,100000]]){
 g.anchor(x,z,0,-1);g.landscape(0,y,0,20,35);g.softwareInit();g.motionAt(0,35);
 shot([0,y,0,1.1,-.64,0],35);
 const h=g.surface(2050,1234);g.anchor(x+4096,z,0,-1);close(g.surface(2050-4096,1234),h,.6);
}
assert.ok(maxGeometry<1199996);
console.log('OK.',tests,'tour poses, 95 sites, 17 events, 100 renders, peak vertices',maxGeometry);
