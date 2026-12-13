'use strict';
// The coordinates are shared by the camera spline, free flight and both renderers.
function software(canvas,g) {
 const ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
 let image,buffer;
 return {gpu:false, load(){g.softwareInit()},frame(cam,time,scale) {
  const w=canvas.width,h=canvas.height;
  const p=g.draw(w,h,w*scale,...cam,time);
  if (!p) throw Error("Слишком большой кадр");
  if (!image || image.width!==w || image.height!==h || buffer!==g.memory.buffer){
   buffer=g.memory.buffer; image=new ImageData(new Uint8ClampedArray(buffer,p,4*w*h),w,h);
  }
  ctx.putImageData(image,0,0);
 }};
}
function graphics(gl,g){
 const {sin,cos}=Math, canvas=gl.canvas;
 const head='#version 300 es\nprecision highp float;\nprecision highp int;\n';
 const view=`
 uniform vec3 eye,fw,rt,up;
 uniform vec2 focal,originXZ;
 uniform vec3 solar,mist,highSky,cloud,glare,seaColor;
 uniform float sea,scene,flash,t,cover,fog,storm,clipNear,waterSpan;
 uniform sampler2D grain;
 float sat(float a){return clamp(a,0.,1.);}
 float wave(vec2 uv){return texture(grain,uv).r-.5;}
 vec3 project(vec3 p){vec3 a=p-eye;return vec3(dot(a,rt),dot(a,up),dot(a,fw));}
 vec4 lens(vec3 p){return vec4(p.xy*focal,p.z*(1.+clipNear/4000000.)-clipNear*2.,p.z);}
 vec3 tone(vec3 c){
   return mix(c,1.-.0208/max(c-.71,vec3(.143)),step(.855,c));
 }
 `;
 const air=`
 vec3 sky(vec3 d){
  float v=max(.014,d.y);
  vec2 p=d.xz/(v+.05)*.018+vec2(t*.00051,0.);
  float n=wave(p)*.62+wave(p*2.43)*.34+wave(p*5.57)*.25+wave(p*12.2)*.16;
  float a=smoothstep(-.078,.126,n+cover)*smoothstep(0.,.185,v);
  vec3 c=mix(mist,highSky,1.-exp(-3.4*v));
  c=mix(c,cloud*(1.10-n*.64),a);
  float b=max(0.,1.-dot(d,solar));
  c+=glare*(.15/(14.*b+.24)+.11/(220.*b+.09)+1.35*(1.-smoothstep(.00048,.00068,b)))*(1.-a*.68);
  if(scene==16.)c=mix(vec3(.024,.38,.49),vec3(.26,.81,.82),smoothstep(.06,.95,v))+n*.25;
  if(scene==17.)c+=vec3(.02,.24,.29)*sat(.2+1.35*wave(p*.17));
  if(scene==2.||scene==15.) c=mix(c,mist*.92+vec3(.04,.07,.12)*wave(p),smoothstep(.04,.5,-d.y));
  return c+vec3(.56,.65,.8)*flash;
 }
 `;
 function program(vs,fs){
   const p=gl.createProgram();
   for(const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const sh=gl.createShader(kind);gl.shaderSource(sh,head+code);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p,sh);gl.deleteShader(sh);
   }
   gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   const locs=new Map();
   const loc=n=>{if(!locs.has(n))locs.set(n,gl.getUniformLocation(p,n));return locs.get(n)};
   return {p,use(){gl.useProgram(p)}, f(n,x){gl.uniform1f(loc(n),x)},i(n,x){gl.uniform1i(loc(n),x)},v(n,x){gl.uniform3fv(loc(n),x)},v2(n,x,y){gl.uniform2f(loc(n),x,y)},v4(n,a){gl.uniform4fv(loc(n),a)}};
 }
 const screen=`out vec2 uv;void main(){vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=a;gl_Position=vec4(a*2.-1.,0.,1.);}`;
 const shadow=`
 uniform vec3 lightX,lightY,focus; uniform float extent;
 vec3 shadowSpace(vec3 p){p-=focus;return vec3(dot(p,lightX)/extent,dot(p,lightY)/extent,-dot(p,solar)/(extent*3.7));}
 `;
 const depth=program(view+shadow+`layout(location=0)in vec3 pos;void main(){gl_Position=vec4(shadowSpace(pos),1.);}`,`void main(){}`);
 const terrain=program(view+shadow+`
 layout(location=0)in vec3 pos;layout(location=1)in vec3 albedo;layout(location=2)in vec3 sunlight;
 out vec3 base,key,p,sCoord;
 void main(){vec3 q=project(pos);gl_Position=lens(q);p=pos;sCoord=shadowSpace(pos)*.5+.5;base=albedo*2.;key=sunlight*2.;}
 `,view+`
 in vec3 p,base,key,sCoord;
 uniform highp sampler2DShadow depthMap;
 uniform int numLights;
 uniform vec4 lamps[8];uniform vec3 radiance[8];
 out vec4 color;
 void main(){
  float occ=1.;
  if(all(lessThan(abs(sCoord.xy-.5),vec2(.498)))) {
    vec3 uv=sCoord-vec3(0.,0.,.00023);
    float s=texture(depthMap,uv);
    occ=.17+.83*s;
  }
  float z=length(p-eye);
  vec3 c=base+key*occ;
  if(z>94.){
   vec2 world=p.xz+originXZ;
   float pat=wave(world*.00000041)*.48+wave(world*.0000021)*.33+wave(world*.000011)*.22;
   pat+=wave(world*.000071)*.18*(1.-smoothstep(9000.,39000.,z));
   c*=1.+smoothstep(94.,680.,z)*pat;
  }
  if(z<108.){
   vec2 q=p.xz+vec2(.6,-.88)*p.y;
   float a=wave(q*.0127)+.6*wave(q*.082);
   c*=1.+.19*a*sat(1.5-.014*z);
   for(int i=0;i<8;i++){
    if(i>=numLights)break;
    vec3 diff=p-lamps[i].xyz;
    float s=dot(diff,diff)*lamps[i].w;
    c+=radiance[i]*max(1.-s,0.)*max(1.-s,0.)/(1.+7.*s);
   }
  }
  float a=exp(-z*fog*(1.+.29*sat((10.-p.y)*.083)));
  vec3 tint=mist*(.86+.14*sat(p.y*.023))+vec3(.47,.61,.81)*flash;
  if(scene==9.||scene==14.||scene==17.)tint=mist;
  color=vec4(tone(mix(tint,c*(1.+.35*flash),a)),1.);
 }
 `);
 const sky=program(screen,view+air+`
 in vec2 uv;out vec4 color;
 void main(){vec2 k=(uv*2.-1.)/focal;vec3 d=normalize(fw+rt*k.x+up*k.y);color=vec4(tone(sky(d)),1.);}`);
 const water=program(view+`out vec3 pos;void main(){
 vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);pos=vec3(eye.x+(a.x-.5)*waterSpan,sea,eye.z+(a.y-.5)*waterSpan);gl_Position=lens(project(pos));}`,view+air+`
 in vec3 pos;uniform sampler2D reflected;uniform vec2 res;
 out vec4 color;
 void main(){
  vec2 p=pos.xz;float m=wave(p*vec2(.021,.054)+t*vec2(.008,.027));
  float n=wave(p*vec2(.008,.016)+t*vec2(-.009,.007));
  float l=wave(p*.005+t*.004);
  float z=distance(pos,eye);vec3 d=normalize(pos-eye);
  float w=smoothstep(190.,2200.,z);
  m=mix(m,wave((p+originXZ)*vec2(.000002,.000007)+t*.00004)*.48,w);
  n=mix(n,wave((p+originXZ)*vec2(.0000004,.00000093)-t*.00002)*.82,w);
  l=mix(l,wave((p+originXZ)*vec2(.000003,.000009)+t*.00007)*.78,w);
  vec2 uv=gl_FragCoord.xy/res+vec2(n*.49+m*.23,m+n*.71+l*.64)*(.014+storm*.051)*min(1.,28./z);
  vec3 mir=texture(reflected,clamp(uv,.001,.999)).rgb;
  vec3 s=reflect(d,vec3(0,1,0));
  mir=mix(mir,sky(s),.12);
  vec3 c=mix(seaColor*(.88+.35*n+.21*l),mir,.3+.51*pow(sat(1.+d.y+.21*n),4.));
  float a=max(0.,1.-dot(solar,s));c+=glare*smoothstep(.15,.42,m+n*.43-a*(11.-8.*storm));
  c+=vec3(.46,.51,.59)*smoothstep(.57,.93,m*.6+n+l*.28)*(.32+storm*.38);
  if(scene==14.)c=vec3(1.8,.34,.022)+vec3(.142,.486,.039)*(m+n+.61);
  color=vec4(tone(mix(mist,c,exp(-z*fog*.46))),1.);
 }
 `);
 const sprite=program(view+`
 layout(location=0)in vec3 pos;layout(location=1)in vec3 light;layout(location=2)in vec2 param;layout(location=3)in int kind;
 out vec2 st;out vec4 col;flat out int mode;
 void main(){
  vec3 v=project(pos);float s=param.x;
  vec2 xy=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;st=xy;
  float fade=smoothstep(.27,1.6,v.z)*(1.-smoothstep(.53,1.23,s*focal.x*.5/max(v.z,.001)));
  v.xy+=xy*s;v.z=max(v.z*.72,v.z*.97-s*.23);
  gl_Position=lens(v);mode=kind;col=vec4(light/255.,param.y*fade);
 }`,`in vec2 st;in vec4 col;flat in int mode;out vec4 color;
 void main(){float d=dot(st,st);if(d>1.)discard;float a=col.a*(1.-d)*(1.-d);
  color=mode==0?vec4(col.rgb*a/(1.+10.*d),0.):vec4(col.rgb*a,a);}`);
 const effects=program(screen,view+`
  in vec2 uv;uniform sampler2D frame;uniform vec2 res;out vec4 color;
  void main(){
   vec2 texel=1./res;
   vec3 c=texture(frame,uv).rgb;
   vec3 bloom=vec3(0.);
   for(int i=1;i<=4;i++){
    vec2 delta=texel*float(i*i)*.92;
    vec3 a=texture(frame,uv+delta).rgb+texture(frame,uv-delta).rgb;
    delta.x*=-1.;
    a+=texture(frame,uv-delta).rgb+texture(frame,uv+delta).rgb;
    if(i==1)c=mix(c,a*.25,.166);
    bloom+=max(a*.25-.69,0.);
   }
   c+=bloom*.14;
   float sz=dot(fw,solar);
   if(sz>.22){
    vec2 sp=.5+vec2(dot(rt,solar),dot(up,solar))*.5*focal/sz;
    c+=glare*.095/(1.+36.*dot(sp-uv,sp-uv));
   }
   vec2 q=uv-.5;float graininess=fract(sin(dot(gl_FragCoord.xy,vec2(36.2,72.8)))*4238.22);
   color=vec4((c*1.067-.018)*(1.04-.6*dot(q,q))+vec3(.0,.005,.016)+(graininess-.5)*.013,1.);
  }`);
 const flakes=program(`
 uniform float t,mode,weight;uniform vec2 size;out vec4 col;
 float rnd(float v){return fract(sin(v*33.523)*2954.23);}
 void main(){
  float n=float(gl_VertexID);float a=rnd(n+12.),b=rnd(n+654.),v=rnd(n+421.),w=rnd(n+865.);
  float s=t*(.65+.55*w)/(.3+v);
  vec2 p=vec2(a,b)+vec2(sin(t*(.56+w)+n)*.015,0.);
  p+=s*(mode==1.?vec2(.08,-.136):mode==2.?vec2(-.128,-.63):vec2(.025,.077));
  gl_Position=vec4(fract(p)*2.-1.,0.,1.);
  gl_PointSize=max(1.,(mode==1.?1.32:mode==2.?9.:1.8)*size.x/(1100.*(.38+v)));
  vec3 c=mode<3.?vec3(.86,.91,1.):mode==3.?vec3(1.,.36,.06):mode==5.?vec3(.25,.81,1.):vec3(1.,.88,.41);
  col=vec4(c,(.46+.31*cos(t*(1.+w)+n))*(mode==2.?.42:1.));
 }`,`uniform float mode;in vec4 col;out vec4 c;
 void main(){vec2 p=gl_PointCoord-.5;
 float a=mode==2.?max(0.,1.-abs(p.x+p.y*.145)*13.):max(0.,1.-4.*dot(p,p));
 c=vec4(col.rgb*a*col.a,a*col.a);}`);
 function tex(unit,texture){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture)}
 function filter(wrap){
  for(const n of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,gl.LINEAR);
  for(const n of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,n,wrap);
 }
 const noise=gl.createTexture(),grain=new Uint8Array(512*512);
 let seed=137;for(let i=0;i<grain.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;grain[i]=seed>>>24}
 tex(0,noise);filter(gl.REPEAT);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,512,512,0,gl.RED,gl.UNSIGNED_BYTE,grain);
 function target(unit,shadow=false){
  let texId=gl.createTexture(),fb=gl.createFramebuffer(),rb=gl.createRenderbuffer(),width=0,height=0;
  return (w,h)=>{
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);
   if(w===width&&h===height)return;
   width=w;height=h;tex(unit,texId);filter(gl.CLAMP_TO_EDGE);
   if(shadow){
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texId,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
   }else{
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texId,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer');
  };
 }
 const depthBuffer=target(1,true),refBuffer=target(2),frame=target(3);
 const mesh=gl.createBuffer(),sprites=gl.createBuffer(),basis=gl.createVertexArray(),spriteVao=gl.createVertexArray();
 gl.bindVertexArray(basis);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,24000000,gl.DYNAMIC_DRAW);
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,i?gl.UNSIGNED_BYTE:gl.FLOAT,!!i,20,[0,12,16][i])}
 gl.bindVertexArray(spriteVao);gl.bindBuffer(gl.ARRAY_BUFFER,sprites);
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);
  if(i===3)gl.vertexAttribIPointer(i,1,gl.INT,36,32);
  else gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,36,i*12);
 }
 gl.bindVertexArray(null);
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const norm=a=>a.map(x=>x/Math.hypot(...a));
 let u,sceneId,base,Sun,Lx,Ly;
 function setup(prog){
  const p=prog;p.use();p.i('grain',0);p.v('solar',Sun);p.v('lightX',Lx);p.v('lightY',Ly);
  for(const [i,k] of ['mist','highSky','cloud','seaColor','glare'].entries())p.v(k,u.slice(3+3*i,6+3*i).map(v=>v/255));
  for(const [i,k] of ['fog','sea','storm','cover'].entries())p.f(k,u[18+i]);
  p.f('scene',sceneId);p.v2('originXZ',u[45],u[46]);
   p.v('focus',u.slice(37,40));p.f('extent',u[40]*.5);
   p.f('waterSpan',Math.max(5000,Math.min(6600000,u[41]*5)));
 }
 return {gpu:true,load(info,id){
   u=info;sceneId=id;base=g.count();Sun=Array.from(u.slice(0,3));Lx=norm(cross([0,1,0],Sun));Ly=cross(Sun,Lx);
   gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Uint8Array(g.memory.buffer,g.vertices(),base*20));
   for(const p of [depth,terrain,water,sky,effects,sprite])setup(p);
   const d=u[40]>520?512:1536;depthBuffer(d,d);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);depth.use();
   gl.bindVertexArray(basis);gl.drawArrays(gl.TRIANGLES,0,base);gl.bindVertexArray(null);
   terrain.use();terrain.i('depthMap',1);
   water.use();water.i('reflected',2);
   effects.use();effects.i('frame',3);
   refBuffer(2,2);
  },frame(cam,time,scale,animated){
   const w=canvas.width,h=canvas.height,[x,y,z,a,b,r]=cam;
   const f=[sin(a)*cos(b),sin(b),cos(a)*cos(b)],right0=[cos(a),0,-sin(a)],up0=cross(f,right0);
   const right=right0.map((v,i)=>v*cos(r)+up0[i]*sin(r)),top=cross(f,right);
   const lampCount=Math.min(8,u[36]),loc=[],light=[];
   for(let i=0;i<lampCount;i++){
    const v=new Float32Array(g.memory.buffer,g.lightData()+i*28,7);
    loc.push(v[0],v[1],v[2],1/(v[6]*v[6]));light.push(v[3]/255,v[4]/255,v[5]/255);
   }
   terrain.use();terrain.i('numLights',lampCount);
   if(lampCount){terrain.v4('lamps[0]',loc);terrain.v('radiance[0]',light)}
   gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
   if(animated)gl.bufferSubData(gl.ARRAY_BUFFER,base*20,new Uint8Array(g.memory.buffer,g.vertices()+base*20,animated*20));
   const params=(p,ref=false)=>{
    const flip=v=>ref?[v[0],-v[1],v[2]]:v;
    p.use();p.f('clipNear',Math.max(.066,Math.min(86,(y-u[44])*.00092)));p.f('t',time);p.f('flash',u[34]);p.v2('focal',scale*2,scale*2*w/h);
    p.v('rt',flip(right));p.v('up',flip(top));p.v('fw',flip(f));p.v('eye',[x,ref?2*u[19]-y:y,z]);
   };
   function paint(ref){
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);params(sky,ref);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);params(terrain,ref);gl.bindVertexArray(basis);
    gl.drawArrays(gl.TRIANGLES,0,base+animated);gl.bindVertexArray(null);
   }
   const wet=u[19]!==-5000&&y>u[19];
   if(wet&&sceneId!==14){refBuffer(w>>1,h>>1);paint(true)}
   frame(w,h);paint(false);
   if(wet){params(water);water.v2('res',w,h);gl.drawArrays(gl.TRIANGLES,0,3)}
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   if(u[35]){
    params(sprite);gl.bindVertexArray(spriteVao);gl.bindBuffer(gl.ARRAY_BUFFER,sprites);
    gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(g.memory.buffer,g.particles(),u[35]*36),gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLES,0,3,u[35]);gl.bindVertexArray(null);
   }
   gl.disable(gl.DEPTH_TEST);
   if(u[24]){
    flakes.use();flakes.f('t',time);flakes.f('mode',u[24]);flakes.v2('size',w,h);
    gl.drawArrays(gl.POINTS,0,Math.floor((u[24]<3?3000:520)*u[25]));
   }
   gl.depthMask(true);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
   params(effects);effects.v2('res',w,h);gl.drawArrays(gl.TRIANGLES,0,3);
  }};
}
