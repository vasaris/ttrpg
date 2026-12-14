// Procedural North • WebAssembly scene kernel, fixed capacity, no libc required.
#include "core.h"
const float pi=3.14159265f,tau=pi*2;
struct V{
 float x,y,z;
 V(float a=0):x(a),y(a),z(a){} V(float a,float b,float c):x(a),y(b),z(c){}
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 V operator*(float b)const{return {x*b,y*b,z*b};}
 V operator/(float b)const{return *this*(1/b);}
 V &operator+=(V b){return *this=*this+b;}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 float norm()const{return sqrtf(dot(*this));}
 V unit()const{return *this/(norm()+1e-9f);}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V rot(float a)const{return {cosf(a)*x+sinf(a)*z,y,cosf(a)*z-sinf(a)*x};}
};
const V X(1,0,0),Y(0,1,0),Z(0,0,1);
inline float sat(float x){return min(1.f,max(x,0.f));}
inline float sq(float x){return x*x;}
inline float ease(float t){t=sat(t);return t*t*(3-2*t);}
inline float sm(float a,float b,float x){return ease((x-a)/(b-a));}
template<class T> T mix(T x,T y,float t){return x+(y-x)*t;}
inline V rgb(int c){return V(c>>16,(c>>8)&255,c&255);}
inline V rad(float a,float r=1,float y=0){return {sinf(a)*r,y,cosf(a)*r};}
uint32_t seed=1;
inline unsigned rnd(){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return seed;}
inline float R(float a=0,float b=1){return a+(b-a)*((rnd()&0xffffff)*(1.f/16777216));}
float ns[512*512];
inline float noise(float x,float y){
 int i=floorf(x),j=floorf(y);x=ease(x-i);y=ease(y-j);
 int l=i&511,r=(i+1)&511,t=(j&511)<<9,b=((j+1)&511)<<9;
 return mix(mix(ns[t+l],ns[t+r],x),mix(ns[b+l],ns[b+r],x),y);
}
inline float fb(float x,float y){
 return noise(x,y)*.55+noise(x*2.24f+50,y*2.24f)*.26f+noise(x*4.77f,y*4.77f)*.13f+noise(x*11,y*11)*.06f;
}
inline V curve(V a,V b,V c,V d,float t){return mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t);}
struct Vertex { V p; unsigned int diffuse,key; };
Vertex geo[1200000];
int nv;
inline unsigned int compress(V c){
  return (unsigned int)(sat(c.x/510)*255+.5f) | ((unsigned int)(sat(c.y/510)*255+.5f)<<8) | ((unsigned int)(sat(c.z/510)*255+.5f)<<16);
}

int id;float T,t,dur,bank;
V cam,look,fw,rt,up,sun,amb,dir,haze,high,cloud,water,glare;
float fog,sea=-5000,storm=0,flash=0,glow=1,cover=.04f,tex=1,scat=1,shad=1,expGain=1;
struct Sprite{V p,c;float size,alpha;int type;};List<Sprite,5200> sprites;
void flare(V p,V c,float s,float a=.5,int type=0){sprites.push_back({p,c,s,a,type});}
float dusk=0; // 0 by day, 1 at night; lamps and windows follow it
// Named figures leave a tag above their heads. The page turns tags into labels.
struct Tag{V p;float id;};List<Tag,40> tags;
void tag(V p,int id){tags.push_back({p,float(id)});}
bool lady=false;
struct Lamp{V p,c;float r;};List<Lamp,256> lights;
void lamp(V p,V c,float r){lights.push_back({p,c,r});}
V fire(430,221,69),ice(117,323,401),wood=rgb(0x684634),dark=rgb(0x362430),stone=rgb(0xb4ac9f),gold=rgb(0xe9b658),white=rgb(0xefe7ce),red=rgb(0xb73626),slate=rgb(0x414460),black=rgb(0x202335),snow=rgb(0xf1fafc);
// Light is no longer baked. A vertex carries albedo, a material tag and wind sway;
// both renderers shade it from the face normal, so the sun can move without a rebuild.
// Materials: 0 solid, 1 ground, 2 foliage, 3 cloth, 4 creature, 5 window, 6 flame, 7 lamp, 8 water, 9 cloud.
// Only built things glow by colour alone. Bright wheat, snow and cloud are still lit by the sky.
int mat=0;float flex=0;
struct Mat{int m;float f;Mat(int a,float b=0):m(mat),f(flex){mat=a;flex=b;}~Mat(){mat=m;flex=f;}};
void tri(V a,V b,V c,V col,float emit=0){
 if(nv>1199996)return;
 bool lit=emit>0||((mat==0||mat>=5&&mat<=7)&&(col.x>275||col.y>275||col.z>275));
 if(emit>0)col=col*emit;
 unsigned u=compress(col)|unsigned(mat)<<24,v=(lit?255u:0u)|unsigned(sat(flex)*255)<<8;
 geo[nv++]={a,u,v};geo[nv++]={b,u,v};geo[nv++]={c,u,v};
}
// A solid can also say what it is made of, so the richest renderer can draw stone as stone and timber as timber:
// 1 plaster, 2 masonry, 3 timber, 4 clay tiles, 5 slates, 6 thatch, 7 rock, 8 metal, 9 snow, 10 plain.
// It sits in a spare byte of the key and nobody else reads it. None of this is done while triangles are laid down:
// the land is rebuilt under the camera many times a minute, and that loop has to cost what it always did.
// A builder that knows the stuff names it for everything solid laid down in its scope, when the scope closes.
struct Surf{int from,kind;Surf(int k):from(nv),kind(k){}~Surf(){
 if(kind)for(int i=from;i<nv;i++)if(!(geo[i].diffuse>>24)&&!(geo[i].key&0xff00ff))geo[i].key|=unsigned(kind)<<16;}};
inline int roofing(V c){return c.z>=c.x&&c.x>200?9:c.x>c.z*1.5f?4:5;}
unsigned madeOf(V c){
 float hi=max(c.x,max(c.y,c.z)),lo=min(c.x,min(c.y,c.z)),s=(hi-lo)/(hi+1);
 if(hi>222&&s<.17f)return c.z>=c.x?9:1;           // cold white is snow, warm white is limewash
 if(s<.2f||(c.z>=c.x&&s<.4f&&hi<130))return 2;      // grey and slate blue
 if(c.x>=c.y&&c.y>=c.z){
  if(hi<128)return 3;                                // dark and warm
  if(s<.48f)return 1;                                // light and warm: plaster, daub, sandstone
  if(c.x>200&&c.y>140)return 8;                      // gold
 }
 return hi<78?3:10;                                  // near-black trim reads as tarred wood
}
// The rest is told by its colour, and only when a renderer asks for it, over the vertices it is about to take.
EXPORT(dress) void dress(int from,int count){
 for(int i=from;i+2<from+count&&i+2<1200000;i+=3){
  unsigned c=geo[i].diffuse;
  if(c>>24||geo[i].key&0xff00ff)continue;
  unsigned k=madeOf(V((c&255)*2.f,(c>>8&255)*2.f,(c>>16&255)*2.f))<<16;
  geo[i].key|=k;geo[i+1].key|=k;geo[i+2].key|=k;
 }
}
void quad(V a,V b,V c,V d,V col,float e=0){tri(a,b,c,col,e);tri(a,c,d,col,e);}
void box(V p,V h,V col,float yaw=0){
 V a=X.rot(yaw)*h.x*.5f,b=Y*h.y*.5f,c=Z.rot(yaw)*h.z*.5f;
 for(float s:{-1.f,1.f}){V q=p+a*s;quad(q-b-c,q+b-c,q+b+c,q-b+c,col*(s<0?.91f:1.f));q=p+c*s;quad(q-a-b,q+a-b,q+a+b,q-a+b,col*(s>0?.91f:1.f));q=p+b*s;quad(q-a-c,q+a-c,q+a+c,q-a+c,col*(s<0?.55f:1.04f));}
}
void rod(V a,V b,float r,float r2,V col,int n=7,bool cap=true){
 V u=(b-a).unit(),v=u.cross(abs(u.y)>.97f?Z:Y).unit(),w=u.cross(v);
 V e=v;for(int i=1;i<=n;i++){float k=tau*i/n;V g=v*cosf(k)+w*sinf(k);
 tri(a+e*r,a+g*r,b+e*r2,col);if(r2>0)tri(a+g*r,b+g*r2,b+e*r2,col);
 if(cap){if(r2>0)tri(b,b+g*r2,b+e*r2,col*1.07f);tri(a,a+g*r,a+e*r,col*.68f);}
 e=g;}
}
void cyl(V a,float h,float r,float r2,V col,int n=10){rod(a,a+Y*h,r,r2,col,n);}
void line(V a,V b,float r,V col){rod(a,b,r,r,col,5,false);}
void orb(V p,V s,V col,int n=8,int m=5,float yaw=0,float rough=0){
 V v[36],w[36];for(int j=0;j<=m;j++){
 float b=pi*(float(j)/m-.5f);
 for(int i=0;i<n;i++){V q=rad(tau*(i+.42f*(j%2))/n,cosf(b),sinf(b))*s;
 w[i]=p+q.rot(yaw)*(rough&&j&&j!=m?R(1-rough,1+rough):1);}
 if(j)for(int i=0;i<n;i++){int k=(i+1)%n;V c=col*(.79f+.26f*j/m);
 if(j!=1)tri(v[i],v[k],w[k],c);if(j!=m)tri(v[i],w[k],w[i],c);}
 for(int i=0;i<n;i++)v[i]=w[i];}
}
void rock(V p,V s,V c,int n=6){Surf raw(7);orb(p,s,c,n,4,R(0,6),.26);}
void torus(V p,V a,V b,float r,float th,V col,int n=24){
 V v=p+a*r;for(int i=1;i<=n;i++){float u=tau*i/n;V w=p+(a*cosf(u)+b*sinf(u))*r;line(v,w,th,col);v=w;}
}

int fx=0;float mass=1;
// One bit per tour stop: whether its story scene is being played or the place is at peace.
unsigned saga=~0u;
inline bool staged(int i){return i>=0&&i<32&&(saga>>i&1);}
EXPORT(stage) void stage(unsigned bits){saga=bits;}
inline float pow4(float a){return sq(sq(a));}
void setup(){
 sea=-5000;storm=flash=0;glow=1;cover=.04f;tex=1;scat=shad=expGain=mass=1;fx=0;
 sun=V(-.53,.48,.79).unit();amb=V(.55,.6,.68);dir=V(.78,.64,.4);
 fog=.0078;glare=V(324,207,92);haze=rgb(0xefd0a1);high=rgb(0x376985);cloud=rgb(0xf9e5cb);water=V(16,73,87);
 switch(id){
 case 0:sun=V(-.22,.24,1).unit();fog=.014;fx=4;mass=.21;scat=1.7;break;
 case 1:sea=-2;cover=.19;high=rgb(0x384958);break;
 case 2:case 15:case 10:sun=V(-.76,.34,1).unit();high=V(32,91,157);haze=V(250,215,181);cloud=V(244,240,250);cover=-.071;fog=.0039f;break;
 case 3:case 8:case 13:case 6:{
 bool winter=id!=6;
 sun=V(.36,.41,.92).unit();haze=V(184,209,228);cloud=V(141,163,192);high=V(25,49,83);glare=V(207,226,248);
 amb=V(.53,.63,.74);dir=V(.56,.56,.55);water=V(17,57,82);fog=.0069;cover=.084;fx=winter?1:0;
 if(id==3){cover=.26;mass=.54;fog=.010;glare=V(248,179,134);haze=V(210,198,186);}
 if(id==8){mass=1.72;fog=.0096;high=V(20,46,76);}
 if(id==13){sea=0;mass=.27;cover=-.13;}
 if(id==6){sea=0;cover=-.08;dir=V(.96,.85,.61);cloud=V(248,241,222);}
 break;}
 case 4:fx=4;mass=.22;haze=V(251,209,143);sun=V(.34,.31,1).unit();fog=.0064;break;
 case 5:case 21:if(id==5&&!staged(5))break;sun=V(-.4,.29,1).unit();amb=V(.44,.36,.4);dir=V(.93,.47,.23);high=V(43,26,52);haze=V(218,106,64);cloud=V(100,53,61);cover=.1;glare=V(437,151,52);fx=3;mass=.47;fog=.0086f;break;
 case 7:sun=V(.36,.32,1).unit();amb=V(.33,.42,.53);dir=V(.68,.69,.34);haze=V(132,168,149);high=V(24,51,76);cloud=V(107,134,154);glare=V(242,209,103);fog=.012;fx=4;scat=2;break;
 case 9:case 14:case 16:case 17:{
 bool warm=id==14;amb=warm?V(.54,.23,.19):V(.24,.4,.59);dir=warm?V(.7,.21,.1):V(.16,.38,.55);
 sun=V(-.57,.48,-.66).unit();glare=0;high=V(6,11,34);haze=warm?V(101,32,21):id==16?V(11,121,154):V(28,68,101);
 cloud=V(26,37,63);fx=warm?3:id==16?5:4;mass=warm?1.56:.61f;fog=id==16?.023f:.014f;scat=0;shad=.69;glow=1.38;cover=-.1;
 if(warm||id==17)sea=0;
 if(id==17){water=V(6,17,41);amb=V(.31,.35,.54);fog=.0093;mass=.18;}
 break;}
 case 11:sea=0;cover=.14;cloud=V(177,168,140);haze=V(182,174,147);amb=V(.51,.55,.63);break;
 case 12:case 20:glare=V(302,195,104);high=V(47,78,113);haze=V(249,180,110);cover=-.17;fog=.0054f;fx=4;mass=.24f;if(id==12)sea=-.5;break;
 case 18:case 19:sea=0;sun=V(-.75,.52,.71).unit();amb=V(.34,.4,.56);dir=V(.35,.4,.48);haze=V(98,120,149);high=V(13,19,44);cloud=V(62,63,84);cover=.3;glare=V(58,84,110);fog=.012;water=V(9,25,52);fx=2;mass=.59f;storm=1;break;
 }
}
// Each palette above is a place at its best hour. The clock keeps a copy of it
// and derives dawn, dusk, night and weather from that copy for both renderers.
struct Look{V sun,amb,dir,haze,high,cloud,water,glare;float fog,cover,mass,storm;int fx;};
Look noon;float fixedLight=0,nightSet=0;V sunAt,moonAt;
void keep(){noon={sun,amb,dir,haze,high,cloud,water,glare,fog,cover,mass,storm,fx};}
inline V grey(V c){return V((c.x+c.y+c.z)*.3333f);}
float road(float z){return id==0?3*sinf(z*.076f)-1.7f*cosf(z*.14f):id==4?3*sinf(z*.056f):0;}
float land(float x,float z){
 float q=fabsf(x-road(z)),h=fb(x*.03f,z*.03f)*8+fb(.082f*x,.082f*z)*1.1f;
 if(id==8&&abs(x)<7.1)return 1+.6f*sinf(z*.15f)+x*x*.012f; if(id==8)return 1+sq(q*.102f)*.52f+(h*3+8)*sm(6,24,q)+h*.35f;
 if(id==12)return -2+(4+h*.7f)*sm(3,14,q)+sm(116,155,z)*(9+h*1.36);
 if(id==6||id==11||id==17)return -3+sm(6,id==6?50:22,q)*((id==6?50:id==11?6:4)+h*(id==6?3:.42f));
 if(id==20||id==21)return 2.2f*sinf(x*.071f+z*.13f+fb(x*.03f,z*.04f)*2)+1+abs(h)*1.64f;
 if(id==16)return h*.37f;
 if(id==1||id==5||id==3)return sm(34,68,q)*h;
 return h*sm(2.9f,13.f,q)*(id==4?.35f:.8f)+.08f*noise(x,z);
}
V ground(float x,float z){return {x,land(x,z),z};}
bool openWorld=false;
void mountains(int kind=0){
 if(openWorld)return;
 Surf raw(7);
 for(int k=0;k<3;k++){
 int n=194,m=14;
 V prev[211],now[211];float start=(id==6||id==12||id==20?194:110)+k*82;
 for(int j=0;j<=m;j++){
 float t=(float)j/m;
 for(int i=0;i<=n;i++){
 float a=tau*(i%n)/n;V v=rad(a);float q=fb(v.x*5+10*k,v.z*5);
 float h=powf(t,.83f)*(68+41*k+q*113+noise(v.x*16,v.z*16)*25)-19;
 V p=v*(start+76*t+q*19+fb(v.x*32+t*4,v.z*32)*26+R(-5,5))+Z*52+Y*(h+R(-4,4));
 if(kind==2)p.y=p.y*.63f-29;
 if(kind==3)p.y=p.y*.41f-3;
 now[i]=p;
 if(i&&j){
 V n=(prev[i]-prev[i-1]).cross(p-prev[i]).unit();
 bool frosty=kind==1||kind==2;
 V c=kind==3?rgb(0xa45634):kind==4?rgb(0x6a676a):rgb(0x565e69);
 if(kind==0&&h<24)c=rgb(0x3e564e);
 if(kind!=3&&kind!=4&&h>(frosty?6:58)+R(-10,15)&&abs(n.y)>.31f)c=snow;
 quad(prev[i-1],prev[i],p,now[i-1],c*R(.84,1.1));}
 }for(int i=0;i<=n;i++)prev[i]=now[i];
 }}
}
void floorland(V base,bool path=false){
 if(openWorld)return;
 for(int j=-49;j<(id==20?179:121);j++)for(int i=-72;i<72;i++){
 float g=1.6f,x=i*g,z=j*g;V a=ground(x,z),b=ground(x+g,z),c=ground(x+g,z+g),d=ground(x,z+g);
 if(id==8&&abs(x)<7){for(auto v:{&a,&b,&c,&d})v->y=1+.6f*sinf(v->z*.15f)+v->x*v->x*.012f;} V col=base*(.94f+.24f*noise(x*.066f,z*.066f)+R(-.04,.04));
 if(id==4)col=col*(.89f+.29f*abs(sinf(x*.94f)));
 if(path&&abs(x+.8f-road(z))<3.68f)col=rgb(0x9c7d54)*R(.84,1);
 quad(a,b,c,d,col);
 }
 if(path)for(int k=-1;k<=1;k+=2)for(int j=-5;j<230;j++){
 float z=j*.55f,x=road(z)+1.18f*k,u=road(z+.55f)+1.18f*k;
 quad(ground(x-.16f,z)+Y*.053f,ground(x+.16f,z)+Y*.053f,ground(u+.16f,z+.55f)+Y*.053f,ground(u-.16f,z+.55f)+Y*.053f,rgb(0x644739)*R(.91,1.31));}
}

void pine(V p,float h,bool frost=false,bool far=false){
 V col=rgb(0x224639)*R(.72,1.39);if(frost)col=rgb(0x345065);
 float r=h*R(.112,.18);
 rod(p-Y*.8f,p+Y*h*.87f,h*.022f,h*.009f,wood*.67f,5,false);
 int m=far?3:6,n=far?6:9;Mat leaf(2);
 for(int j=0;j<m;j++){
 float u=float(j)/m;flex=.3f+.7f*u;float w=(1-u*.62f)*r,base=h*(.175f+u*.653f);
 V tip=p+Y*(j==m-1?h:base+h*.284f);
 V a=p+rad(0,w,base);
 for(int i=1;i<=n;i++){
 V b=i==n?p+rad(0,w,base):p+rad(i*tau/n,w*R(.82,1.16),base+h*R(-.05,.044));
 V c=col*(.65f+u*.56f)*R(.76,1.21);
 tri(a,b,tip,c);
 if(!far){
 V v=mix(a,b,.5f)+Y*h*.13f,k=mix(a,b,.42f);
 V l=p+(k-p)*1.18f-Y*(base*.18f+h*.037f);
 tri(a,l,v,c*.9f);tri(v,l,b,c*.7f);
 if(frost)tri(mix(a,tip,.11f)+((a-p)*V(.037,0,.037)),mix(b,tip,.11f)+((b-p)*V(.037,0,.037)),tip+Y*h*.03f,snow*.87f);
 }
 a=b;
 }
 }
}
void oak(V p,float h,V c,int m=7){
 rod(p-Y,p+Y*h*.77f,h*.047f,h*.013f,wood,7);
 for(int j=0;j<m;j++){
 float a=j*2.4f;V q=p+rad(a,h*R(.16,.31),h*(.45f+.47f*j/m));
 rod(p+Y*h*(.29f+.32f*j/m),q,h*.021f,h*.009f,wood,5);
 {Mat leaf(2,.75f);rock(q,V(.235,.22,.245)*h,c*R(.81,1.27),6);}
 }}
void grass(int n,float w,float len,V col,float ht=1){
 Mat leaf(2,.9f);
 for(int i=0;i<n;i++){
 float z=R(-6,len),x=R(-w,w);if(w>0&&(id==0||id==4||id==5)&&abs(x-road(z))<3.12f)continue;
 V p=ground(x,z)-Y*.06f;float h=R(.15,.64)*ht;V c=col*R(.57,1.4);
 for(int j=0;j<3;j++){V q=p+rad(j*2.25f,h*.16f);V a=rad(j*1.2f,.096f);tri(q-a,q+a,q+Y*h+rad(j*2.25f,h*.44f),c);}
 }}
void grove(int n,float start,float w,bool frost=false){
 for(int i=0;i<n;i++){
 float z=R(-8,155),x=road(z)+(i%2?1:-1)*R(start,w);V p=ground(x,z);
 if(id==7&&z>35&&z<95&&abs(x)<32)continue;
 if(!frost&&i%6==0&&fabsf(x)<32)oak(p,R(5,12),i%4?rgb(0xbf6124):rgb(0xe6ac35),6);
 else pine(p,R(6,18),frost,abs(x)>25||z>100);
 }}
void fogroll(V p,float s,V c,int n,float alpha=.83){
 for(int i=0;i<n;i++){V q=p+V(R(-s,s),R(-.16,.16)*s,R(-.58,.58)*s);flare(q,c*R(.93,1.04),s*R(.33,.72),alpha,1);}
}
List<V,512> smokes;
void plume(V p,float size=1){
 for(int i=0;i<12;i++){float u=fmodf(i*.08333f+T*.146f,1.f);
 flare(p+V(u*u*4+.28f*sinf(8*u+T),u*6,sinf(u*6)*.41f)*size,(id==5?V(49,36,50):V(179,175,167)),(.61f+u*2.22f)*size,.37f*(1-u),1);}
}
void actor(V p,float yaw,float s,V cloak,float phase,int kind=0){
 Mat hide(4);
 V a=X.rot(yaw)*s,b=Y*s,d=Z.rot(yaw)*s;
 auto v=[&](float x,float y,float z){return p+a*x+b*y+d*z;};
 // 0 human, 1 frost giant, 2 fire giant, 3 stone statue, 4 goblin, 5 cloud giant, 6 storm giant,
 // 7 stone giant, 8 hill giant, 9 orc, 10 ogre, 11 dwarf, 12 elf, 13 yeti, 14 troll
 static const int skins[]={0xe7ab76,0x7199b5,0x664445,0x9d9189,0x91a14c,0xc7d6ec,0x9486c8,0x8a8d95,0xc0946a,0x71805c,0xb7a55c,0xdca27a,0xecc9a2,0xe6edf2,0x5f7d55};
 float step=sinf(phase),bounce=.036f*abs(step);V skin=rgb(skins[kind]);
 const bool big=kind!=0&&kind!=12;
 V cap=kind==1?snow:kind==2?black:kind==3||kind==7?stone:kind==13?white:cloak;
 V hair=kind==1||kind==5||kind==13?white:kind==2?rgb(0xe14f18):kind==6?rgb(0x2d3566):kind==12?gold:wood*.55f;
 float wide=!big?.214f:kind==8||kind==10?.37f:kind==7||kind==14?.25f:kind==11?.29f:.3f;V chest=v(0,1.2f+bounce,0),head=v(0,1.652f+bounce,.028);
 for(int k:{-1,1}){
 V foot=v(.132f*k,.096f+.09f*max(0.f,k*cosf(phase)),k*step*.25f);
 V knee=mix(foot,v(.12f*k,.86f,0),.52f)+d*.09f;
 rod(foot,knee,.087f*s,.09f*s,dark,6);
 rod(knee,v(.12f*k,.91f,0),.109f*s,.138f*s,cloak*.68f,6);
 box(foot+d*.048f,V(.175f,.147f,.276f)*s,dark,yaw);
 V shoulder=chest+a*(k*wide)+b*.18f,elbow=shoulder+a*(k*.091f)-b*.289f-d*(k*.14f*step),hand=elbow+d*(.098f-k*.14f*step)-b*.265f;
 rod(shoulder,elbow,s*(big?.157f:.11f),s*.092f,cloak,6);rod(elbow,hand,.089f*s,.071f*s,big?skin:cloak*.8f,6);
 orb(hand,V(.077,.098,.078)*s,skin,5,3);orb(shoulder,V(big?.212:.134,.145,.148)*s,cap,6,3,yaw);
 if(kind==1||kind==2){V e=head+a*k*.184f;rod(e,e+a*k*.184f+b*.067f,s*.062f,s*.063f,gold);rod(e+a*k*.184f+b*.067f,e+a*k*.252f+b*.26f,s*.068f,0,white);}
 if(kind==4)rod(head,head+a*k*.38f+b*.17f,.125f*s,0,skin,6);
 }
 rod(v(0,.78,0),chest+b*.223f,s*wide*1.13,s*wide*1.12,cloak,8);
 rod(chest-b*.22,chest-b*.136,s*wide*1.19,s*wide*1.18,dark,8);
 box(chest+d*wide*1.16-b*.17,V(.098,.092,.027)*s,gold,yaw);
 orb(head,V(.16,.203,.172)*s,skin,7,4,yaw);
 orb(head+b*.088f-d*.048f,V(.194,.164,.186)*s,cap,8,4,yaw);
 if(lady)rod(head-d*.1f+b*.06f,head-d*.26f-b*.62f,.17f*s,.06f*s,hair,7);
 else if(kind!=4&&kind!=7&&kind!=9&&kind!=10&&kind!=14)rod(head+d*.112f-b*.07f,head+d*.187f-b*(big?.416f:.17f),.141f*s,0,hair,8);
 if(kind==8||kind==10)orb(v(0,.98f,.1f),V(wide*1.22f,.3f,wide*1.2f)*s,cloak*.9f,8,5,yaw);
 if(kind==9||kind==10||kind==14)for(int k:{-1,1})rod(head+d*.15f+a*k*.06f-b*.09f,head+d*.19f+a*k*.07f+b*.01f,.03f*s,0,white,4);
 for(int k:{-1,1})box(head+d*.16f+a*(.065f*k),V(.046,.023,.027)*s,kind==2?fire:black,yaw);
 if(kind==0||kind==1||kind==5||kind==6||kind==12)for(int j=0;j<6;j++){float l=j/3.f-1,u=l+1/3.f;auto tail=[&](float x){return v(x*.34f,.47f+.041f*sinf(5*x+phase),-.34f-.1f*cosf(x*2.8f+phase));};quad(chest+a*(l*wide)+b*.19f-d*.136f,chest+a*(u*wide)+b*.19f-d*.136f,tail(u),tail(l),cloak*.98f);}
 flare(p+Y*.041,V(26,18,28),.59f*s,.49f,1);
}
void birds(V p,int n,float scale=1,V col=black){
 for(int i=0;i<n;i++){
 V q=p+V(i*1.16f,sinf(i*34.f)*1.6f+cosf(T+i),cosf(2*i)*4+i);
 float u=sinf(T*5.5+i*3);
 for(int k:{-1,1}){
 V e=q+V(.55f*k,.24f+u*.29f,0)*scale,b=q+V(1.15f*k,.21f+u*.66f,-.2f)*scale;
 quad(q+Z*.12f*scale,q-Z*.27f*scale,e-Z*.17f*scale,e+Z*.1f*scale,col);tri(e-Z*.17f*scale,e+Z*.1f*scale,b,col);}
 }
}

#include "beasts.h"
#include "world.h"
int baseCount,nsprites,nlights;
float info[80];
int idx=0;
void val(float a){info[idx++]=a;}
void val(V a){val(a.x);val(a.y);val(a.z);}
void centerDefault();
EXPORT(load) float *load(int region,float length){
 openWorld=false;centerDefault();id=region; dur=length;
 seed=1;for(float &v:ns)v=R(-1,1);
 seed=id*239+88;nv=0;smokes.len=mills.len=lights.len=sprites.len=0;T=t=bank=flash=0;
 setup();scene();
 baseCount=nv;nsprites=sprites.len;nlights=lights.len;
 idx=0;val(sun);val(haze);val(high);val(cloud);val(water);val(glare);
 val(fog);val(sea);val(storm);val(cover);val(shad);val(glow);val(fx);val(mass);val(scat);
 return info;
}
EXPORT(step) int step(float seconds){
 nv=baseCount;sprites.len=nsprites;lights.len=nlights;
 T=seconds;t=seconds/dur;bank=flash=0;seed=58132+id;
 motion();for(V p:smokes)plume(p,id==5?2:1);
 idx=27;val(cam);val(look);val(bank);val(flash);val(sprites.len);val(lights.len);
 return nv-baseCount;
}
EXPORT(vertices) Vertex* vertices(){return geo;}
EXPORT(count) int count(){return baseCount;}
EXPORT(particles) Sprite* particles(){return sprites.items;}
EXPORT(lightData) Lamp* lightData(){return lights.items;}
EXPORT(height) float height(float x,float z){
 float y=0;
 switch(id){
  case 1:y=(abs(x)<47&&z>29&&z<125)||(abs(x)<3&&z>-8&&z<30)?0:-2;break;
  case 2:case 15:y=-22;break;
  case 9:y=sm(54,71,z)*4;break;
  case 13:case 14:case 18:case 19:y=0;break;
  default:y=land(x,z);
 }
 return max(y,sea);
}
#include "raster.h"
// Free flight events use positions in the world, so the camera can circle them.
EXPORT(event) int encounter(float age,unsigned salt,float x,float y,float z,float yaw){
 int begin=nv;seed=salt+1;
 V origin(x,y,z),right=X.rot(yaw),forward=Z.rot(yaw);
 float dir=R()>.5f?1.f:-1.f;
 float span=(age-4.5f)*8*dir;
 V p=origin+forward*R(17,31)+right*span+Y*R(2,8);
 if(id==16){
  for(int i=0;i<16;i++)fish(p+right*R(-5,5)+Y*(R(-4,4)+sinf(age+i)) + forward*R(-6,6),yaw+dir*pi/2,R(.32,1.28),i%3?gold:rgb(0x4eaaca));
 }else if(id==9||id==14||id==7){
  for(int j=0;j<57;j++){
   V q=p+rad(j*2.4f+age,R(1.6,6),sinf(age+j)*4);
   V tint=id==9?ice:fire;
   orb(q,V(.08f),tint,4,3); flare(q,tint,R(.44,1.83),R(.1,.47));
  }
 }else if(id==17)firework(origin+forward*30+Y*16,gold,age-2);
 else if(id==18||id==19){float old=T;T=age;thunder(3,origin+forward*43-Y*y);T=old;}
 else if((id==2||id==10||id==15)&&salt%3==0)airborne(p-Y*8);
 else{
  float s=R(.55f,1.13f);birds(p,5+(salt%8),s,(id==3||id==13)?snow:black);
 }
 idx=34;val(flash);val(sprites.len);val(lights.len);return nv-begin;
}

void centerDefault(){center={0,10,50};shadext=176;}
#include "survey.h"
#include "life.h"
#include "herd.h"
