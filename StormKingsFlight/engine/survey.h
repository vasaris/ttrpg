// Global survey in map units plus nested, metre-scale terrain rings around the camera.
// Map axes match the printed north-up survey. Model space uses east, up, north.
namespace Terrain {
constexpr float U=200*1609.344/285;
struct Mark {float type,x,y,u,v,r;};
Mark data[768];
struct Relief {float h,forest,snowy,arid;};
constexpr int NX=690,NY=320;
Relief atlas[NY][NX];
int length;
struct Segment {float x,z,v,w,inv;int type;};
struct RoadCell {int n; int ref[24];};
RoadCell hash[67][31];
Segment lines[384];
int nlines=0;
V site[120];int town[120];int sites;
float dsq(float x,float y,float u,float v,float vx,float vy,float inv){
 float dx=x-u,dy=y-v,t=sat((dx*vx+dy*vy)*inv);
 return sq(dx-vx*t)+sq(dy-vy*t);
}
float coastX[1230];
float coast(float y){
 int i=min(1228,max(0,int(y)));
 return mix(coastX[i],coastX[i+1],sat(y-i));
}
float isle[NY][NX],forest[NY][NX],ridge[NY][NX];
Relief get(float x,float y){
 float a=(x+940)*.25f,b=(y+64)*.25f;
 int i=min(NX-2,max(0,int(a))),j=min(NY-2,max(0,int(b)));
 float u=sat(a-i),v=sat(b-j);
 auto prop=[&](float Relief::*p){
  return mix(mix(atlas[j][i].*p,atlas[j][i+1].*p,u),mix(atlas[j+1][i].*p,atlas[j+1][i+1].*p,u),v);
 };
 return {prop(&Relief::h),prop(&Relief::forest),prop(&Relief::snowy),prop(&Relief::arid)};
}
float worldH(float x,float y){
 auto a=get(x,y);
 float m=min(140.f,max(0.f,a.h*.112f));
 return a.h+fb(x*.43f,y*.43f)*(m+15.f)+fb(x*2,y*2)*(m*.28f+4);
}
EXPORT(survey) Mark *survey(){return data;}
EXPORT(compileAtlas) void compileAtlas(int n){
 length=min(768,n);nlines=sites=0;
 seed=1;for(float &v:ns)v=R(-1,1);
 for(auto &a:hash)for(auto &b:a)b.n=0;
 for(int k=0;k<length;k++){
  auto [type,x,y,u,v,r]=data[k];
  if(type==0){
   for(int j=max(0,int(y));j<min(1230,int(v));j++)coastX[j]=mix(x,u,(j-y)/(v-y));
   continue;
  }
  if(type==6){int i=int(u);if(i<120){sites=max(sites,i+1);site[i]=V(x,0,y);town[i]=int(v);}continue;}
  if(type==4||type==5){
   if(nlines>=384)continue;
   lines[nlines]={x,y,u-x,v-y,1.f/(sq(u-x)+sq(v-y)+.00001f),int(type)};
   for(int i=max(0,int((min(x,u)+894)/40));i<=min(66,int((max(x,u)+906)/40));i++)
    for(int j=max(0,int((min(y,v)+6)/40));j<=min(30,int((max(y,v)+18)/40));j++){
     auto &b=hash[i][j];if(b.n<24)b.ref[b.n++]=nlines;
    }
   nlines++;continue;
  }
  const float w=type==3?r*2:u*1.4f,h=type==3?r*2:v*1.4f;
  int l=max(0,int((min(x,type==3?u:x)-w+940)/4)),right=min(NX-1,int((max(x,type==3?u:x)+w+940)/4)+1);
  int t=max(0,int((min(y,type==3?v:y)-h+64)/4)),bottom=min(NY-1,int((max(y,type==3?v:y)+h+64)/4)+1);
  for(int j=t;j<=bottom;j++)for(int i=l;i<=right;i++){
   float a=i*4-940,b=j*4-64;
   if(type==3){
    float d=sqrtf(dsq(a,b,x,y,u-x,v-y,1/(sq(u-x)+sq(v-y)+.001f)));
    ridge[j][i]=max(ridge[j][i],sm(r*1.84f,0,d)*(r/43.f));
   }else{
    float d=sqrtf(sq((a-x)/u)+sq((b-y)/v));
    if(type==1)isle[j][i]=max(isle[j][i],(1-d)*min(u,v));
    else forest[j][i]=max(forest[j][i],sm(1.26,.57,d));
   }
  }
 }
 for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){
  float x=i*4-940,y=j*4-64;
  float a=fb(x*.021f,y*.021f),b=fb(x*.092f,y*.092f);
  float edge=x-coast(y)+a*14+6*b;
  float land=max(edge,isle[j][i]>0?isle[j][i]+b*3:-150.f);
  float mountain=ridge[j][i]*max(.23f,1.05f+b*.66f-abs(a)*.43f);
  float arid=sm(1440,1580,x+a*112)*sm(202,375,y);
  float height=land<=0?max(-930.f,land*13.f):sm(0,39,land)*(94+a*84+37*b+min(1.f,max(x-510.f,0.f)*.0011f)*240+arid*88)+min(9.f,land*4.f);
  height+=mountain*sm(0,15,land)*(1350+1510*sm(30,58,ridge[j][i]*45)+470*sm(259,126,y));
  if(x<0&&land>0)height+=land*(4+4*b);
  if(y<180&&x<232&&land<0)height+=sm(180,70,y)*max(0.f,1-abs(b)*2)*680;
  atlas[j][i]={height,sat(forest[j][i]+.25f*b),sat(sm(225,95,y+a*57)+sm(1120,2090,height)),arid};
 }
 for(int i=0;i<sites;i++){
  V &p=site[i];p.y=max(10.f,worldH(p.x,p.z));
  if(i==13||i==18||i==19)p.y=0;
  if(i==16)p.y=-914.4f;
 }
}
EXPORT(relief) float relief(float x,float y){return worldH(x,y);}
EXPORT(topography) Relief *topography(){return &atlas[0][0];}
EXPORT(datums) V *datums(){return site;}
EXPORT(worldInfo) float *worldInfo(){return info;}
bool active=false;
int near=-1,layer=0,kind=0;
float ox,oz,ax,az,landY,focusX,focusZ,radius,range,clearance,skyLevel;
float datum(int i){
 return site[i].y+(i==2?789.f:i==15?1609.344f:0);
}
EXPORT(datum) float siteDatum(int i){return i>=0&&i<sites?datum(i):0;}
struct Sample {float h,tree,ice,sand,road,river;};
Sample field(float x,float z,float detail=1){
 float a=ax+x/U,b=az-z/U;
 auto c=get(a,b);
 float road=1e9f,river=1e9f;
 if(detail<=2048){
  auto &cell=hash[min(66,max(0,int((a+900)/40)))][min(30,max(0,int((b+12)/40)))];
  for(int i=0;i<cell.n;i++){
   auto l=lines[cell.ref[i]];
   float d=dsq(a,b,l.x,l.z,l.v,l.w,l.inv);
   if(l.type==4)river=min(river,d);else road=min(road,d);
  }
 }
 river=sqrtf(river)*U;road=sqrtf(road)*U;
 float f=fb(a*6,b*6),n=fb(a*28,b*28);
 float h=worldH(a,b);
 float forest=sat(c.forest+f*.34f);
 float r=sm(121,18,river);
 float dunes=c.arid*(7*sinf(a*57+b*13+f*4)+3*cosf(b*61+f*4));
 h+=(f*(6+min(32.f,abs(h)*.016f))+n*3+dunes)*(1-r*.91f);
 if(detail<15)h+=noise(a*208,b*208)*.31f*sm(3,19,road)*(1-r);
 if(h>0)h=max(.2f,h-r*4.f);
 if(near>=0){
  int i=near;
  float dx=x-focusX,dz=z-focusZ;
  float d=sqrtf(sq(dx)+sq(dz-52));
  float q=sm(740,158,d);
  if(i==2||i==15)q=0;
  if(i==6){
   float dx1=abs(dx),dz1=abs(dz-55);
   float skirt=max(0.f,dx1-1630);
   q=sm(1320,140,sqrtf(sq(skirt)+sq(dz1)));
   float y=0.0f+sm(53,212,dx1)*(4+f*4+n*1.5f)-sm(78,59,dx1)*9;
   h=mix(h,landY+y,q);
   river=mix(river,dx1,q);road=mix(road,dz1,q);
  }else if(i==16){h=mix(h,landY+f*2,sm(2900,170,d));h=mix(h,0.f,sm(3580,3990,d));}
  else if(i==13||i==18||i==19)h=mix(h,-42.f,sm(980,210,d));
  else if(q>0){
   float local=0;
   if(i<22&&d<375){
    if(i==1)local=-4+sm(75,108,d)*6;
    else if(i==9)local=-.44f;
    else if(i==14)local=-4;
    else if(i==8)local=min(99.f,land(dx,dz));
    else local=land(dx,dz);
    local*=sm(321,144,d);
    if(i==0||i==4||i==5)road=mix(road,abs(dx-::road(dz)),sm(380,104,d));
   }
   if(i>=22){
    if(town[i]<4)river=99999;
    local=(f*5+n)*sm(106,346,d);
    if(town[i]<=3)road=min(road,min(abs(dx),abs(dz-52))+max(0.f,d-(town[i]==2?290:110)));
   }
   h=mix(h,landY+local,q);
   if(i>=22&&i<=24){
    const float w=sm(1180,261,d);
    float edge=dx+91.f+f*17.f+5.f*sinf(dz*.047f);
    float quay=mix(-19.f,landY+local,sm(-11,8,edge));
    h=mix(h,quay,w);
    if(i==23)h=mix(h,-7.f,w*sm(27,13,abs(dz-105+4*sinf(dx*.02))));
   }
   if(i==11||i==17||i==12)river=mix(river,abs(dx)*(i==17?2.8f:7.f),q);
   if(i==1)river=mix(river,0.f,sm(111,69,d));
   if(i==3||i==8||i==10)c.snowy=max(c.snowy,q);
   if(i==4)forest*=1-q;
  }
 }
 return {h,forest,c.snowy,c.arid,road,river};
}
float oy;
int groundCount;
V point(float x,float z){return {x,field(x,z).h-oy,z};}
EXPORT(surface) float surface(float x,float z){
 const int prior=id;id=near;auto s=field(x,z);id=prior;
 float h=s.h-oy;
 if(near==1&&((abs(x)<47.6&&z>29&&z<125)||(abs(x)<3&&z>-9&&z<30)))h=max(h,0.f);
 if(near==9&&abs(x)<29&&z>-5&&z<90)h=max(h,sm(54,71,z)*4);
 if((near==17||near==6||near==11||near==12||near==14||near==1||near==13||near==19||near==18)&&sq(x)+sq(z-55)<sq(150))h=max(h,near==1?-2.f:near==12?-.5f:0.f);
 if(near==16&&sq(x)+sq(z)<sq(3900))return max(h,-914.4f-oy);
 return max(h,-oy);
}
inline unsigned gridSeed(int x,int y){
 unsigned k=unsigned(x)*0xb58d05f1u+unsigned(y)*0xf2565d6fu+291;
 k^=k>>16;k*=0x7feb352du;k^=k>>15;k*=0x846ca68bu;k^=k>>16;return k;
}
bool damp; // the last terrain colour was open water
V terrainColor(Sample s,float a,float b,float step){
 damp=false;
 float x=a+ox,z=b+oz;
 float h=s.h,shade=(noise(x*.021f,z*.021f)*.14f+noise(x*.002f,z*.002f)*.23f)*sm(135,9,step);
 shade+=noise(x*.00012f,z*.00012f)*.095f*sm(6100,73,step);
 V c=mix(mix(rgb(0x919849),rgb(0x6d854c),sm(8,154,step)),rgb(0x315e46),sat(s.tree*1.39f+shade*.35f));
 c=mix(c,rgb(0xb49b6b),sm(390,1230,h));
 c=mix(c,rgb(0x746e6e),sm(1180,2010,h));
 c=mix(c,rgb(0xd79a5e),s.sand);
 if(near==4)c=mix(c,rgb(0xdeaa49),sm(196,83,sqrtf(a*a+b*b)));
 if(near==12)c=mix(c,rgb(0xbb7951),sm(770,255,sqrtf(a*a+b*b)));
 if(h<20)c=mix(c,rgb(0xc8b98e),sm(20,0,h));
 c=mix(c,snow,s.ice*.96f);
 if(s.road<max(3.8f,min(21.f,step*.64f))&&s.ice<.97f)c=rgb(0xad895e);
 if((s.river<max(40.f,min(360.f,step*.69f))&&h>0&&near!=0&&near!=5&&near!=4&&near!=3&&near!=1&&near!=9&&near!=14&&near!=7&&near!=8)||h<0){c=rgb(0x276279);damp=true;}
 if(near==16&&h<0)c=rgb(0x477780);
 return c*(1+shade*.72f);
}
struct Node {V p,c;float wet;};
// Each outer edge uses exactly the next ring's interpolation. No overlap or skirt.
void terrain(float xc,float zc,float step,int levels){
 constexpr int r=20;
 Node prev[2*r+1],cur[2*r+1];
 for(int lv=0;lv<levels;lv++,step*=2){
  auto pt=[&](int i,int j){
   float x=xc+i*step,z=zc+j*step;
   Sample a=field(x,z,step);
   V c=terrainColor(a,x,z,step);
   return Node{{x,a.h-oy,z},c,damp?1.f:0.f};
  };
  for(int j=-r;j<=r;j++){
   for(int i=-r;i<=r;i++){
    if(lv&&abs(j)<r/2&&abs(i)<r/2)continue;
    auto s=pt(i,j);
    if(abs(i)==r&&j%2)s.p.y=(prev[i+r].p.y+pt(i,j+1).p.y)*.5f;
    if(abs(j)==r&&i%2)s.p.y=(cur[i+r-1].p.y+pt(i+1,j).p.y)*.5f;
    cur[i+r]=s;
    if(i==-r||j==-r||(lv&&i>-r/2&&i<=r/2&&j>-r/2&&j<=r/2))continue;
    auto l=cur[i+r-1],b=prev[i+r],d=prev[i+r-1];
    V shade=(s.c+l.c+b.c+d.c)*.25f;
    if(s.p.y<sea-6&&l.p.y<sea-6&&d.p.y<sea-6&&b.p.y<sea-6)continue;
    Mat soil(s.wet+l.wet+b.wet+d.wet>=2?8:1);
    quad(d.p,b.p,s.p,l.p,shade);
   }
   for(int i=0;i<=2*r;i++)prev[i]=cur[i];
  }
 }
}
void miniatureTree(V p,float h,bool cold,bool tiny){
 Mat leaf(2,.45f);
 V c=cold?rgb(0x93aead):rgb(0x295742)*R(.71,1.32);
 if(!tiny)cyl(p-Y*.25,h*.66,h*.034,h*.014,wood,4);
 for(int j=0;j<(tiny?1:3);j++){
  float y=j*.22f;
  V base=p+Y*h*(tiny?-.13f:.11f+y),top=p+Y*h*(tiny?1.f:.61f+y);
  V col=cold&&j==2?snow:c*(.8f+j*.14f);
  for(int i=0;i<5;i++)tri(base+rad(i*tau/5,h*(.22f-y*.21f)),base+rad((i+1)*tau/5,h*(.22f-y*.21f)),top,col);
 }
}
void scatter(float cx,float cz,float d){
 if(d>950)return;
 for(int level=0;level<3;level++){
  float spacing=level==0?8:level==1?27:102,extent=level==0?185:level==1?609:2250;
  if(d>extent*1.55f)continue;
  int qx=int(floorf((ox+cx)/spacing)),qz=int(floorf((oz+cz)/spacing));
  for(int j=-22;j<=22;j++)for(int i=-22;i<=22;i++){
   int a=qx+i,b=qz+j;
   seed=gridSeed(a,b);
   float x=(a+R(.09,.91))*spacing-ox,z=(b+R(.09,.91))*spacing-oz;
   float dist=sqrtf(sq(cx-x)+sq(cz-z)),local=sqrtf(x*x+sq(z-58));
   if(dist>extent||(level==2&&dist<521)||(level==1&&dist<153))continue;
   if(near>=0&&near!=2&&near!=15&&local<(near==6?93:near<22?102:town[near]==2?240:town[near]==5?10:103))continue;
   Sample s=field(x,z);
   if(s.h<1||s.h>2260||s.road<5||s.river<45)continue;
   V p(x,s.h-oy,z);
   float risk=R();
   if(s.sand<.51f&&risk<.088f+.88f*s.tree){
    float h=R(6,17);
    if(!level&&dist<84){
     if(s.ice<.27&&R()<.32)oak(p,h*.74,R()>.45?rgb(0xb97c2c):rgb(0x779242),5);
     else pine(p,h,s.ice>.53,true);
    }else miniatureTree(p-Y*min(1.8f,dist*.002f),h*(level==2?1.38f:1.f),s.ice>.6f,level>0);
   }else if(level==0&&risk>.92f)rock(p-Y*.33f,V(1.7,.96,1.41)*R(.31,1.55),s.sand>.4?rgb(0xb67043):stone*.73f,5);
   else if(level==0&&s.sand<.33&&s.ice<.67&&d<58&&dist<86){
    Mat leaf(2,.9f);
    for(int j=0;j<21;j++){
     V v=p+rad(R(0,tau),R(1,4));v.y=field(v.x,v.z).h-oy;
     V w=rad(j*1.8,.12);tri(v-w,v+w,v+Y*R(.28,.88)+w*.52,rgb(0xa3a552)*R(.7,1.36));
    }
   }
  }
 }
}
void bridge(){
 // Two miles long. The apex is 400 ft above the water, width 15 ft.
 const float radius=1609.344f;
 for(int j=-124;j<124;j++){
  auto side=[&](int a,float sign,float base){
   float u=a/124.f;
   return V(radius*u,(121.92f-base)*sqrtf(max(0.f,1-u*u)),55+sign*2.286f);
  };
  for(int s:{-1,1})
   quad(side(j,s,0),side(j+1,s,0),side(j+1,s,10),side(j,s,10),stone*(j%5==0?.91f:1.f));
  for(int h:{0,10})quad(side(j,1,h),side(j+1,1,h),side(j+1,-1,h),side(j,-1,h),h?slate:stone);
 }
}
void lodHouse(V p,float s,float a,V roof){
 V u=X.rot(a)*s,w=Z.rot(a)*s;
 box(p+Y*s,V(6,8,8)*s,stone,a);
 for(int k:{-1,1}){
  V q=p+Y*5*s+w*4*k;
  tri(q+u*3,q-u*3,q+Y*3*s,stone);
  {Surf tiles(roofing(roof));quad(p+Y*5*s+u*(k*3.4)+w*4.4,p+Y*5*s+u*(k*3.4)-w*4.4,p+Y*s*8-w*4.4,p+Y*s*8+w*4.4,roof);}
  {Mat pane(5);box(q-Y*2*s+w*.053*k,V(1,1.52,.09)*s,fire,a);}
 }
}
void outpost(int i){
 int type=town[i];bool winter=site[i].z<219;
 if(type==4){
  for(int j=0;j<16;j++){
   float a=j*tau/16;V p=rad(a,23)+Z*52;
   rock(p,V(2,R(4,9),2),stone*.71);
   V q=p+Y*2.7-rad(a,1.85);
   line(q-Y,q+Y,.09,ice);flare(q,ice,2,.42);
  }
  V m=Z*52;cyl(m,1.2,12,10,slate);pillar(m,13,2.2,stone);cyl(m+Y*13,4,2,0,gold);
  return;
 }
 if(type==5){
  for(int j=0;j<4;j++){
   V p=rad(j*1.53,8)+Z*32;
   rod(p+Y*4,p,0,3,j%2?red:wood,5);line(p,p+Y*5,.08,wood);
  }
  for(int j=0;j<16;j++)rock(Z*32+rad(tau*j/16,2),V(.49f),stone);
  return;
 }
 const bool port=i>=22&&i<=24;
 const V roof= i==22?rgb(0x286374):i==23?rgb(0xac4839):i==24?rgb(0x394454):i==25?rgb(0x35779b):slate;
 const float arc= i%3==1?1.f:-1.f;
 int span=type==2?13:5;
 for(int k:{-1,1}){
  for(int j=-span;j<=span;j++){
   if(j==0||j%6==0)continue;
   for(int row=0;row<(type==2?span:5);row++){
    float x=k*(11+row*13+row/4*7),z=52+j*13;
    if(row>1){x+=arc*5*sinf(z*.041f)+R(-2.7,2.7);z+=R(-2.6,2.6);}
    if(port&&x<-63)continue;
    if(i==23&&abs(z-105)<32)continue;
    if(type==2&&((x*x+sq(z-132))<810||(abs(x)>26&&R()<.14)))continue;
    V p=point(x,z);
    int floors=1+rnd()%(type==2?4:2);
    if(row<2&&abs(j)<=5)house(p-Y*.5,1.12f,-k*1.57f,floors,winter);
    else if(type==2&&R()<.105)oak(p,R(6,14),i==23?rgb(0xc78330):rgb(0x396346),6);
    else lodHouse(p,R(.86,1.59),-k*1.57f+R(-.185,.185),winter?snow:(R()<.72?roof:i==25?white:slate)*R(.68,1.25));
    if(!row&&j%3==1)street(p-X*k*5);
   }
  }
  if(type==3)wall({k*43.f,0,-19},70,6.5f);
  for(int u:{-1,1})tower({k*8.f,0,52+u*(type==2?91:67)},type==3?23:14,3.8f,stone,winter?snow:slate,type!=3);
  for(int j=0;j<5;j++){
   V p(k*7.f,0,10+j*17);street(p);
   box(p+Y*2.26f,V(3.4,.14,3.7),j%2?red:gold);
   box(p+Y*.55f,V(3,.94,3.4),wood);
  }
 }
 if(type>=2){
  const float cz=i==23?165:132;
  for(int j=0;j<8;j++){
   V p=rad(j*tau/8,17)+V(0,0,cz);
   p.y=point(p.x,p.z).y;tower(p,R(23,46),5,i==25?white:stone,roof,i!=26&&i!=28);
  }
  tower({0,0,cz},i==22?72:56,8,stone,i==25?gold:roof,i!=26);
  if(port){
   for(int j=-2;j<=2;j++){
    float z=18+j*49;
    V pier(-111,1.8f-oy,z);
    box(pier,{83,1.4,6},wood);
    box({-74.f,-oy*.5f,z},{13,oy,7},stone);
    for(int t=-5;t<6;t++)for(int k:{-1,1}){
     cyl(pier+V(t*7.f,-4,k*2.6f),5.1,.35,.35,dark);
     if(t%3==0)box(pier+V(t*7.f,1.54,k*1.61f),V(1.61),wood*.77);
    }
    hull({-139.f,-oy+.86f,z+11},1.97,1.57,wood);
    hull({-167.f,-oy+.52f,z+R(-4,6)},1.2,.17,slate);
   }
   if(i==22){
    tower({-63,0,89},46,7,white,roof);tower({-63,0,-54},37,6,white,roof);
    for(int j=0;j<4;j++)tower({59.f,j*2.f,32.f+j*16},28+5*j,6,stone,roof);
   }
   if(i==24){
    // A tall cluster of branching spires above the north quay.
    V peak(-51,0,62);tower(peak,72,6,slate,roof);
    for(int j=0;j<4;j++){
     V q=peak+rad(j*1.57,14,31);
     rod(peak+Y*19,q,6,4,slate);tower(q,j%2?22:36,3.9f,slate,roof);
     flare(q+Y*(j%2?34:48),ice,9,.7);
    }
   }
   if(i==23){
    for(int k:{-1,0,1}){
     V mid(k*52.f,1,105);
     for(int j=-14;j<=14;j++){
      float y=4*(1-sq(j/15.f));
      V q=mid+V(0,y,j*2.2f);box(q,{9,2,2.48},stone);
      for(int a:{-1,1})box(q+X*(a*4.1)+Y,{.5,2.63,2.44},white);
      if(j%6==0)for(int a:{-1,1})cyl(q+V(a*3.3f,-16,0),15,1.61,1.42,stone);
     }
    }
   }
  }
  if(i==25)for(int j=0;j<7;j++){
   V p=rad(j*tau/7,74)+Z*46;tower(p,21+j*4,4,white,roof);
   orb(p+Y*(38+4*j),V(2.33),ice,12,5);
  }
 }else mill({18,0,79});
 if(i==22){V v(0,303,49);cumulus(v,34);tower(v+Y*6,39,11,white,slate);for(int j=0;j<6;j++)tower(v+rad(j*tau/6,22,3),24,4,white,slate);}
}
void townLife(int i){
 int type=town[i];bool camp=type==5||type==4;
 for(int j=0;j<(camp?7:type==2?29:15);j++){
  float a=j*2.4f+T*.12f;
  V p=camp?rad(a,6)+Z*(type==4?52:32):V((j%2?1:-1)*R(1,4.8),0,48+54*sinf(T*.039+j*1.34));
  actor(p,camp?a+pi/2:cosf(T*.039+j*1.34)>0?0.f:pi,.97,j%3?j%2?slate:red:wood,T*5+j);
 }
 for(auto p:mills)blades(p,1);
 if(type==5){
  V p(0,1,32);lamp(p,fire,8);flare(p,fire,4,.47);
  for(int j=0;j<9;j++)cyl(p+rad(j,.58,-1),1.7+.49*sinf(j+T*4),.32,0,fire);
  plume(p,1.36);
 }else if(!camp){
  float z=53+45*sinf(T*.05f),a=cosf(T*.05f)>0?0:pi;
  wagon({0,0,z},a);
  for(int k:{-1,1})beast(V(k*.62f,0,z)+Z.rot(a)*3.25,a,1.37,wood,T*5+k,false);
  for(int j:{-1,1})banner({j*8.f,15,-15},i%2?red:gold,1.45);
 }
 birds({-56+fmodf(T*5,112),17,72},12,.86);
}
int theme;
void roadLife(float seconds){
 if(clearance>206||theme==16||theme==18||theme==13)return;
 float a=ax+center.x/U,b=az-center.z/U;
 auto &cell=hash[min(66,max(0,int((a+900)/40)))][min(30,max(0,int((b+12)/40)))];
 for(int i=0;i<cell.n;i++){
  int n=cell.ref[i];auto l=lines[n];
  if(l.type!=5||dsq(a,b,l.x,l.z,l.v,l.w,l.inv)>.084f)continue;
  float len=sqrtf(sq(l.v)+sq(l.w));if(len<.001f)continue;
  float ahead=((a-l.x)*l.v+(b-l.z)*l.w)/len*U;
  float sign=n%2==0?1.f:-1.f,offset=seconds*(sign*1.88f)+n*65.5f;
  int slot=int(floorf((ahead-offset)/386+.5f));
  for(int j=slot-1;j<=slot+1;j++){
   float d=(offset+j*386);
   if(d<0||d>len*U)continue;
   float x=(l.x-ax)*U+l.v/len*d, z=(az-l.z)*U-l.w/len*d;
   if(sq(x-center.x)+sq(z-center.z)>sq(255))continue;
   V p=point(x,z);if(p.y+oy<2)continue;
   seed=gridSeed(n,j);
   float yaw=atan2f(l.v*sign,-l.w*sign);
   V u=X.rot(yaw),v=Z.rot(yaw);
   if(rnd()%3==0){
    wagon(p,yaw);
    for(int k:{-1,1}){V q=p+u*k*.8+v*3.5;beast(point(q.x,q.z),yaw,1.45,wood,seconds*5,false);}
   }else for(int k=0;k<4;k++){
    V q=p+u*(k%2?1:-1)*R(.5,1.8)+v*k*1.51;
    actor(point(q.x,q.z),yaw,1,k%2?slate:red,seconds*5+k);
   }
  }
 }
}
// Rebase on a stable local frame for a named location, or a 4 km cell in the wild.
EXPORT(anchor) void anchor(float x,float z,float y,int index){
 openWorld=true;ox=x;oz=z;oy=y;near=index;id=index;
 ax=index<0?760.f+x/U:site[index].x;
 az=index<0?915.f-z/U:site[index].z;
 focusX=focusZ=0;
 landY=index<0?0:site[index].y;
}
float drawDist;
EXPORT(theme) int currentTheme(){return theme;}
EXPORT(sky) int skyMode(){return layer;}
EXPORT(landscape) float* landscape(float x,float y,float z,float length,float day){
 float height=y+oy;
 int i=near;id=i;
 Sample a=field(x,z);
 clearance=max(0.f,height-a.h);
 float d=sqrtf(sq(x)+sq(z-55)+sq(y*.85f));
 bool deep=height<-.12f&&i==16;
 bool ocean=a.h<0&&i!=16;
 bool polar=a.ice>.59f;
 theme=deep?16:ocean?(az-z/U<180?13:18):polar?8:a.sand>.58?20:a.tree>.49?0:4;
 if(i>=0&&i<22&&d<(i==6?2150:612))theme=i;
 if(i>=22&&d<412&&town[i]<4)theme=az<206?3:1;
 if(i==16&&!deep)theme=18;
 id=theme;setup();
 V sh=haze,shigh=high,scloud=cloud,sglare=glare;
 float sf=fog,sc=cover;
 int effect=fx;float amount=mass;
 const bool local=i>=0&&d<540;
 if(!local){
  id=6;setup();
  // Open sea is calm by default. Storms belong to the weather and to the Purple Rocks.
  if(theme==8||theme==13||theme==20||(theme==18&&(i==18||i==19||i==16)&&d<3600)){id=theme;setup();}
  if(theme==8)mass=.3f;
  if(theme==0||theme==4){cover=.01;haze=V(216,211,184);sun=V(-.46,.38,.84).unit();}
  if(theme==16){id=16;setup();}
  if(i>=0){
   float w=sm(1360,540,d);
   high=mix(high,shigh,w);haze=mix(haze,sh,w);glare=mix(glare,sglare,w);cloud=mix(cloud,scloud,w);
  }
 }
 if(!local&&!deep&&theme!=18&&theme!=8&&theme!=13){fx=0;mass=0;}
 if(clearance>750){mass*=sm(1200,740,clearance);if(clearance>1200)fx=0;}
 id=i;dur=length;T=t=bank=flash=0;nv=0;smokes.len=mills.len=lights.len=sprites.len=0;
 float aerial=max(0.f,height),peak=sm(200,8000,aerial);
 if(!deep){
  float w=sm(120,535,d);
  if(i<0)w=1;
  fog=mix(sf,.000105f/(1.f+aerial*.00081f),w);
  if(i==6)fog=min(fog,.00057f);
  if(i==2||i==15)fog=min(fog,.0012f);
  if(aerial>6000){high=mix(high,V(12,38,78),sm(6000,67000,aerial));}
 }else fog=.008f+.012f*sm(-660,-903,height);
 if(local&&i>=22&&town[i]<4){
  fog=min(fog,town[i]==2?.00162f:.0042f);scat=.58f;
  if(i==22||i==23||i==24||i==25||i==27||i==28){
   float k=i==24?1.f:i==22?.19f:i==25?.84f:0.f;
   haze=mix(V(245,207,161),V(153,186,206),k);
   high=mix(V(87,157,183),V(36,61,96),k);
   sun=V(i==24?-.84f:.71f,.46f,i==22?.31f:-.48f).unit();
   amb=V(.61,.64,.69);
   dir=mix(V(.99,.76,.46),V(.55,.68,.85),k);
   glare=V(265,190,110);
   water=V(19,83,103);cover=i==24?.147f:-.048f;
   if(i==24){fx=2;mass=.16f;}
  }
 }
 float before=sea;
 sea=deep?-5000:-oy;
 if(i>=0&&d<600){
  if(i==6||i==11||i==17||i==14||i==12||i==1)sea=before;
  if(i==16)sea=-5000;
 }

 if(!deep&&height-sea-oy>70&&a.h>130&&height<3400&&!(i==1||i==6||i==11||i==12||i==14||i==17))sea=-5000;
 if(i>=22&&i<=24)sea=-oy;
 if(i==6&&abs(x)<2390&&abs(z)<1120)sea=0;
 if(i==16&&!deep)sea=-oy;
 if(i==16&&deep)sea=-5000;
 // A logical active sea marker is independent of the rebase altitude.
 if(sea<-999&&!deep&&a.h<0)sea=-oy;
 layer=deep?16:i==16?18:local?i:theme==14?6:theme;
 // Interiors and set pieces keep their authored light. Everywhere else follows the clock.
 {
  bool set=i==9||i==14||i==16||i==17||i==18||i==19||((i==5||i==21)&&staged(i));
  fixedLight=deep?1:set?sm(1360,540,d):0;nightSet=i==17?1:0;keep();
 }
 center=V(x,y+10-min(90.f,clearance*.44f),z+26);shadext=clamp(176.f+clearance*1.7f,176.f,1300.f);
 drawDist=clamp(6.0f/max(.0000001f,fog),1100.f,2350000.f);
 float step=2;
 if(!local)step=4;
 while(step<max(clearance*.033f,2.f)&&step<8192)step*=2;
 float xc=floorf(x/(step*2)+.5f)*step*2,zc=floorf(z/(step*2)+.5f)*step*2;
 int levels=1;while(step*20*(1<<levels)<drawDist*2&&levels<19)levels++;
 terrain(xc,zc,step,levels);groundCount=nv;
 // Independent, finite draw distances for the interiors, settlements and vegetation.
 kind=0;
 if(i>=0&&d<=540){
  kind=1;seed=i*239+88;
  if(i>=22)outpost(i);
  else if(i!=6)scene();
 }else if(i>=0&&d<3500&&i!=6){
  seed=i*239+88;
  if(i==2)zeph();else if(i==15)castle();
  else if(i==13||i==18||i==19||i==16){if(d<1350)scene();}
  else if(i==7)everTree();
  else if(i!=0&&i!=8&&i!=10&&i!=12&&town[i]!=5){
    for(int j=0;j<(town[i]==2?279:39);j++){
     V q=rad(j*2.4,R(10,town[i]==2?195:50))+Z*52;
     q.y=field(q.x,q.z).h-oy;lodHouse(q,R(.9,1.51),j*.4,polar?snow:slate);
    }
    tower({0,0,92},34,5,stone,slate);
  }
 }
 if(i==6&&d<7200)bridge();
 if(!deep&&nv<900000)scatter(x,z,clearance);
 if(height<9000&&clearance>180&&!deep&&i!=2&&i!=15){
  // Cloud banks keyed by 2 km cells, with open lanes between them.
  for(int j=-2;j<=2;j++)for(int k=-2;k<=2;k++){
   int m=int(floorf((ox+x)/2200))+k,n=int(floorf((oz+z)/2200))+j;
   seed=gridSeed(m,n);
   if(R()<.66)continue;
   V p(m*2200+R(210,1890)-ox,1470+R(0,720)-oy,n*2200+R(210,1890)-oz);
   if(abs(p.y-y)>190)cumulus(p,R(112,331));
  }
 }
 seed=gridSeed(int(floorf(ax)),int(floorf(az)));
 baseCount=nv;nsprites=sprites.len;nlights=lights.len;
 idx=0;val(sun);val(haze);val(high);val(cloud);val(water);val(glare);
 val(fog);val(sea);val(storm);val(cover);val(shad);val(glow);val(fx);val(mass);val(scat);
 idx=37;val(center);val(shadext);val(drawDist);val(theme);val(layer);val(a.h-oy);val(ox);val(oz);
 return info;
}
// hour 0..24, phase of the moon 0..1 (0.5 is full), the rest are weather amounts 0..1.
EXPORT(clock) float* clock(float hour,float phase,float gloom,float rain,float snowfall,float murk,float aur,float gale){
 const float H=(hour-12)*(pi/12),sp=.766f,cp=.643f;
 auto orbit=[&](float h,float sd){float cd=sqrtf(1-sd*sd);return V(-cd*sinf(h),sp*sd+cp*cd*cosf(h),cp*sd-sp*cd*cosf(h));};
 V s=orbit(H,.208f),m=orbit(H-phase*tau,-.09f);
 float lit=.5f-.5f*cosf(phase*tau);
 float sunK=sm(-.04f,.1f,s.y),below=sm(-.03f,-.12f,s.y),moonK=sm(0,.14f,m.y)*lit*below;
 float light=sm(-.12f,.22f,s.y),tw=sm(-.2f,-.02f,s.y)*sm(.36f,.04f,s.y),open=1-gloom;
 V warm=mix(V(1.3f,.6f,.26f),V(1),sm(.02f,.38f,s.y));
 V key=sunK>0?s:m;key.y=max(key.y,.07f);key=key.unit();
 V A=mix(V(.085f,.115f,.2f)+V(.03f,.04f,.07f)*lit,noon.amb,light);
 A=mix(A,A*V(1.06f,.9f,.84f),tw);A=mix(A,grey(A)*.9f,gloom*.6f);
 V D=noon.dir*warm*(sunK*(1-gloom*.78f))+V(.2f,.28f,.45f)*(moonK*(1-gloom*.85f));
 V hz=mix(V(11,17,33),noon.haze,light);hz=mix(hz,V(250,146,84),tw*.72f*open);
 V hi=mix(V(3,6,17),noon.high,light);hi=mix(hi,V(62,58,112),tw*.45f);
 V cl=mix(V(16,21,37),noon.cloud,light);cl=mix(cl,V(255,140,104),tw*.62f*open);
 V gl=noon.glare*warm*sm(-.1f,.04f,s.y)+V(86,104,150)*(lit*below*sm(0,.1f,m.y));
 V wa=mix(V(3,9,20),noon.water,light);
 // The palettes were painted for a low sun. Near noon the sky is bluer and the light whiter.
 float zen=sm(.52f,.8f,s.y);
 hz=mix(hz,V(204,218,230),zen*.5f);hi=mix(hi,V(40,96,168),zen*.45f);cl=mix(cl,V(246,247,250),zen*.5f);
 D=mix(D,grey(D)*V(1.02f,.99f,.93f),zen*.5f);
 hz=mix(hz,grey(hz)*.84f,gloom*.8f);hi=mix(hi,grey(hz)*.7f,gloom*.86f);cl=mix(cl,grey(cl)*.6f,gloom*.85f);
 gl=gl*(1-gloom*.86f);wa=mix(wa,grey(wa)*.8f,gloom*.5f);
 const float k=fixedLight,free=1-k,night=1-sm(-.16f,.06f,s.y);
 sun=mix(key,noon.sun,k).unit();amb=mix(A,noon.amb,k);dir=mix(D,noon.dir,k);
 haze=mix(hz,noon.haze,k);high=mix(hi,noon.high,k);cloud=mix(cl,noon.cloud,k);glare=mix(gl,noon.glare,k);water=mix(wa,noon.water,k);
 sunAt=mix(s,noon.sun,k).unit();moonAt=m;
 fog=noon.fog+free*(murk*.0022f+rain*.00035f+snowfall*.0006f);
 cover=noon.cover+(gloom*.45f-aur*night*.4f)*free;storm=max(noon.storm,gale*free);
 fx=noon.fx;mass=noon.mass;
 if(k<.5f){if(rain>.03f){fx=2;mass=.25f+rain*1.3f;}else if(snowfall>.03f){fx=1;mass=.2f+snowfall*1.5f;}}
 dusk=mix(night,nightSet,k);
 idx=0;val(sun);val(haze);val(high);val(cloud);val(water);val(glare);val(fog);
 info[20]=storm;info[21]=cover;info[24]=fx;info[25]=mass;
 idx=47;val(amb);val(dir);val(sunAt);val(moonAt);val(dusk);val(tw*free);val(lit);val(aur*night*open*free);
 val(rain*free);val(snowfall*free);val(gloom*free);val(hour);val(k);val(murk*free);
 return info;
}
EXPORT(motionAt) int motionAt(float seconds,float worldSec){
 nv=baseCount;sprites.len=nsprites;lights.len=nlights;seed=58132+near;tags.len=0;
 T=seconds;t=T/dur;bank=flash=0;id=near;
 if(kind){
  if(near<22&&near!=6)motion();
  else if(near==6){
   for(int j=0;j<14;j++){
    float x=-28+j*3+fmodf(worldSec*1.66f,58.f);
    actor({x,121.92f*sqrtf(1-sq(x/1609.344f)),55},pi/2,1,red,worldSec*4+j);
   }
   birds({-34+T*6,31,86},18,1.51,white);
  }else{T=worldSec;townLife(near);}
  for(V p:smokes)plume(p,near==5?2:1);
 }
 T=worldSec;if(!kind)roadLife(worldSec);id=layer;
 idx=27;val(cam);val(look);val(bank);val(flash);val(sprites.len);val(lights.len);info[70]=tags.len;
 return nv-baseCount;
}
EXPORT(tagData) Tag* tagData(){return tags.items;}
EXPORT(pathAt) float *pathAt(int i,float seconds,float length){
 int save=id,saveNV=nv,saveL=lights.len,saveS=sprites.len,saveT=tags.len;
 id=i;seed=58132+i;T=seconds;t=T/length;bank=flash=0;
 if(i<22)motion();
 else {cam=V(0,4,-42);look=V(0,7,47);}
 idx=27;val(cam);val(look);val(bank);
 nv=saveNV;lights.len=saveL;sprites.len=saveS;tags.len=saveT;id=save;
 return info+27;
}
} // Terrain
