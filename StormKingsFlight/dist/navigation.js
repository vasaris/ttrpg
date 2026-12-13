'use strict';
// The world never uses scene numbers as positions. Input and navigation always
// operate in double precision metres, including the climb and dive legs.
function createNavigation(g,loc){
 const N=North, clip=(x,a,b)=>Math.max(a,Math.min(b,x)), smooth=x=>{x=clip(x,0,1);return x*x*(3-2*x)};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const angular=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
 const base=N.coords.map((p,i)=>g.datum(i)),cache=new Map();
 const dist=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);
 const coords=(i,x=0,y=0,z=0)=>[N.coords[i][0]+x,base[i]+y,N.coords[i][1]+z];
 const sceneTime=i=>i<22?loc[i][2]/30:30;
 function shot(i,t=0){
  if(i===6){
   const k=t/sceneTime(i);
   return [...coords(i,-113+180*k,59+84*k,-351+542*k),.36-k*.63,.204-k*.478,0];
  }
  if(i>=22){
   const kind=N.extra[i-22][4], high=kind===2;
   return [...coords(i,high?[-49,51,-130,-39,68,-104,41][i-22]||-68:0,high?62:kind===5?6:12,high?-122:-49),high?Math.atan2(N.coords[i][0]-coords(i,[-49,51,-130,-39,68,-104,41][i-22]||-68)[0],190):0,high?-.246:-.075,0];
  }
  const [x,y,z,a,b,c,roll]=new Float32Array(g.memory.buffer,g.pathAt(i,t,sceneTime(i)),7);
  return [...coords(i,x,y,z),Math.atan2(a-x,c-z),Math.atan2(b-y,Math.hypot(a-x,c-z)),roll*.72];
 }
 function spot(i){
  if(!cache.has(i))cache.set(i,shot(i,0));
  return cache.get(i).slice();
 }
 function nearest(cam,safe){
  let index=-1,range=Infinity;
  for(let i=0;i<N.coords.length;i++){
   if(!N.enabled(i,safe))continue;
   const [x,z]=N.coords[i],d=(cam[0]-x)**2+(cam[2]-z)**2;
   if(d<range){index=i;range=d}
  }
  return {index,d:Math.sqrt(range)};
 }
 function waypoint(a,b,low=false){
  const len=dist(a,b),h=Math.hypot(a[0]-b[0],a[2]-b[2]);
  const rise=Math.min(105000,Math.max(0,h*.125));
  const elev=rise+Math.max(0,(a[1]+b[1])*.03);
  const bearing=Math.atan2(b[0]-a[0],b[2]-a[2]);
  // Arc length table in metres, including change in height.
  const sample=t=>{
   const x=lerp(a[0],b[0],t),z=lerp(a[2],b[2],t);
   const [mx,my]=N.sheet([x,z]),floor=g.relief(mx,my);
   const r=Math.min(t,1-t)*h;
   let y=Math.max(lerp(a[1],b[1],t)+elev*4*t*(1-t),lerp(lerp(a[1],b[1],t),floor+15,smooth(r/550)));
   if(low){
    // The same north-up path, following the land instead of a high cruise arc.
    const ground=Math.max(0,floor)+54;
    const ramp=(v,d)=>smooth(d/Math.max(370,Math.min(h*.5,Math.abs(v-ground)*4+150)));
    y=lerp(b[1],lerp(a[1],ground,ramp(a[1],h*t)),ramp(b[1],h*(1-t)));
   }
   // Keep the underwater approach within the dive area even on a very long leg.
   if(a[1]<0||b[1]<0){
    const d=(a[1]<0?t:1-t)*h;
    y=Math.max(y,lerp(Math.min(a[1],b[1]),1,smooth(d/2950)));
   }
   return [x,y,z];
  };
  const steps=low?clip(Math.ceil(h/132),160,18000):256;
  const ds=[0];let first=sample(0);
  for(let j=1;j<=steps;j++){
   const v=sample(j/steps);
   ds.push(ds[j-1]+dist(first,v));first=v;
  }
  const length=ds[steps];
  function along(s){
   const frac=clip(s/Math.max(.0001,length),0,1);
   let l=0,n=steps;
   while(n-l>1){
    const mid=(l+n)>>1;
    if(ds[mid]<s)l=mid;else n=mid;
   }
   const t=clip((n-1+(s-ds[n-1])/Math.max(.000001,ds[n]-ds[n-1]))/steps,0,1);
   const v=sample(t);
   const entrance=smooth(s/Math.min(5400,Math.max(1,length*.052)));
   const exit=1-smooth((length-s)/Math.min(4500,Math.max(1,length*.058)));
   const pitch=low?-.184:-.47-.43*smooth((t-.58)/.38);
   return [...v,angular(angular(a[3],bearing,entrance),b[3],exit),lerp(lerp(a[4],pitch,entrance),b[4],exit),lerp(a[5],b[5],frac)*(1-2.24*frac*(1-frac))];
  }
  return {a,b,len,length,along};
 }
 function tour(count){
  const stops=[],parts=[];let total=0;
  for(let i=0;i<count;i++){
   stops.push(total);
   let d=sceneTime(i);
   parts.push({i,t:total,d});total+=d;
   if(i===count-1)break;
   const path=waypoint(shot(i,d),spot(i+1));
   const leg=clip(8+Math.sqrt(path.length)*.012,10,32);
   parts.push({i,t:total,d:leg,path});total+=leg;
  }
  const at=t=>{
   const p=parts.find(p=>t<p.t+p.d)||parts[parts.length-1];
   const dt=clip(t-p.t,0,p.d);
   const k=dt/p.d;
   const cam=p.path?p.path.along((k<.5?4*k*k*k:1-4*(1-k)**3)*p.path.length):shot(p.i,dt);
   return {...p,cam,dt};
  };
  return {total,parts,stops,at};
 }
 return {coords,base,sceneTime,nearest,spot,shot,dist,waypoint,tour};
}
if(typeof module!=='undefined')module.exports=createNavigation;
