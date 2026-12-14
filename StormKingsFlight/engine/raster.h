
namespace Terrain {extern float ox,oz;extern int groundCount;}
// Software path for browsers with hardware acceleration disabled.
const int MaxPixels=1024*680;
const int S=1280;
float depthMap[S*S];V sx,sy,center(0,10,50);float shadext=176;
int W,H,N; float f;
struct Pix{float z;int face;};
Pix buf[MaxPixels], refpix[MaxPixels/4];
V pic[MaxPixels],reflection[MaxPixels/4],blur1[MaxPixels/16],blur2[MaxPixels/16];
unsigned char out[MaxPixels*4];
inline V unpack(unsigned a){return V(a&255,(a>>8)&255,(a>>16)&255)*2;}
template<class T>T clamp(T x,T a,T b){return min(max(x,a),b);}
template<class T>T min(std::initializer_list<T> a){T v=*a.begin();for(auto b:a)v=min(v,b);return v;}
template<class T>T max(std::initializer_list<T> a){T v=*a.begin();for(auto b:a)v=max(v,b);return v;}
inline float ceilf(float v){return __builtin_ceilf(v);}
struct Chunk {V c;float r;int start,end;};
List<Chunk,13000> cells;
struct Scr {float x,y,z;};
template<bool shadow> inline void filltri(Scr a,Scr b,Scr c,int index,int w,int h,Pix* data){
 if(max({a.x,b.x,c.x})<.5f||min({a.x,b.x,c.x})>=w||max({a.y,b.y,c.y})<.5f||min({a.y,b.y,c.y})>=h)return;
 if(a.y>b.y)swap(a,b);if(b.y>c.y)swap(b,c);if(a.y>b.y)swap(a,b);
 int ya=max(0,(int)ceilf(a.y-.5f)),yc=min(h,(int)ceilf(c.y-.5f));if(ya>=yc)return;
 float dy=c.y-a.y,xx=(c.x-a.x)/dy,zz=(c.z-a.z)/dy;
 float dx=b.x-a.x-(b.y-a.y)*xx;if(fabsf(dx)<1e-6f)return;
 float dz=(b.z-a.z-(b.y-a.y)*zz)/dx;
 for(int part=0;part<2;part++){
 Scr l=part?b:a,g=part?c:b;
 int ib=part?max(ya,int(ceilf(b.y-.5f))):ya,ie=part?yc:min(yc,int(ceilf(b.y-.5f)));if(ie<=ib)continue;
 float step=(g.x-l.x)/(g.y-l.y);
 for(int y=ib;y<ie;y++){
 float x0=a.x+xx*(y+.5f-a.y),x1=l.x+step*(y+.5f-l.y);
 int u=max(0,int(ceilf(min(x0,x1)-.5f))),v=min(w,int(ceilf(max(x0,x1)-.5f)));if(v<=u)continue;
 float z=a.z+zz*(y+.5f-a.y)+dz*(u+.5f-x0);
 for(int j=y*w+u,end=y*w+v;j<end;j++,z+=dz){
 if constexpr(shadow)depthMap[j]=max(depthMap[j],z);else if(z>data[j].z)data[j]={z,index};
 }
 }
 }
}
inline Scr mapP(V p){p=p-center;return {p.dot(sx)+S*.5f,p.dot(sy)+S*.5f,p.dot(sun)};}
void shadows(){
 sx=Y.cross(sun).unit()*(S/shadext);sy=sun.cross(sx);
 for(auto &v:depthMap)v=-1e5f;
 cells.len=0;
 for(int i=0;i<baseCount;i+=3)
  if((geo[i].p-center).dot(geo[i].p-center)<sq(shadext*2.f))
  filltri<true>(mapP(geo[i].p),mapP(geo[i+1].p),mapP(geo[i+2].p),0,S,S,nullptr);
 for(int i=0;i<baseCount;i+=144){
  V l=geo[i].p,h=l;int end=min(i+144,baseCount);
  for(int j=i+1;j<end;j++){V a=geo[j].p;
   l=V(min(l.x,a.x),min(l.y,a.y),min(l.z,a.z));
   h=V(max(h.x,a.x),max(h.y,a.y),max(h.z,a.z));}
  cells.push_back({(l+h)*.5f,(h-l).norm()*.5f,i,end});
 }
 cells.push_back({0,0,baseCount,baseCount});
}
inline float occl(V p){
 auto [x,y,z]=mapP(p);int i=(int)x,j=(int)y;
 if(i<1||j<1||i>=S-1||j>=S-1)return 1;
 float* m=depthMap+j*S+i;z+=shadext*.00086f;
 return 1.f-(shad*.155f)*((m[0]>z)*2+(m[-1]>z)+(m[1]>z)+(m[S]>z)+(m[-S]>z));
}
inline Scr project(V p,int w,int h,float foc){float d=1/p.z;return {w*.5f+p.x*d*foc,h*.5f-p.y*d*foc,d};}
inline V screen(V p,V o,V r,V u,V d){V q=p-o;return {r.dot(q),u.dot(q),d.dot(q)};}
void raster(Pix* data,int w,int h,float foc,V o,V r,V u,V d){
 for(int j=0;j<w*h;j++)data[j]={0,-1};float k=w*.5f/foc,l=h*.5f/foc;
 constexpr float clip=.12f;
 float k2=sqrtf(1+k*k),l2=sqrtf(1+l*l);
 cells.items[cells.len-1].end=nv;
 for(auto &block:cells){
  if(block.start<baseCount){
   V m=screen(block.c,o,r,u,d);float rad=block.r;
   if(m.z+rad<clip||abs(m.x)>m.z*k+rad*k2||abs(m.y)>m.z*l+rad*l2)continue;
  }
  for(int index=block.start;index<block.end;index+=3){
 V a=screen(geo[index].p,o,r,u,d),b=screen(geo[index+1].p,o,r,u,d),c=screen(geo[index+2].p,o,r,u,d);
 if(max({a.z,b.z,c.z})<clip)continue;
 if((a.x>k*a.z&&b.x>k*b.z&&c.x>k*c.z)||(a.x<-k*a.z&&b.x<-k*b.z&&c.x<-k*c.z)||
 (a.y>l*a.z&&b.y>l*b.z&&c.y>l*c.z)||(a.y<-l*a.z&&b.y<-l*b.z&&c.y<-l*c.z))continue;
 if(min({a.z,b.z,c.z})>=clip){filltri<false>(project(a,w,h,foc),project(b,w,h,foc),project(c,w,h,foc),index,w,h,data);continue;}
 V v[4];int n=0;V j=c;
 for(V i:{a,b,c}){if((i.z>=clip)!=(j.z>=clip))v[n++]=mix(i,j,(clip-i.z)/(j.z-i.z));if(i.z>=clip)v[n++]=i;j=i;}
 for(int i=2;i<n;i++)filltri<false>(project(v[0],w,h,foc),project(v[i-1],w,h,foc),project(v[i],w,h,foc),index,w,h,data);
 }
}

}
float worldClock;float tx[1024*1024];
inline float tex2(float x,float y){int a=floorf(x),b=floorf(y);x-=a;y-=b;int i=(a&1023),j=(a+1)&1023,k=(b&1023)*1024,l=((b+1)&1023)*1024;return mix(mix(tx[k+i],tx[k+j],x),mix(tx[l+i],tx[l+j],x),y);}

inline float atten(float d){float a=max(0.f,1-d*.125f);return sq(pow4(a));}
inline V sky(V ray){
 float u=max(.012f,ray.y);float m=sat(ray.dot(sun)),b=1-m;
 V c=mix(haze,high,1-atten(3.3f*u));
 float x=ray.x*68/(u+.055f)+T*2,z=ray.z*68/(u+.055f);
 float n=tex2(x*.35f,z*.35f)*.76f+tex2(x*1.37f+T,z*1.37f)*.24f;
 float cover1=sm(-.11f,.19f,n+cover)*sm(.005f,.22f,u);
 c=mix(c,cloud*(1.10f-n*.65f),cover1);
 if(id==16){c=mix(V(7,97,126),V(66,206,209),sm(.06f,.95f,ray.y));c+=V(18,57,71)*n;} if(id==17){float t1=tex2(x*.35f+T,z*.35f);c+=V(5,66,75)*sat(1.6f*t1+.2f);}
 c+=glare*((.15f/(b*14+.24f)+.11f/(b*220+.09f)+1.4f*sm(.00068f,.00048f,b))*(1-cover1*.73f));
 return c+V(141,166,205)*flash;
}
inline V paint(Pix b,V p,float z,bool reflected){
 auto &m=geo[b.face];
 float occ=reflected?.85f:occl(p);
 V col=unpack(m.diffuse);
 if(!(m.key&255)){
  V n=(geo[b.face+1].p-m.p).cross(geo[b.face+2].p-m.p).unit();
  col=col*(amb*(.68f+.32f*abs(n.y))+dir*(abs(n.dot(sun))*occ));
 }else if((m.diffuse>>24)==5||(m.diffuse>>24)==7)col=col*(.3f+.7f*dusk);
 if(openWorld&&b.face<Terrain::groundCount&&z>94){
  float x=p.x+Terrain::ox,y=p.z+Terrain::oz;
  float n=tex2(x*.0025f,y*.0025f)*.46f+tex2(x*.014f,y*.014f)*.27f;
  if(z<220000)n+=tex2(x*.067f,y*.067f)*.23f;
  if(z<28000)n+=tex2(x*.39f,y*.39f)*.18f;
  col=col*(1+sm(94,680,z)*n);
 }
 if(z<97&&!reflected){
 float s=tex2(p.x*5+p.y*1.6f,p.z*6+p.y*5.3f)+.52f*tex2(p.x*35+p.y*16,p.z*32-p.y*29);
 if(z<28)s+=.26f*tex2(p.x*177-p.y*19,p.z*177+p.y*123);
 col=col*(1+tex*s*.24f*sat(1.5f-z*.014f));
 for(auto &light:lights){V v=(p-light.p);float l=v.dot(v)/(light.r*light.r); if(l<1)col+=light.c*(sq(1-l)/(1+l*7)*(light.r<0?dusk:1));}
 }
 float v=atten(z*fog*(1+.29f*sat((10-p.y)*.083f)));
 V mist=haze*(.86f+.14f*sat(p.y*.023f))+V(120,156,208)*flash;
 if(id==17||id==9||id==14)mist=haze;
 return mix(mist,col*(1+.35f*flash),v);
}
void render(){
 fw=(look-cam).unit();rt=Y.cross(fw).unit();up=fw.cross(rt);rt=rt*cosf(bank)+up*sinf(bank);up=fw.cross(rt);
 bool wet=sea!=-5000&&cam.y>sea;
 if(wet&&id!=14){V o=cam;o.y=2*sea-o.y;V r=rt,u=up,d=fw;r.y*=-1;u.y*=-1;d.y*=-1;
 raster(refpix,W/2,H/2,f*.5f,o,r,u,d);
 for(int j=0;j<H/2;j++)for(int i=0;i<W/2;i++){
 int k=j*W/2+i; V v=d+(r*(2*i+1-W*.5f)+u*(H*.5f-2*j-1))/f;
 auto b=refpix[k];V p=o+v/max(.0001f,b.z);
 reflection[k]=(b.face<0||p.y<sea-.13f)?sky(v.unit()):paint(b,p,1/b.z,true);
 }}
 raster(buf,W,H,f,cam,rt,up,fw);
 V start=fw+(rt*(.5f-W*.5f)+up*(H*.5f-.5f))/f,addx=rt/f,addy=up*(-1/f);
 for(int j=0;j<H;j++){
 V a=start+addy*j;
 for(int i=0;i<W;i++){
 int k=j*W+i;V v=a+addx*i;auto b=buf[k];
 float z=b.face<0?1e6f:1/b.z;
 if(wet&&v.y<-.0002f&&cam.y+z*v.y<sea){
 float d=(sea-cam.y)/v.y;V p=cam+v*d;buf[k].z=1/d;
 float m=tex2(p.x*12+T*5,p.z*28+T*16),n=tex2(p.x*6-T*7,p.z*10+T*5),l=tex2(p.x*4+T*4,p.z*4);
 if(d>190){
  float x=p.x+Terrain::ox,y=p.z+Terrain::oz;
  float w=sm(190,2200,d);
  m=mix(m,tex2(x*.013f+T*.21f,y*.046f)*.51f,w);
  n=mix(n,tex2(x*.003f,y*.0057f-T*.11f)*.82f,w);
  l=mix(l,tex2(x*.023f,y*.062f-T*.4f)*.74f,w);
 }
 float amp=(.5f+storm*2)*min(1.f,28/d)*W*.026f;
 int x=clamp(int(i*.5f+(n+m*.4f)*amp*.44f),0,W/2-1),y=clamp(int(j*.5f+(m*.67f+n*.4f+l*.5f)*amp),0,H/2-1);
 V refl=reflection[y*W/2+x];float fr=.31f+.52f*pow4(sat(1+v.y+n*.23f));
 V c=mix(water*(.88f+.35f*n+.21f*l),refl,fr);
 if(id==14)c=V(460,90,7)+V(39,124,10)*(m+n+.59f);
 else{
 V rv=V(v.x,-v.y,v.z).unit();float ang=max(0.f,1-sun.dot(rv));
 c+=glare*sm(.13f,.42f,m+n*.5f-ang*(11-storm*8))*.96f;
 c+=V(124,142,151)*(sm(.55f,.86f,m*.6f+n+l*.28f)*(.32f+storm*.38f)+sm(.35f,0,z-d)*.43f);
 }
 pic[k]=mix(haze,c,atten(d*fog*.46f));continue;
 }
 if(b.face<0){pic[k]=sky(v.unit());continue;}
 V p=cam+v*z;
 V col=paint(b,p,z,false);
 if(i>8&&j>8&&i<W-9&&j<H-9&&z<64){
 float occ=0;
 for(int u:{-W*2,W*2,-2,2}){
 float h=buf[k+u].z*z-1;occ+=sat(h*58-.54f)*sat(1-h*4);
 }
 col=col*(1-.058f*occ);
 }
 pic[k]=col;
 }}
}
void sprite(Sprite a){
 V v=screen(a.p,cam,rt,up,fw);if(v.z<.22f)return;auto s=project(v,W,H,f);
 float size=max(.7f,a.size*f*s.z);if(size>W*1.38f)return; a.alpha*=sm(1.37f,.47f,size/W)*sm(.28f,1.6f,v.z);
 int L=max(0,int(s.x-size)),U=max(0,int(s.y-size)),B=min(H,int(s.y+size+1)),G=min(W,int(s.x+size+1));float sc=1/size;
 for(int j=U;j<B;j++)for(int i=L;i<G;i++){int k=j*W+i;float d=sq((i+.5f-s.x)*sc)+sq((j+.5f-s.y)*sc);if(d>=1||buf[k].z*v.z>1.05f+a.size*.33f*s.z)continue;
 float fade=sat((1.05f+a.size*.33f*s.z-buf[k].z*v.z)*17);float t=a.alpha*sq(1-d)*fade*(a.type==2?dusk:1);
 if(a.type!=1)pic[k]+=a.c*(t/(1+10*d));
 else pic[k]=mix(pic[k],a.c*V(min(1.f,amb.x*1.25f+dir.x*.6f),min(1.f,amb.y*1.25f+dir.y*.6f),min(1.f,amb.z*1.25f+dir.z*.6f)),t);
 }
}
void weather();
void grade(){
 for(auto &p:sprites)sprite(p);weather();
 if(W>=1024){
 for(int y=1;y<H-1;y++){
 V old=pic[y*W];for(int x=1;x<W-1;x++){int k=y*W+x;
 V c=pic[k],a=old,b=pic[k+1],m=pic[k-W],n=pic[k+W];old=c;
 float l=c.y;float u=max({abs(a.y-l),abs(b.y-l),abs(m.y-l),abs(n.y-l)});
 if(u>27){float ax=abs(a.y+b.y-2*l),ay=abs(m.y+n.y-2*l);
 V s=ax>ay?(m+n)*.268f+(a+b)*.232f:(m+n)*.232f+(a+b)*.268f;
 pic[k]=mix(c,s,.33f*sat(u/67));}
 }}
 }
 int w=W/4,h=H/4;V sunp=screen(sun,V(),rt,up,fw);auto s=project(sunp,w,h,f*.25f);
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){
 V c(0);for(int y=0;y<4;y++)for(int x=0;x<4;x++){
 V a=pic[(j*4+y)*W+i*4+x];float b=sat((max({a.x,a.y,a.z})-168)*.009f);c+=a*b;
 }blur1[j*w+i]=c*.0625f;}
 for(int pass=0;pass<3;pass++){
 int r=pass==0?2:pass==1?5:10;
 for(int j=0;j<h;j++){V c;for(int i=-2*r;i<w;i++){c+=blur1[j*w+clamp(i+r,0,w-1)];if(i>0)c=c-blur1[j*w+max(0,i-1-r)];if(i>=0)blur2[j*w+i]=c*(1.f/(r*2+1));}}
 for(int i=0;i<w;i++){V c;for(int j=-2*r;j<h;j++){c+=blur2[clamp(j+r,0,h-1)*w+i];if(j>0)c=c-blur2[max(0,j-1-r)*w+i];if(j>=0)blur1[j*w+i]=c*(1.f/(r*2+1));}}
 }
 if(sunp.z>.35f&&scat>0){
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){V c;float m=0;
 for(int l=0;l<11;l++){
 int x=mix(float(i),s.x,l*.070f),y=mix(float(j),s.y,l*.070f);if(x<0||y<0||x>=w||y>=h)break;
 m+=sat(1-buf[y*4*W+x*4].z*70)*(.124f-l*.0064f);}
 float fall=sm(.35f,.59f,sunp.z)/(1+36*(sq((i-s.x)/w)+sq((j-s.y)/w)));
 blur1[j*w+i]+=glare*(scat*m*fall*1.22f);
 }}
 for(int j=0;j<H;j++){
 int y=min(h-2,j>>2);float v=(j%4)*.25f,by=sq((j-H*.5f)/H);
 for(int i=0;i<W;i++){
 int x=min(w-2,i>>2);float u=(i%4)*.25f;int k=j*W+i,b=y*w+x;
 V c=pic[k]+mix(mix(blur1[b],blur1[b+1],u),mix(blur1[b+w],blur1[b+w+1],u),v)*(.295f*glow);
 float vig=1.04f-.64f*(sq((i-W*.5f)/W)+by*.9f);
 float grain=R(-1.36f,1.36f);
 c=(c*1.068f-V(5))*vig*expGain+V(0,1,4)+V(grain);
 auto tone=[](float a){return a<218?max(0.f,a):255.f-1369/(a-181);};c=V(tone(c.x),tone(c.y),tone(c.z));
 out[4*k]=c.x;out[4*k+1]=c.y;out[4*k+2]=c.z;out[4*k+3]=255;
 }}
}
void weather(){
 seed=76251;
 if(fx==0)return;
 for(int i=0;i<int((fx==1?1380:fx==2?1750:310)*mass);i++){
 float x=R(-.68,.68),y=R(-.7,.7),k=R(.03,1),speed=R(.7,1.3),phi=R(0,6);
 float dir=fx==1?1:fx==2?1:-1;
 float m=(fx==1?.16f:fx==2?.62f:.09f)*speed;
 float r=m*worldClock/(k+.3f);x+=r*(fx==1?.82f:fx==2?-.24f:-.45f)+.017f*sinf(T*speed*2+phi);y+=r*dir;
 x-=floorf(x+.5f);y-=floorf(y+.5f);
 V c=fx<=2?V(217,232,255):fx==3?V(380,139,30):fx==5?V(85,211,238):V(255,227,132);
 float size=(fx==1?1.25f:fx==2?.67f:1.6f)*W*.00075f/(k+.3f);
 float a=(fx==1?.54f:fx==2?.23f:.65f)*(.65f+.35f*cosf(T*speed*4+phi));
 int n=fx==1?int(size*1.8f+1):fx==2?int(8+size*11):1;
 for(int l=0;l<n;l++){
 float px=(x+.5f)*W+l*(fx==2?-.31f:.85f),py=(y+.5f)*H+l;
 int ix=int(px),iy=int(py);if(ix<6||iy<6||ix>=W-6||iy>=H-6)continue;
 int j=iy*W+ix;if(buf[j].z*k*15>1)continue;
 int u=min(5,int(size+.5f));
 for(int b=-u;b<=u;b++)for(int d=-u;d<=u;d++){float alpha=sat(1-(sq(ix+.5f+d-px)+sq(iy+.5f+b-py))/(size*size+.5f));
 int p=j+W*b+d;pic[p]=mix(pic[p],c,a*alpha);}
 }}
}

EXPORT(softwareInit) void softwareInit(){
 static bool first=true;
 if(first){
  seed=7;first=false;
  for(int j=0;j<1024;j++)for(int i=0;i<1024;i++)tx[j*1024+i]=fb(i*.081f,j*.081f)*.86f+R(-.112f,.112f);
 }
 shadows();
}
EXPORT(draw) unsigned char* draw(int width,int h,float foc,float x,float y,float z,float a,float pitch,float roll,float seconds){
 W=width;H=h;N=W*H;if(N>MaxPixels||W%4||H%4||W<8||H<8)return nullptr;
 f=foc;cam=V(x,y,z);look=cam+rad(a,cosf(pitch),sinf(pitch));bank=roll;worldClock=seconds;
 render();grade();return out;
}
