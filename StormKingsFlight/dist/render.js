'use strict';
// The coordinates are shared by the camera spline, free flight and both renderers.
// A vertex is 20 bytes: position, albedo with a material tag, then glow and wind sway.
// Nothing is lit in advance. The clock in the engine moves the sun, and each frame is shaded from it.
function software(canvas,g) {
 const ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
 let image,buffer,lit;
 return {gpu:false,tier:'cpu',hdr:false,load(){g.softwareInit();lit=null},frame(cam,time,scale) {
  const u=new Float32Array(g.memory.buffer,g.worldInfo(),3);
  // The shadow map is drawn for one sun. Redo it when the sun has moved a few degrees.
  if(lit&&lit[0]*u[0]+lit[1]*u[1]+lit[2]*u[2]<.9986)g.softwareInit();
  if(!lit||lit[0]*u[0]+lit[1]*u[1]+lit[2]*u[2]<.9986)lit=Array.from(u);
  const w=canvas.width,h=canvas.height;
  const p=g.draw(w,h,w*scale,...cam,time);
  if (!p) throw Error("Слишком большой кадр");
  if (!image || image.width!==w || image.height!==h || buffer!==g.memory.buffer){
   buffer=g.memory.buffer; image=new ImageData(new Uint8ClampedArray(buffer,p,4*w*h),w,h);
  }
  ctx.putImageData(image,0,0);
 }};
}
// tier: 'low' keeps one 8-bit target, 'mid' adds HDR, bloom, light shafts and shore foam,
// 'high' also redraws shadows every frame with the creatures in them and smooths edges.
function graphics(gl,g,tier='mid'){
 const {sin,cos}=Math, canvas=gl.canvas;
 const float=tier!=='low'&&!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
 const rich=tier!=='low',best=tier==='high';
 const head='#version 300 es\nprecision highp float;\nprecision highp int;\n#define HDR '+(float?1:0)+'\n#define RICH '+(rich?1:0)+'\n';
 const view=`
 uniform vec3 eye,fw,rt,up;
 uniform vec2 focal,originXZ;
 uniform vec3 solar,sunAt,moonAt,mist,highSky,cloud,glare,seaColor,ambient,direct;
 uniform float sea,scene,flash,t,cover,fog,storm,clipNear,waterSpan,night,moon,aurora,rain,snowing,wind,cut;
 uniform sampler2D grain;
 float sat(float a){return clamp(a,0.,1.);}
 float wave(vec2 uv){return texture(grain,uv).r-.5;}
 // Smooth value noise from the same texture: one fetch, eased between texels.
 float soft(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return texture(grain,(i+f+.5)/512.).r-.5;}
 vec3 project(vec3 p){vec3 a=p-eye;return vec3(dot(a,rt),dot(a,up),dot(a,fw));}
 vec4 lens(vec3 p){return vec4(p.xy*focal,p.z*(1.+clipNear/4000000.)-clipNear*2.,p.z);}
 vec3 tone(vec3 c){
   return mix(c,1.-.0208/max(c-.71,vec3(.143)),step(.855,c));
 }
 #if HDR
 #define OUT(c) (c)
 #else
 #define OUT(c) tone(c)
 #endif
 // The cloud sheet hangs 1500 m up and is anchored to the world, so it drifts past as you fly
 // and throws its shadow on the ground below.
 vec2 drift(){return vec2(t*.2*wind,t*.07);}
 `;
 const air=`
 vec3 glow(vec3 d){
  vec3 at=sunAt.y>-.1?sunAt:moonAt;
  float b=max(0.,1.-dot(d,at));
  return glare*(.15/(14.*b+.24)+step(-.1,sunAt.y)*(.11/(220.*b+.09)+1.35*(1.-smoothstep(.00048,.00068,b))));
 }
 vec3 dome(vec3 d){
  // The horizon is warm toward the light and cooler away from it.
  vec3 at=sunAt.y>-.1?sunAt:moonAt;
  float toward=.5+.5*dot(normalize(d.xz+1e-5),normalize(at.xz+1e-5));
  vec3 rim=mix(mist*vec3(.72,.82,.96),mist,max(toward*toward,night));
  return mix(rim,highSky,1.-exp(-3.4*max(.014,d.y)));
 }
 vec3 sky(vec3 d){
  float v=max(.014,d.y);
  vec3 c=dome(d);
  vec2 p=(d.xz/(v+.05)+(eye.xz+originXZ)/1500.)*5.+drift();
  float n=0.,k=.52;vec2 q=p;
  for(int i=0;i<5;i++){n+=k*soft(q);q=q*2.07+vec2(17.3,9.1);k*=.52;}
  float a=smoothstep(.04,.3,n+cover*1.3)*smoothstep(0.,.185,v);
  vec3 at=sunAt.y>-.1?sunAt:moonAt;
  float b=max(0.,1.-dot(d,at));
  if(night>.02&&a<.98){
   // Stars: one per cell of the sky, a few of them bright. They twinkle and fade under cloud.
   vec3 s=d*95.,id=floor(s);
   float h=fract(sin(dot(id,vec3(12.99,78.23,37.72)))*43758.55);
   vec3 off=vec3(fract(h*17.3),fract(h*91.7),fract(h*53.1))-.5;
   float star=step(.962,h)*smoothstep(.13,0.,length(fract(s)-.5-off*.55));
   star*=.6+.4*sin(t*(1.5+h*5.)+h*40.);
   c+=mix(vec3(1.,.86,.7),vec3(.75,.86,1.),fract(h*7.3))*star*night*(1.-a)*smoothstep(-.02,.2,d.y)*(.5+2.2*fract(h*3.7));
   // The band of the galaxy as a faint mottled glow.
   float band=exp(-pow(dot(d,normalize(vec3(.42,.3,-.86)))*3.4,2.));
   c+=vec3(.045,.05,.075)*band*(.6+soft(d.xz*9.+d.y*5.))*night*(1.-a);
  }
  if(aurora>.01&&d.y>.02){
   // Curtains hang in the northern sky and fold slowly.
   float az=atan(d.x,d.z);vec3 veil=vec3(0.);
   for(int i=0;i<3;i++){
    float fi=float(i);
    float hem=.12+.075*fi+.07*soft(vec2(az*3.+fi*7.+t*.015,fi*3.1));
    float x=d.y-hem;
    float fold=soft(vec2(az*24.+fi*13.+t*.05,fi))+.5*soft(vec2(az*61.-t*.11,fi+4.));
    veil+=mix(vec3(.1,.95,.5),vec3(.5,.2,.85),sat(x*4.))*smoothstep(0.,.018,x)*exp(-x*(7.-fi))*(.3+.95*sat(.5+fold*1.7));
   }
   c+=veil*smoothstep(-.25,.6,cos(az))*aurora*(1.-a*.6)*.6;
  }
  float md=dot(d,moonAt);
  if(md>.985&&d.y>-.03&&scene!=16.){
   // Selune, drawn with the phase the sun gives her, and her Tears trailing behind.
   vec3 mx=normalize(cross(moonAt,vec3(0,1,0))),my=cross(mx,moonAt);
   vec2 m=vec2(dot(d,mx),dot(d,my))/.045;
   float r=length(m);
   if(r<1.){
    vec3 nrm=vec3(m,sqrt(1.-r*r));
    vec3 sl=normalize(vec3(dot(sunAt,mx),dot(sunAt,my),-dot(sunAt,moonAt)));
    float ph=smoothstep(-.05,.2,dot(nrm,sl));
    float mare=.84+.34*soft(m*2.3+7.)+.22*soft(m*5.7);
    vec3 disc=vec3(.95,.96,1.)*mare*(.05+.95*ph)*(.4+.42*night);
    c=mix(c,max(c,disc),smoothstep(1.,.92,r)*(1.-a*.9));
   }else for(int i=1;i<7;i++){
    vec2 tear=vec2(-1.25-.34*float(i),.18*sin(float(i)*2.1));
    c+=vec3(.8,.86,1.)*smoothstep(.075,0.,length(m-tear))*(.25+.75*night)*(1.-a)*.9;
   }
  }
  // Light through the cloud: compare its thickness toward the light.
  vec2 lean=normalize(at.xz+1e-4)*.42;float n2=0.;k=.52;q=p+lean;
  for(int i=0;i<3;i++){n2+=k*soft(q);q=q*2.07+vec2(17.3,9.1);k*=.52;}
  vec3 puff=cloud*(1.1-n*.7)*mix(.62,1.06,sat(.5+(n*.85-n2)*2.4));
  puff+=glare*.5*pow(sat(1.-b*1.7),6.)*(1.-sat(n*2.2+.45));
  c=mix(c,puff,a);
  c+=glow(d)*(1.-a*.68);
  if(scene==16.)c=mix(vec3(.024,.38,.49),vec3(.26,.81,.82),smoothstep(.06,.95,v))+n*.25;
  if(scene==17.)c+=vec3(.02,.24,.29)*sat(.2+1.35*soft(p*.5));
  if(scene==2.||scene==15.) c=mix(c,mist*.92+vec3(.04,.07,.12)*soft(p),smoothstep(.04,.5,-d.y));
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
 layout(location=0)in vec3 pos;layout(location=1)in vec4 paint;layout(location=2)in vec4 extra;
 out vec3 p,sCoord;flat out vec4 tint;flat out vec2 aux;
 void main(){
  vec3 w=pos;
  if(extra.g>0.){
   // Wind in leaves and grass. The offset depends only on where the vertex is, so shared edges stay shut.
   float ph=t*1.6+pos.x*.31+pos.z*.27;
   w.xz+=extra.g*wind*.11*vec2(sin(ph)+.5*sin(ph*2.3+1.7),cos(ph*.8)+.4*sin(ph*1.9));
  }
  gl_Position=lens(project(w));p=w;sCoord=shadowSpace(pos)*.5+.5;tint=paint;aux=extra.rg;
 }
 `,view+`
 in vec3 p,sCoord;flat in vec4 tint;flat in vec2 aux;
 uniform highp sampler2DShadow depthMap;
 uniform int numLights;
 uniform vec4 lamps[8];uniform vec3 radiance[8];
 out vec4 color;
 float shade(float nl){
  if(any(greaterThan(abs(sCoord.xy-.5),vec2(.497))))return 1.;
  vec3 uv=sCoord-vec3(0.,0.,.00021+.0007*(1.-nl));
 #if RICH
  float e=1.25/float(textureSize(depthMap,0).x);
  return .25*(texture(depthMap,uv+vec3(-e,-e*.4,0.))+texture(depthMap,uv+vec3(e*.4,-e,0.))
   +texture(depthMap,uv+vec3(e,e*.4,0.))+texture(depthMap,uv+vec3(-e*.4,e,0.)));
 #else
  return texture(depthMap,uv);
 #endif
 }
 float overcast(){
  if(scene==9.||scene==14.||scene==16.)return 1.;
  vec2 c=(p.xz+originXZ+solar.xz/max(solar.y,.2)*(1500.-p.y))/300.+drift();
  float n=soft(c)*.52+soft(c*2.07+vec2(17.3,9.1))*.27+soft(c*4.28+vec2(53.1,27.9))*.14;
  return 1.-.62*smoothstep(.04,.3,n+cover*1.3);
 }
 void main(){
  if(p.y<cut)discard;
  vec3 n=normalize(cross(dFdx(p),dFdy(p))),e=eye-p;
  float z=length(e);e/=z;
  if(dot(n,e)<0.)n=-n;
  int m=int(tint.a*255.+.5);
  vec3 a=tint.rgb*2.,c;
  if(aux.x>.5){
   c=a;
   if(m==5){
    // Windows: dark glass by day, most of them lit after dusk.
    float lit=smoothstep(.08,-.08,soft(vec2(p.x+p.z*1.7,p.y*1.3-p.z)*.37)+.5-(.1+.82*night));
    c=mix(vec3(.07,.09,.13)+highSky*.1,a*(.5+.72*night),lit);
   }else if(m==7)c=mix(vec3(.17,.16,.14),a*1.12,smoothstep(.2,.6,night));
  }else{
   if(m==1&&z>94.){
    vec2 world=p.xz+originXZ;
    float pat=wave(world*.00000041)*.48+wave(world*.0000021)*.33+wave(world*.000011)*.22;
    pat+=wave(world*.000071)*.18*(1.-smoothstep(9000.,39000.,z));
    a*=1.+smoothstep(94.,680.,z)*pat;
   }
   if(z<108.){
    vec2 q=p.xz+vec2(.6,-.88)*p.y;
    a*=1.+.19*(wave(q*.0127)+.6*wave(q*.082))*sat(1.5-.014*z);
   }
   float nl=max(dot(n,solar),0.),s=shade(nl),sun=nl*(.17+.83*s)*overcast();
   vec3 light=ambient*(.68+.32*abs(n.y))+direct*sun;
   if(m==2)light+=direct*.2*max(-dot(n,solar),0.)*s;
   if(m==9)light=(ambient*1.12+direct*(.32+.68*nl)*(.45+.55*s))*.8;
   c=a*light;
   if(m==8&&z<9000.){
    // Rivers and shallows are painted ground. Give them moving glints and a little sky.
    vec2 w=(p.xz+originXZ)*.21;
    float r=soft(w+vec2(t*.7,t*.25))+.6*soft(w*2.3-vec2(t*.5,t*.9));
    float fr=pow(1.-max(dot(n,e),0.),4.);
    c=mix(c,(mist*.55+highSky*.45)*.86,sat(.16+fr*.66));
    c+=glare*smoothstep(.36,.6,r+.2*fr)*.42*(1.-smoothstep(1500.,9000.,z));
   }
   c=mix(c,c*.7+mist*.07,rain*sat(n.y*2.-.6)*.8);
   c=mix(c,vec3(.8,.84,.9)*light,snowing*.55*sat(n.y*3.-1.9));
   if(z<108.){
    for(int i=0;i<8;i++){
     if(i>=numLights)break;
     vec3 diff=lamps[i].xyz-p;
     float d=dot(diff,diff)*lamps[i].w;
     c+=a*radiance[i]*(.35+.65*max(dot(n,normalize(diff)),0.))*max(1.-d,0.)*max(1.-d,0.)/(1.+7.*d)*1.6;
    }
   }
  }
  float f=exp(-z*fog*(1.+.29*sat((10.-p.y)*.083)));
  vec3 tintAir=mist*(.86+.14*sat(p.y*.023))+vec3(.47,.61,.81)*flash;
  if(scene==9.||scene==14.||scene==17.)tintAir=mist;
  else tintAir+=glare*.2*pow(max(dot(-e,sunAt.y>-.1?sunAt:moonAt),0.),6.);
  color=vec4(OUT(mix(tintAir,c*(1.+.35*flash),f)),1.);
 }
 `);
 const sky=program(screen,view+air+`
 in vec2 uv;out vec4 color;
 void main(){vec2 k=(uv*2.-1.)/focal;vec3 d=normalize(fw+rt*k.x+up*k.y);color=vec4(OUT(sky(d)),1.);}`);
 const water=program(view+`out vec3 pos;void main(){
 vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);pos=vec3(eye.x+(a.x-.5)*waterSpan,sea,eye.z+(a.y-.5)*waterSpan);gl_Position=lens(project(pos));}`,view+air+`
 in vec3 pos;uniform sampler2D reflected,below;uniform vec2 res;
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
  // The same three bands tilt the surface, so reflection, fresnel and glitter agree.
  float chop=(.5+storm*1.5)*min(1.,60./z+.25);
  vec3 N=normalize(vec3((n*.9+m*.55)*chop*.5,1.,(m*.9+l*.6)*chop*.5));
  vec2 uv=gl_FragCoord.xy/res+vec2(n*.49+m*.23,m+n*.71+l*.64)*(.014+storm*.051)*min(1.,28./z);
  vec3 mir=texture(reflected,clamp(uv,.001,.999)).rgb;
  vec3 s=reflect(d,N);s.y=abs(s.y);
  mir=mix(mir,dome(s),.12);
  float fres=.3+.51*pow(sat(1.+d.y+.21*n),4.);
  vec3 c=mix(seaColor*(.88+.35*n+.21*l),mir,fres);
  vec3 at=sunAt.y>-.1?sunAt:moonAt;
  float a=max(0.,1.-dot(at,s));c+=glare*smoothstep(.15,.42,m+n*.43-a*(11.-8.*storm));
  c+=glare*.7*pow(max(dot(s,at),0.),mix(520.,90.,storm));
  c+=(ambient+direct*.6)*.62*smoothstep(.57,.93,m*.6+n+l*.28)*(.32+storm*.38);
 #if RICH
  // Surf where the bed is close under the surface, and a paler shelf beside it.
  float ndc=texture(below,gl_FragCoord.xy/res).r*2.-1.;
  float bed=2.*clipNear/((1.+clipNear/4000000.)-ndc);
  float deep=(bed-dot(pos-eye,fw))/max(dot(d,fw),.05)*max(-d.y,.03);
  float lace=soft(p*.19+t*vec2(.4,.15))+.6*soft(p*.52-t*vec2(.2,.45));
  float surf=smoothstep(.9,0.,deep-lace*.9-.25*sin(t*.7+p.x*.05))*step(0.,deep)*(.45+storm);
  c=mix(c,c*1.3+seaColor*.5,smoothstep(7.,0.,deep)*.4*step(0.,deep));
  c=mix(c,(ambient+direct*.7)*vec3(.86,.9,.93),surf*.8*smoothstep(4000.,600.,z));
 #endif
  if(scene==14.)c=vec3(1.8,.34,.022)+vec3(.142,.486,.039)*(m+n+.61);
  color=vec4(OUT(mix(mist,c,exp(-z*fog*.46))),1.);
 }
 `);
 const sprite=program(view+`
 layout(location=0)in vec3 pos;layout(location=1)in vec3 light;layout(location=2)in vec2 param;layout(location=3)in int kind;
 out vec2 st;out vec4 col;flat out int mode;
 void main(){
  vec3 v=project(pos);float s=param.x;
  vec2 xy=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;st=xy;
  float fade=smoothstep(.27,1.6,v.z)*(1.-smoothstep(.53,1.23,s*focal.x*.5/max(v.z,.001)));
  if(kind==2)fade*=night;
  // Smoke, spray and mist are matter, not light: they dim with the day.
  vec3 lit=kind==1?min(ambient*1.25+direct*.6,vec3(1.)):vec3(1.);
  v.xy+=xy*s;v.z=max(v.z*.72,v.z*.97-s*.23);
  gl_Position=lens(v);mode=kind;col=vec4(light/255.*lit,param.y*fade);
 }`,`in vec2 st;in vec4 col;flat in int mode;out vec4 color;
 void main(){float d=dot(st,st);if(d>1.)discard;float a=col.a*(1.-d)*(1.-d);
  color=mode!=1?vec4(col.rgb*a/(1.+10.*d),0.):vec4(col.rgb*a,a);}`);
 const flakes=program(`
 uniform float t,mode,weight,wind;uniform vec2 size;out vec4 col;
 float rnd(float v){return fract(sin(v*33.523)*2954.23);}
 void main(){
  float n=float(gl_VertexID);float a=rnd(n+12.),b=rnd(n+654.),v=rnd(n+421.),w=rnd(n+865.);
  float s=t*(.65+.55*w)/(.3+v);
  vec2 p=vec2(a,b)+vec2(sin(t*(.56+w)+n)*.015,0.);
  p+=s*(mode==1.?vec2(.08*wind,-.136):mode==2.?vec2(-.128*wind,-.63):vec2(.025,.077));
  gl_Position=vec4(fract(p)*2.-1.,0.,1.);
  gl_PointSize=max(1.,(mode==1.?1.32:mode==2.?9.:1.8)*size.x/(1100.*(.38+v)));
  vec3 c=mode<3.?vec3(.86,.91,1.):mode==3.?vec3(1.,.36,.06):mode==5.?vec3(.25,.81,1.):vec3(1.,.88,.41);
  col=vec4(c*weight,(.46+.31*cos(t*(1.+w)+n))*(mode==2.?.42:1.));
 }`,`uniform float mode;in vec4 col;out vec4 c;
 void main(){vec2 p=gl_PointCoord-.5;
 float a=mode==2.?max(0.,1.-abs(p.x+p.y*.145)*13.):max(0.,1.-4.*dot(p,p));
 c=vec4(col.rgb*a*col.a,a*col.a);}`);
 // Post: a bloom pyramid kept at half range in 8 bits, light shafts marched toward the sun, then one grade.
 const bright=program(screen,`in vec2 uv;uniform sampler2D frame;uniform vec2 px;uniform float knee;out vec4 color;
  void main(){
   vec3 c=.25*(texture(frame,uv+px*vec2(-1,-1)).rgb+texture(frame,uv+px*vec2(1,-1)).rgb+texture(frame,uv+px*vec2(-1,1)).rgb+texture(frame,uv+px).rgb);
   c*=smoothstep(knee,knee*1.5,max(c.r,max(c.g,c.b)));
   color=vec4(min(c*.5,1.),1.);
  }`);
 const shrink=program(screen,`in vec2 uv;uniform sampler2D frame;uniform vec2 px;uniform float gain;out vec4 color;
  void main(){color=vec4(.25*gain*(texture(frame,uv+px*vec2(-1,-1)).rgb+texture(frame,uv+px*vec2(1,-1)).rgb+texture(frame,uv+px*vec2(-1,1)).rgb+texture(frame,uv+px).rgb),1.);}`);
 const shafts=program(screen,`in vec2 uv;uniform sampler2D depths;uniform vec2 sunUV,res;out vec4 color;
  void main(){
   vec2 stride=(sunUV-uv)/14.*.92,q=uv+stride*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
   float acc=0.,w=1.;
   for(int i=0;i<14;i++){
    vec2 k=(q-sunUV)*vec2(res.x/res.y,1.);
    acc+=step(.9999995,texture(depths,q).r)*w/(1.+dot(k,k)*22.);
    w*=.93;q+=stride;
   }
   color=vec4(vec3(acc/14.),1.);
  }`);
 const effects=program(screen,view+`
  in vec2 uv;uniform sampler2D frame,bloom,rays;uniform vec2 res;uniform float expose,bloomK,raysK,keepLuma;out vec4 color;
  void main(){
   vec2 texel=1./res;
   vec3 c=texture(frame,uv).rgb;
  #if RICH
   c+=texture(bloom,uv).rgb*2.*bloomK;
   c+=glare*texture(rays,uv).r*raysK;
  #else
   vec3 halo=vec3(0.);
   for(int i=1;i<=4;i++){
    vec2 delta=texel*float(i*i)*.92;
    vec3 a=texture(frame,uv+delta).rgb+texture(frame,uv-delta).rgb;
    delta.x*=-1.;
    a+=texture(frame,uv-delta).rgb+texture(frame,uv+delta).rgb;
    if(i==1)c=mix(c,a*.25,.166);
    halo+=max(a*.25-.69,0.);
   }
   c+=halo*.14;
  #endif
   vec3 at=sunAt.y>-.1?sunAt:moonAt;
   float sz=dot(fw,at);
   if(sz>.22){
    vec2 sp=.5+vec2(dot(rt,at),dot(up,at))*.5*focal/sz;
    c+=glare*.095/(1.+36.*dot(sp-uv,sp-uv));
   }
   c*=expose;
  #if HDR
   c=tone(c);
  #endif
   vec2 q=uv-.5;float graininess=fract(sin(dot(gl_FragCoord.xy,vec2(36.2,72.8)))*4238.22);
   c=(c*1.067-.018)*(1.04-.6*dot(q,q))+vec3(.0,.005,.016)+(graininess-.5)*.013;
   color=vec4(c,1.);
  }`);
 const smooth=program(screen,`in vec2 uv;uniform sampler2D frame;uniform vec2 px;out vec4 color;
  void main(){
   vec3 L=vec3(.299,.587,.114),m=texture(frame,uv).rgb;
   float nw=dot(texture(frame,uv+px*vec2(-1,-1)).rgb,L),ne=dot(texture(frame,uv+px*vec2(1,-1)).rgb,L);
   float sw=dot(texture(frame,uv+px*vec2(-1,1)).rgb,L),se=dot(texture(frame,uv+px).rgb,L),lm=dot(m,L);
   float lo=min(lm,min(min(nw,ne),min(sw,se))),hi=max(lm,max(max(nw,ne),max(sw,se)));
   vec2 dir=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));
   dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max((nw+ne+sw+se)*.03125,.0078125)),-8.,8.)*px;
   vec3 a=.5*(texture(frame,uv+dir*(1./3.-.5)).rgb+texture(frame,uv+dir*(2./3.-.5)).rgb);
   vec3 b=a*.5+.25*(texture(frame,uv-dir*.5).rgb+texture(frame,uv+dir*.5).rgb);
   float lb=dot(b,L);
   color=vec4(lb<lo||lb>hi?a:b,1.);
  }`);
 function tex(unit,texture){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture)}
 function filter(wrap,mode=gl.LINEAR){
  for(const n of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,mode);
  for(const n of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,n,wrap);
 }
 const noise=gl.createTexture(),grain=new Uint8Array(512*512);
 let seed=137;for(let i=0;i<grain.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;grain[i]=seed>>>24}
 tex(0,noise);filter(gl.REPEAT);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,512,512,0,gl.RED,gl.UNSIGNED_BYTE,grain);
 // kind: 'shadow' is a comparison depth map, 'depth' a plain one to read back,
 // 'scene' is colour with a depth texture, 'plain' is colour with or without a depth buffer.
 function target(kind,wide=false,deep=true){
  let colour=gl.createTexture(),far=gl.createTexture(),fb=gl.createFramebuffer(),rb=gl.createRenderbuffer(),width=0,height=0;
  const self={colour,far,fb,get w(){return width},get h(){return height},bind(w,h){
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);
   if(w===width&&h===height)return self;
   width=w;height=h;
   const depthTex=()=>{
    tex(15,far);filter(gl.CLAMP_TO_EDGE,kind==='shadow'?gl.LINEAR:gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    if(kind==='shadow')gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,far,0);
   };
   if(kind==='shadow'||kind==='depth'){depthTex();gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
   else{
    tex(15,colour);filter(gl.CLAMP_TO_EDGE);
    if(wide)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,colour,0);
    if(kind==='scene')depthTex();
    else if(deep){
     gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
    }
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer '+kind);
   return self;
  }};
  return self;
 }
 const depthBuffer=target('shadow'),refBuffer=target('plain'),frame=target('scene',float);
 const bedBuffer=rich?target('depth'):null,rayBuffer=rich?target('plain',false,false):null,flat=best?target('plain',false,false):null;
 const pyramid=rich?Array.from({length:best?5:4},()=>target('plain',false,false)):[];
 // Allocate the targets once now. A device that cannot render to them fails here, where the caller can step down a level.
 frame.bind(16,16);if(rich)bedBuffer.bind(16,16);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const mesh=gl.createBuffer(),sprites=gl.createBuffer(),basis=gl.createVertexArray(),spriteVao=gl.createVertexArray();
 gl.bindVertexArray(basis);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,24000000,gl.DYNAMIC_DRAW);
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i?4:3,i?gl.UNSIGNED_BYTE:gl.FLOAT,!!i,20,[0,12,16][i])}
 gl.bindVertexArray(spriteVao);gl.bindBuffer(gl.ARRAY_BUFFER,sprites);
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);
  if(i===3)gl.vertexAttribIPointer(i,1,gl.INT,36,32);
  else gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,36,i*12);
 }
 gl.bindVertexArray(null);
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const norm=a=>a.map(x=>x/Math.hypot(...a));
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 let u,sceneId,base,Sun,Lx,Ly,stale=true,drawn=null,shadowSize=0;
 const colours=['mist','highSky','cloud','seaColor','glare'];
 // The clock rewrites the palette every frame, so every program is told again before it draws.
 function setup(p,env){
  p.use();p.i('grain',0);p.v('solar',Sun);p.v('lightX',Lx);p.v('lightY',Ly);
  for(const [i,k] of colours.entries())p.v(k,[u[3+3*i]/255,u[4+3*i]/255,u[5+3*i]/255]);
  p.f('fog',u[18]);p.f('sea',u[19]);p.f('storm',u[20]);p.f('cover',u[21]);
  p.v('ambient',[u[47],u[48],u[49]]);p.v('direct',[u[50],u[51],u[52]]);
  p.v('sunAt',[u[53],u[54],u[55]]);p.v('moonAt',[u[56],u[57],u[58]]);
  p.f('night',u[59]);p.f('moon',u[61]);p.f('aurora',u[62]);p.f('rain',u[63]);p.f('snowing',u[64]);
  p.f('wind',env.wind);p.f('scene',sceneId);p.v2('originXZ',u[45],u[46]);
  p.v('focus',[u[37],u[38],u[39]]);p.f('extent',u[40]*.5);
  p.f('waterSpan',Math.max(5000,Math.min(6600000,u[41]*5)));
 }
 function castShadows(env,count){
  const d=tier==='low'?1024:best?2048:1536;shadowSize=d;
  depthBuffer.bind(d,d);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);setup(depth,env);
  gl.bindVertexArray(basis);gl.drawArrays(gl.TRIANGLES,0,count);gl.bindVertexArray(null);
  stale=false;drawn=Sun.slice();
 }
 return {gpu:true,tier,hdr:float,load(info,id){
   u=info;sceneId=id;base=g.count();
   gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Uint8Array(g.memory.buffer,g.vertices(),base*20));
   stale=true;
  },frame(cam,time,scale,animated,env={wind:1,flash:0,expose:1}){
   const w=canvas.width,h=canvas.height,[x,y,z,a,b,r]=cam;
   const f=[sin(a)*cos(b),sin(b),cos(a)*cos(b)],right0=[cos(a),0,-sin(a)],up0=cross(f,right0);
   const right=right0.map((v,i)=>v*cos(r)+up0[i]*sin(r)),top=cross(f,right);
   Sun=[u[0],u[1],u[2]];Lx=norm(cross([0,1,0],Sun));Ly=cross(Sun,Lx);
   const flash=Math.max(u[34],env.flash||0);
   gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
   if(animated)gl.bufferSubData(gl.ARRAY_BUFFER,base*20,new Uint8Array(g.memory.buffer,g.vertices()+base*20,animated*20));
   if(stale||best||dot(Sun,drawn)<.99996)castShadows(env,best?base+animated:base);
   // The shader takes eight lamps. Hand it the nearest ones; street lamps only burn after dusk.
   const total=u[36],near=[];
   if(total){
    const all=new Float32Array(g.memory.buffer,g.lightData(),total*7);
    for(let i=0;i<total;i++){
     const o=i*7,k=all[o+6]<0?u[59]:1;if(k<.02)continue;
     near.push([(all[o]-x)**2+(all[o+1]-y)**2+(all[o+2]-z)**2,o,k]);
    }
    near.sort((p,q)=>p[0]-q[0]);near.length=Math.min(8,near.length);
    var loc=[],light=[];
    for(const [,o,k] of near){loc.push(all[o],all[o+1],all[o+2],1/(all[o+6]*all[o+6]));light.push(all[o+3]/255*k,all[o+4]/255*k,all[o+5]/255*k)}
   }
   const params=(p,ref=false)=>{
    const flip=v=>ref?[v[0],-v[1],v[2]]:v;
    setup(p,env);p.f('clipNear',Math.max(.066,Math.min(86,(y-u[44])*.00092)));p.f('t',time);p.f('flash',flash);p.v2('focal',scale*2,scale*2*w/h);
    p.v('rt',flip(right));p.v('up',flip(top));p.v('fw',flip(f));p.v('eye',[x,ref?2*u[19]-y:y,z]);
    p.f('cut',ref?u[19]-.15:-1e9);
   };
   function paint(ref){
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);params(sky,ref);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);params(terrain,ref);
    tex(1,depthBuffer.far);terrain.i('depthMap',1);terrain.i('numLights',near.length);
    if(near.length){terrain.v4('lamps[0]',loc);terrain.v('radiance[0]',light)}
    gl.bindVertexArray(basis);
    gl.drawArrays(gl.TRIANGLES,0,base+animated);gl.bindVertexArray(null);
   }
   const wet=u[19]!==-5000&&y>u[19];
   if(wet&&sceneId!==14){refBuffer.bind(w>>1,h>>1);paint(true)}
   frame.bind(w,h);paint(false);
   if(wet){
    if(rich){
     // Copy the depth of the land before the sea is laid over it, so the water can find the shore.
     bedBuffer.bind(w,h);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,frame.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,bedBuffer.fb);
     gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST);frame.bind(w,h);
     tex(5,bedBuffer.far);
    }
    params(water);tex(2,refBuffer.colour);water.i('reflected',2);water.i('below',5);water.v2('res',w,h);gl.drawArrays(gl.TRIANGLES,0,3);
   }
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   if(u[35]){
    params(sprite);gl.bindVertexArray(spriteVao);gl.bindBuffer(gl.ARRAY_BUFFER,sprites);
    gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(g.memory.buffer,g.particles(),u[35]*36),gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLES,0,3,u[35]);gl.bindVertexArray(null);
   }
   gl.disable(gl.DEPTH_TEST);
   if(u[24]){
    // Weather is drawn in screen space. By night it only catches what light there is.
    const dim=u[24]<3?Math.min(1,.28+u[47]+u[50]):1;
    flakes.use();flakes.f('t',time);flakes.f('mode',u[24]);flakes.f('weight',dim);flakes.f('wind',Math.min(2.4,env.wind));flakes.v2('size',w,h);
    gl.drawArrays(gl.POINTS,0,Math.floor((u[24]<3?3000:520)*Math.min(2.2,u[25])));
   }
   gl.depthMask(true);gl.disable(gl.BLEND);
   const at=u[54]>-.1?[u[53],u[54],u[55]]:[u[56],u[57],u[58]],ahead=dot(f,at);
   let shine=0;
   if(rich){
    let src=frame,sw=w,sh=h;
    for(const [i,level] of pyramid.entries()){
     const lw=Math.max(8,sw>>1),lh=Math.max(8,sh>>1),p=i?shrink:bright;
     level.bind(lw,lh);p.use();tex(3,src.colour);p.i('frame',3);p.v2('px',1/sw,1/sh);
     if(i)p.f('gain',1);else p.f('knee',float?.84:.7);
     gl.drawArrays(gl.TRIANGLES,0,3);src=level;sw=lw;sh=lh;
    }
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    for(let i=pyramid.length-1;i>0;i--){
     const small=pyramid[i],big=pyramid[i-1];
     big.bind(big.w,big.h);shrink.use();tex(3,small.colour);shrink.i('frame',3);shrink.v2('px',.5/small.w,.5/small.h);shrink.f('gain',.86);
     gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.disable(gl.BLEND);
    // Shafts only when the sun or the moon is in front of the camera and above the horizon.
    shine=Math.max(0,Math.min(1,(ahead-.05)/.3))*Math.max(0,Math.min(1,(at[1]+.03)/.12))*(sceneId===16||sceneId===9||sceneId===14?0:1);
    rayBuffer.bind(Math.max(8,w>>2),Math.max(8,h>>2));
    if(shine>0){
     shafts.use();tex(4,frame.far);shafts.i('depths',4);shafts.v2('res',w,h);
     shafts.v2('sunUV',.5+dot(right,at)*scale/ahead,.5+dot(top,at)*scale*w/h/ahead);
     gl.drawArrays(gl.TRIANGLES,0,3);
    }else{gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)}
   }
   if(best)flat.bind(w,h);else{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h)}
   params(effects);tex(3,frame.colour);effects.i('frame',3);effects.v2('res',w,h);effects.f('expose',env.expose||1);
   if(rich){tex(6,pyramid[0].colour);effects.i('bloom',6);tex(7,rayBuffer.colour);effects.i('rays',7);effects.f('bloomK',.5);effects.f('raysK',shine*.55)}
   gl.drawArrays(gl.TRIANGLES,0,3);
   if(best){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
    smooth.use();tex(3,flat.colour);smooth.i('frame',3);smooth.v2('px',1/w,1/h);gl.drawArrays(gl.TRIANGLES,0,3);
   }
  }};
}
