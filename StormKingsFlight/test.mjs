// Run this from the project root with node test.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
const file=fs.readFileSync('dist/north.wasm');
const g=new WebAssembly.Instance(new WebAssembly.Module(file),{
 env:{atanf:Math.atan,sinf:Math.sin,cosf:Math.cos,powf:Math.pow,atan2f:Math.atan2}
}).exports;
g.__wasm_call_ctors();
const frames=[246,293,274,260,272,271,258,284,297,301,296,241,243,259,256,322,288,262,179,327,306,437];
assert.equal(frames.reduce((a,b)=>a+b),6172);
let hash=0;
for(let i=0;i<22;i++){
 const dur=frames[i]/30, u=new Float32Array(g.memory.buffer,g.load(i,dur),37);
 g.softwareInit();
 const j=g.count();let max=0;
 assert.ok(j>8000);
 assert.ok(fs.existsSync('dist/views/'+String(i).padStart(2,'0')+'.webp'));
 for(let k=0;k<=50;k++){
   const t=k/50*dur;
   const vertices=g.step(t);max=Math.max(vertices,max);
   const [x,y,z,a,b,c,r]=u.subarray(27,34);
   const yaw=Math.atan2(a-x,c-z),pitch=Math.atan2(b-y,Math.hypot(a-x,c-z));
   const extra=g.event(t%9,133*k+1,x,y,z,yaw)+g.portal(0,11,74,t);
   assert.ok(vertices+extra+j<1199996);assert.ok(u.every(Number.isFinite));assert.ok(u[36]<256);assert.ok(u[35]<5200);
   if([0,15,38,50].includes(k)){
     const w=k===38?132:320,h=k===38?260:180;
     const p=g.draw(w,h,Math.max(.595*w,.81*h),x,y,z,yaw,pitch,r,t);
     const raw=new Uint8Array(g.memory.buffer,p,4*w*h);
     assert.ok(p>0&&raw[3]===255);
     let max=0,min=255;
     for(let k=0;k<raw.length;k+=124){max=Math.max(max,raw[k]);min=Math.min(min,raw[k]);hash=(Math.imul(hash,31)+raw[k])>>>0}
     assert.ok(max-min>10,'Insufficient contrast in scene '+i+' at '+t);
   }
 }
 console.log('Scene',i+1,'triangles',j/3,max/3);
}
console.log('22 scenes, 1122 animation states, 88 raster frames. Checksum',hash);
