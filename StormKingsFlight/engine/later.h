void arch(V p,float r,float w,float depth,V col,float ratio=1,float a=0){
 V u=X.rot(a),d=Z.rot(a)*depth*.5;
 int n=30;
 for(int j=0;j<n;j++){
 float b=j*pi/n,c=(j+1)*pi/n;
 V l=u*cosf(b)+Y*ratio*sinf(b),m=u*cosf(c)+Y*ratio*sinf(c);
 V q=p+l*r,k=p+m*r,v=p+l*(r+w),t=p+m*(r+w);
 V stone=col*(1+.081f*cosf(j*4.8));
 quad(q-d,k-d,t-d,v-d,stone);quad(q+d,k+d,t+d,v+d,stone);
 quad(q-d,q+d,k+d,k-d,col*.46f);quad(v-d,v+d,t+d,t-d,col);
 }}
void runes(V p,float r,V c){
 for(int j=0;j<14;j++){
 float a=pi*(j+.5f)/14;V b=X*cosf(a)+Y*sinf(a),d=Y*cosf(a)-X*sinf(a);
 V q=p+b*r;
 line(q-b*.62,q+b*.64,.061,c);
 line(q+b*.62,q+b*.12+d*.36,.055,c);
 if(j%2==0)line(q+b*.62,q+b*.15-d*.38,.055,c);
 if(j%3)line(q+b*.02,q-b*.43-d*.36,.04,c);
 flare(q,c,1.95,.49);
 }}
void pillar(V p,float h,float r,V col){
 cyl(p,h,r,r*.88f,col,10);
 for(int k=0;k<3;k++)for(int u:{0,1})cyl(p+Y*(u?h-r*(k+1)*.33:k*r*.33),r*.33,r*(1.47f-.2f*k),r*(1.43f-.2f*k),k==1?col*.66f:col*1.07f,10);
 for(int j=0;j<6;j++)cyl(p+rad(tau*j/6,.94*r),h,.148*r,.069*r,col*1.13f,6);
}
void everTree(){
 V p(0,0,65);
 for(int j=0;j<21;j++){
 float a=j*2.39996f;
 V q=p+rad(a,3.4,-2),u=p+rad(a,2.38,9),v=p+rad(a+.32,7.1,14+R(-3,4)),m=p+rad(a+.63,R(14,24),R(19,27));
 rod(p+rad(a+.48,R(8,14),-.7),q+Y*5,.34,1.28,wood,7);
 rod(q,u,1.64,1.32,wood,8);rod(u,v,1.37,.9,wood,8);rod(v,m,1,.38,wood,8);
 for(int k=0;k<7;k++){
 V l=m+rad(R(0,tau),R(4,10),R(1,9));V col=(j+k)%4?rgb(0xd48723):rgb(0xffbb35);
 rod(m,l,.49,.08,wood,5);
 rock(l,V(R(3,8),R(2,6),R(3,7)),col*R(.73,1.15),8);
 }
 if(j%3==1){V e=m-Y*6;line(m,e,.043,wood);
 orb(e,{.31,.56,.31},fire,8,5);flare(e,fire,3.46,.51);}
 }
 for(int i=0;i<19;i++){
 float a=i*tau/19;if(cosf(a)<-.82f)continue;
 V q=p+rad(a,29,-1.8);float h=R(5,9.7);
 rock(q,V(1.88,h,2.19),stone*.62f);V v=q-rad(a,1.61)+Y*h*.57;
 line(v-Y,v+Y,.082,ice);line(v+Y*.85,v+X*.62,.077,ice);flare(v,ice,3.1,.19);
 }
 for(int i=0;i<134;i++){
 V q=p+rad(R(0,tau),R(5.2,33),R(0,15));orb(q,R(.03,.095),fire,4,3);flare(q,fire,.8,.35);}
}
void buildEye(){
 V grey=rgb(0x626782);
 for(int j=-1;j<=22;j++)for(int k=-7;k<=7;k++)box({k*4.f,-.39f,j*4.f},{3.96,.71,3.95},stone*R(.46,.77));
 for(int j=0;j<16;j++){
 for(int k:{-1,1}){V p(k*25,0,j*6);pillar(p,34,2.5,stone*.82f);box(p+Y*14,{4,38,6},grey*.61f);}
 arch({0,22,j*6.f},23,2.4,1.68,stone*.63f,.71);}
 for(int i=0;i<12;i++)box({0,1.2f+i*.117f,62.f+i*1.91f},{33,3.35f+i*.234f,1.91f},stone*.83f);
 for(int i=0;i<14;i++){
 box({0,.14f*i,54.f+.55f*i},{24,.27,.58},stone*.7f);}
 for(int k:{-1,1}){
 for(int i=0;i<3;i++){
 V p(14*k,0,16+17*i);
 box(p+Y*1.37,{8,2.75,9},grey);
 box(p+Y*2.65,{9,.53,9.59},white*.76f);
 actor(p+Y*2.96,-k*1.95f,10.7,stone*.91,0,3);
 pillar(p+X*5*k,25,2.41,grey);
 V q=p-X*6*k-Z*3.8;
 cyl(q,2.62,1.05,.68,gold);cyl(q+Y*2.27,1.21,.65,1.65,wood);
 orb(q+Y*3.89,{1.03,1.41,1.03},fire,8,5);
 flare(q+Y*4.33,fire,6,.58);
 lamp(q+Y*4,V(287,114,30),16);
 }
 pillar({k*10.71f,2,70},10,1.58,stone);
 line({k*9.51f,3,68.02},{k*9.51f,12.18,68.02},.19,ice);
 box({k*18.f,17,74},{14,36,6},grey);
 }
 arch({0,12,70},9.36,3.16,3.31,stone);arch({0,12,70},9.39,.25,3.72,ice);arch({0,12,70},12.56,.42,3.74,gold);
 runes({0,12,68.19},11.06,ice);
 box({0,34,74},{43,20,6},grey);
 lamp({0,9,66},V(22,206,291),21);
 for(int i=0;i<62;i++){V p=rad(i*2.41,R(3,9.23),R(7,19));p.z=72;flare(p,ice,5,.109);}
}
void hull(V p,float s,float yaw,V col,bool sails=true){
 V x=X.rot(yaw)*s,z=Z.rot(yaw)*s,y=Y*s;
 auto v=[&](float a,float b,float c){return p+x*a+y*b+z*c;};
 for(int k:{-1,1}){
 for(int j=-6;j<6;j++){
 auto a=[&](int i,int m){float l=i/6.f;return v(k*(1.1f+m*.31f)*(1-.94f*pow4(l)),m*.52-1+pow4(l)*(1.04f+m*.41f),l*(5.42+m*.56));};
 for(int m=0;m<5;m++)quad(a(j,m),a(j+1,m),a(j+1,m+1),a(j,m+1),m==4?gold*.69f:col*(.71f+.06f*m));
 quad(a(j,4),a(j+1,4),(a(j+1,4)-p)-x*(k*2.34f*(1-.94f*pow4((j+1)/6.f)))+p,(a(j,4)-p)-x*(k*2.34f*(1-.94f*pow4(j/6.f)))+p,wood);
 line(a(j,5),a(j+1,5),.079*s,gold);
 if(j%2==0){V q=a(j,3);rod(q,q+x*k*.16,.43*s,.42*s,j%4?red:slate,10);orb(q+x*k*.21,V(.132*s),gold,6,4);}
 }
 V q=v(0,3.42,8.21*k);rod(q,q+y*2.24+z*k*.63,.22*s,.11*s,col,7);
 if(!sails)continue;
 line(q,v(0,10.91,0),s*.037,dark);
 line(v(k*2.36f,1,0),v(0,11,0),s*.042,dark);}
 if(!sails)return;
 rod(p,v(0,12,0),s*.195,s*.113,col);
 line(v(-5,10.37,0),v(5,10.37,0),s*.12,wood);
 for(int i=-5;i<5;i++)for(int j=0;j<6;j++){
 auto sheet=[&](int i,int j){return v(i*(.91+.06*sinf(j*pi/6)),10.19f-j*1.156f+.44*sq(i/5.f),.31+1.94*sinf(j*pi/6)+.09*cosf(i*pi));};
 quad(sheet(i,j),sheet(i+1,j),sheet(i+1,j+1),sheet(i,j+1),id==19?rgb(0x3c2945):id==13?snow*(i%2?.88f:1.f):i%2?red:white);}
}
void airborne(V p){
 float a=-1.16f;V x=X.rot(a),z=Z.rot(a);
 hull(p,1.06,a,wood,false);
 V q=p+Y*14;orb(q,V(6.1,7,10),red,22,14,a);
 for(int j=-4;j<=4;j++){
 float k=j*.49f;V b=q+z*(k*3.72);float w=sqrtf(1-sq(k*.372f));
 V v=b+x*(6.11*w);for(int i=1;i<=26;i++){float u=tau*i/26;V l=b+(x*6.16*cosf(u)+Y*7.06*sinf(u))*w;
 line(v,l,.065,gold*.88f);v=l;}
 for(int k:{-1,1}){V m=p+x*2*k+z*j*1.36+Y;line(m,b+x*6.09*w*k,.052,wood);}
 }
 for(int j=0;j<4;j++)actor(p+z*(j*2-3)+Y*1.22+x,1.31,1,red*.57,T+j);
 banner(p-z*5.8+Y*2,red,1.33);
 V l=p+Y*5.1;flare(l,fire,4,.84);orb(l,V(.62,1.5,.62),fire);
}
void mid(){
 if(id==6){
 mountains();floorland(rgb(0x726855));grove(780,29,99);
 arch({0,0,55},32,2.84,3.66,stone,.52f);
 box({0,18.55,55},{134,1.01,3.61},stone);
 for(int k:{-1,1})for(int j=0;j<15;j++){
 float x=5+j*2.24,h=18.24-.52*sqrtf(max(0.f,34*34-x*x));box({k*x,18.24f-h*.5f,55},{2.25f,h+.3f,3.29},stone*.76f);}
 for(int i=0;i<75;i++){float x=R(6,24)*(i%2?-1:1),z=R(0,110);rock(ground(x,z),V(4,R(3,9),5),rgb(0x63605a));}
 }
 if(id==7){mountains();floorland(rgb(0x515932));grove(1100,7.7,74);grass(6800,41,109,rgb(0xa9963a));everTree();}
 if(id==8){
 mountains(1);floorland(snow);
 for(int j=0;j<420;j++){float x=R(12.7,32)*(j%2?1:-1);V m=ground(x,R(-1,135));float r=R(3,7);rock(m,V(r,2.51*r,1.25*r),j%3?snow:rgb(0x455367));}
 for(int k:{-1,1})for(int j=0;j<48;j++){float x=k*R(6.1,11),z=R(0,128);pine(ground(x,z),R(3.9,9.2),true);}
 arch({0,2,103},7.18,3.43,7.14,snow,1.46);for(int k:{-1,1})pillar({k*10.f,0,102},25,2.5,stone);
 }
 if(id==9)buildEye();
 if(id==10){
 mountains(1);floorland(rgb(0xa58f71));grove(620,28,89,true);
 V p(0,0,78);for(int i=0;i<17;i++){float a=i*tau/17;rock(p+rad(a,27),V(2,R(6,15),2.42),slate);}
 orb(p+Y*8,{4,13,5},black,8,5);orb(p+Y*16-Z*1.71,V(3),black);
 rod(p+Y*16-Z*2,p+Y*15-Z*8,2,0,black);
 for(int k:{-1,1}){V q=p+Y*9;rod(q,q+V(k*9,7,3),3.1,2,black);rod(q+V(k*9,7,3),q+V(k*16,12,-1),2.31,0,black);
 for(int i=0;i<7;i++)rod(q+V(k*(5+i),i+5,2),q+V(k*(13+i),i+1,7),1.39,0,black);}
 }
}
void flyMid(){
 if(id==6){
 cam=curve({-3,7,-18},{5,2,34},{-6,2,74},{7,45,112},t);cam.y=max(cam.y,1.36f+.25f*cosf(t*9));
 look=curve({0,9,18},{-2,4,52},{4,12,94},{1,30,146},t);bank=-.156f*sinf(t*8.5);
 for(int j=0;j<8;j++)actor({-13+j*2+T,19.09,55},pi/2,1,red,T*4+j);
 birds({23-T*6,6+T,68},19,.82,white);
 }
 if(id==7){
 cam=curve({-3,4,0},{7,1,39},{-29,6,63},{-8,19,95},t);
 look=curve({0,6,44},{5,9,61},{1,12,67},{0,16,65},t);bank=-.164f*sinf(t*6);
 for(int i=0;i<13;i++){
 V q=rad(i*tau/13+T*.061,10)+Z*65;q.y=land(q.x,q.z);actor(q,i*tau/13+pi/2+T*.061,1,i%3?white:red,T*2.76+i);}
 birds({-32+6*T,15,54},12,.82);
 }
 if(id==8){
 float z=97*t;cam={2.35f*sinf(9*t),12-7.4f*sm(.08,.38,t)+3.8f*sm(.55,1,t)+.56f*sinf(9*t),z};look={-2*sinf(7*t),5+2*cosf(7*t),z+20};bank=.15f*sinf(11*t);
 V q=ground(-3.58,40+T*1.55);actor(q,0,4.29,slate,T*2.21,1);tag(q+Y*8.7f,11);
 for(int i=0;i<4;i++){V g=ground(-2.94f,29+T*1.4+i*1.86);actor(g,0,1,i%2?red:wood,T*6+i);}
 }
 if(id==9){
 cam=curve({-4,3,-3},{10,10,22},{-9,5,50},{0,12,63},t);look={2.61f*sinf(8*t),8.1f+4*t,19+57*t};bank=.091*sinf(t*8);
 for(int i=0;i<6;i++)actor({sinf(i*2.f)*3,0,26.f+i*2+T*1.4f},0,1,i%2?red:wood,T*6+i);
 for(int i=0;i<9;i++){V q=V(7*cosf(T*.54+i*2.49),11+7*sinf(T*.54+i*2.49),69);flare(q,ice,5,.38);}
 }
 if(id==10){
 cam=curve({-47,38,-4},{-6,31,-14},{62,22,71},{26,18,124},t);
 look=curve({-6,19,47},{26,19,54},{-9,13,75},{-8,13,75},t);bank=.18*cosf(6*t);
 airborne({24-T*4,14+1.72f*cosf(T*.6),46+T*1.6f});birds({-28+T*6,18,69},14,1.02);
 }
}
#include "end.h"
void later(){if(id<11)mid();else lateScene();}
void travel(){if(id<11)flyMid();else lateMotion();}

