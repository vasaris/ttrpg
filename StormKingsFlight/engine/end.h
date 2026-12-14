void dragon(V p,float yaw,float s,V col,float a){
 Mat hide(4);
 V u=X.rot(yaw)*s,w=Z.rot(yaw)*s,b=Y*s;
 auto v=[&](float x,float y,float z){return p+u*x+b*y+w*z;};
 orb(p,V(1.02,1.01,2.43)*s,col,12,7,yaw);
 V q=p;
 for(int i=0;i<15;i++){
 float j=i+1;V r=v(1.65*sinf(j*.36-a*.57)*j/15,-.43-.55*sinf(j*.58f+a*.48f),-j*.74);
 rod(q,r,(1-i*.065)*s,(1-j*.065)*s,col,8);
 rod(r+b*(.86f-i*.057f),r+b*(1.37f-i*.092f)-w*.28,.27*s*(1-i*.062),0,gold*.77f,5);q=r;}
 q=v(0,.16,1.44);
 for(int i=0;i<8;i++){
 float j=i+1;V e=v(.17*sinf(j*.45+a*.38),.16+.91*sinf(j*.57)+j*.14,1.44+j*.51);
 rod(q,e,(.83-i*.049)*s,(.83-j*.049)*s,col,9);
 rod(q+b*(.73-i*.043),q+b*(1.41-i*.057)-w*.44,.27*s,0,gold,6);q=e;}
 orb(q,V(.68,.61,1.03)*s,col,9,6,yaw);
 orb(q+w*.81-b*.09,V(.53,.36,.83)*s,col,9,6,yaw);
 rod(q+w*1.17+b*.1,q+w*1.41+b*1.36,.28*s,0,white,7);
 for(int k:{-1,1}){
 V l=q+b*.27+u*(k*.48);rod(l,l-w*1.27+b*.94+u*k*.43,.29*s,0,white);
 orb(l+w*.38-b*.105,V(.126,.114,.184)*s,fire,7,4);flare(l+w*.38-b*.12,fire,s*.69,.41);
 for(int i=0;i<2;i++){
 V hip=v(.68*k,-.3,i*2.38-1.46),elbow=hip+u*(k*.45)-b*.81-w*.41,knee=elbow-w*.88-b*.17;
 rod(hip,elbow,.431*s,.256*s,col,7);rod(elbow,knee,.24*s,.14*s,col,7);
 for(int j=-1;j<=1;j++)rod(knee,knee+u*j*.24-b*.28-w*.39,.096*s,0,white,5);}
 float fl=sinf(a),fl2=sinf(a-.66f);
 V root=v(k*.62,.31,1.19),el=v(k*3,1.04+fl*1.49,.26),joint=v(k*5.3,1.38f+fl*3.74f,2.65);
 rod(root,el,.361*s,.24*s,col);rod(el,joint,.266*s,.203*s,col);rod(joint,joint+u*k*.58+b*.64+w*.35,.23*s,0,white);
 tri(root,el,joint,col*.87);
 V last=el;
 for(int i=0;i<=6;i++){
 float f=i/6.f;
 V tip=v(k*(1.01+10.37*f),.18+fl*3.16*f+fl2*(.42+3.7*f)+.88*f,-3.33-2.88*sinf(f*pi)+4.36*f*f);
 if(i==0){tri(tip,el,root,col);tri(root,tip,p-w*3,col);}
 V mid=mix(mix(last,tip,.5f),joint,.14f)-b*.23;
 tri(last,mid,joint,col*.79f);tri(mid,tip,joint,col*.89f);
 rod(joint,tip,.118*s,.027*s,col*.73,6);
 last=tip;}
 }}
void den(){
 mountains();floorland(rgb(0x6a702e));grove(720,28,84);
 for(int i=0;i<336;i++){
 float x=R(-35,35),z=R(57,68),u=R(0,10);
 V p(x,u,z);V q=p+V(R(-8,8),R(2,6.8),R(-4,4));
 rod(p-Y*3,q,.67,R(.35,.71),wood*R(.6,1.16),7);
 }
 for(int j=0;j<16;j++)line({-28,j*.76f,59},{28,j*.76f,59},.46,wood*R(.83,1.16));
 for(int k:{-1,1}){
 for(int i=0;i<37;i++){float x=R(18,41)*k;pine(ground(x,R(2,44)),R(8,16));}
 wall({k*19.f,3,40},13);
 house({k*16.f,11,72},2.39,-k*.19,1);
 for(int j=0;j<10;j++){float x=R(11,18)*k;V p=ground(x,R(4,38));beast(p,R(-2,2),1.06,rgb(0xe6ac88),1,false);}}
 house({0,11,67},3.55,0,1);tower({26,6,61},19,4,wood,wood);
 for(int j=0;j<12;j++){
 float x=26.f-j*4.6;line({x,8,50},{x,15,50},.3,wood);line({x,14,50},{x,11,62},.19,dark);}
 box({0,12,53},{56,1.1,11},wood);
}
void cleft(){
 mountains(3);floorland(rgb(0xd78d53));
 for(int k:{-1,1}){
 for(int j=0;j<195;j++){float x=k*R(10,52),z=R(-17,130),h=abs(x)*1.48+R(0,21);
 V p(x,-5,z);float r=R(3.4,6.32);
 V col=j%4?rgb(0xae5936):rgb(0x86432d);
 cyl(p,h,r*1.2,r,col*R(.77,1.26),7);
 for(float t:{.48,.72,.92})cyl(p+Y*h*t,h*.036,r*1.11,r*1.12,col*.72f,7);
 rock(p+Y*h,V(r,r*1.27,r),col*1.3f);}
 for(int i=0;i<4;i++)actor({k*7.f,.18f,28+i*28.f},-k*1.57,7.4,rgb(0xc48354),0,3);}
 for(int j=0;j<3;j++){V a(-12,11+6*j,33+33*j);rod(a,a+V(27,1,3),1.01,.81,wood,9);
 for(int i=0;i<7;i++){V p=a+X*R(1,24);rod(p,p+V(R(.2,2),R(1.1,3.6),R(-2,2)),.42,.04,wood);}}
}
void viking(){
 mountains(1);
 for(int k:{-1,1}){
 for(int j=0;j<117;j++){
 V p(k*R(28,113),R(-3,1),R(-6,148));rock(p,V(R(3,12),R(3,10),R(4,11)),snow);}
 for(int i=0;i<5;i++){
 V p(k*R(35,47),6,11+i*28);
 house(p,2.68,-k*1.52,1,true);
 for(int u:{-1,1}){V q=p-X*k*12+Y*13;rod(q-Z*u*9-Y*6,q+Z*u*3+Y*7,.56,.22,wood,6);}
 }
 for(int i=0;i<16;i++)rock({k*R(8,25),-.82f,R(-5,116)},V(R(1.3,4),R(.86,2.4),R(1,5)),snow);
 }
 house({0,5,129},3.21,0,1,true);box({0,1,134},{72,9,46},snow);
 hull({-11,1,54},1.89f,2.44,wood);hull({18,.67,92},1.34,3.5,wood);
}
void forge(){
 for(int i=0;i<10;i++){
 for(int k:{-1,1}){
 V p={17.f*k,0,i*11.f};
 pillar(p,37,3,slate);box(p+X*k*7+Y*17,V(10,44,11),slate);
 for(int j:{1,2,3})cyl(p+Y*(j*9.14),.39,3.59,3.62,fire,10);
 if(i%2==0){V q=p-X*k*6;for(int j=0;j<20;j++)torus(q+Y*(9+j*1.63),j%2?X:Z,Y,1.16,.237,black,10);}}
 arch({0,26,i*11.f},16,2.1,2.44,slate,.74);
 if(i%2==0)box({0,2.13f,i*11.f},{43,2.3,7},slate);}
 box({0,40,44},{60,3,115},black);
 box({0,21,99},{60,45,5},dark);
 for(int j=0;j<9;j++)box({(j-4)*5.f,14,96},{2.81,39,2},fire);
 for(int k:{-1,1}){
 V p(k*8.f,2,84);
 rod(p,p+Y*13,3.57,4.79,slate,9);rod(p+Y*13,p-X*3*k+Y*21,4.79,5.12,slate,10);
 orb(p+Y*27+X*k*5,V(5.9,5.13,6.16),black,10,5);
 rod(p+Y*28+X*k*6,p+Y*17+X*k*8,4.3,3.5,black);
 for(int j=0;j<4;j++)cyl(p+Y*(4+j*2.5),.72,4.36,4.27,black);
 }
 orb({0,23,84},V(10.67,10.51,7.3),slate,12,9);
 torus({0,23,77},X,Y,3.71,.69,gold);orb({0,23,77},{3.02,3.02,2.15},fire);
 orb({0,35,83},{5.71,6,5},slate,9,7);
 for(int k:{-1,1}){box({2.12f*k,35,77},{2.56,.88,2},fire);
 rod({3.f*k,37,83},{7.f*k,42,82},1.7,0,black);
 line({3.f*k,30,78},{4.f*k,38,78},.58,black);}
 for(int j=-2;j<=2;j++)box({j*.8f,31,79},{.31,3.32,2.2},black);
 lamp({2,33,73},V(161,83,37),15);lamp({0,20,73},V(251,72,11),19);
}
void castle(){
 cloudland();
 V m(0,19,75);cumulus(m-Y*11,33);
 cyl(m-Y*10,10,21,32,white,32);cyl(m-Y*1.14,1.21,33,33,gold,32);cyl(m,.31,33,33,rgb(0x86ae67),32);
 for(int i=0;i<16;i++){
 float a=tau*i/16;V q=m+rad(a,28);
 if(i%2==0)tower(q,16+7*cosf(a),3.92,white,slate);
 else{pillar(q,8,1.3,white);orb(q+Y*9,1.7,ice);flare(q+Y*9,ice,4,.44);oak(m+rad(a,21),10,rgb(0xba6262));}
 }
 tower(m,45,7.53,white,slate);
 for(int j=0;j<5;j++){V p=m+rad(tau*j/5,13);tower(p,27+j*2.41f,4.62,white,slate);}
 for(int k:{-1,1}){V p=m+V(k*51,8,6);cumulus(p-Y*4,10);tower(p,20,5,white,slate);
 for(int j=0;j<12;j++){V a=m+V(k*(j*2+28),j*.66,6);box(a,{2.12,.58,5.12},white);}}
}
void strongholds(){
 if(id==11)den();if(id==12)cleft();if(id==13)viking();if(id==14)forge();if(id==15)castle();
}
void flyLords(){
 if(id==11){
 cam=curve({5,3,0},{-9,1,30},{-1,12,32},{26,28,35},t);look={-2*cosf(t*7),7+10*t,25+36*t};bank=.13*sinf(t*7);
 for(int i=0;i<4;i++)actor({-21.f+i*13+T,12.62f,52},pi/2,3.6,wood,T*1.72+i,8);
 lady=true;actor({0,12.62f,57.4f},pi,5.6f,rgb(0x7a5a3a),.3f+.2f*sinf(T*.6f),8);lady=false;tag({0,24.1f,57.4f},12);
 for(int i=0;i<10;i++)actor({-11.f+i*2.43f,12.62f,49},pi,.78,red,T+i,4);
 birds({22-4*T,15,54},13);
 }
 if(id==12){
 cam=curve({0,4,-4},{-3,1,48},{3,7,71},{0,20,112},t);
 look={-1.87f*sinf(t*14),5+15*sq(t),cam.z+18};bank=.188f*sinf(t*11);
 birds({16-T*5,9+T,68},4,2.34,wood*.67f);
 for(int j=0;j<4;j++){V q(3.86f,1.04f,50.f+12*j-T*1.04f);lady=!j;actor(q,pi,3.56,stone,T*1.5+j,7);lady=false;if(!j)tag(q+Y*7.2f,13);}
 }
 if(id==13){
 cam=curve({-2,3,-13},{17,1,24},{8,9,60},{-4,27,97},t);
 look=curve({-5,6,29},{-14,10,58},{0,9,86},{5,12,131},t);bank=-.119*sinf(t*6.29);
 dragon({35-8.1f*T,11.9f+1.44f*cosf(t*9),78-T*2},-1.95,.99,snow,T*2.56);
 for(int j=0;j<5;j++)actor({-12.f+j,3.32f,53.f-j*.94f},.44,1.36,black,T+j,1);
 tag({-12,6.3f,53},14);
 birds({32-6*T,11,114},13,.74,snow);
 }
 if(id==14){
 cam=curve({-6,6,-3},{10,5,31},{-8,10,47},{5,29,59},t);look={-3.1f*sinf(8*t),7+26*sq(t),22+64*t};bank=.134*sinf(t*7);
 for(int j=1;j<4;j++)for(int k:{-1,1}){
 V q(k*8.f,3.36f,22*j);actor(q,-1.64*k,4.61,black,T*1.7+j,2);flare(q+Y*3,fire,8,.48);if(j==1&&k==1)tag(q+Y*9.4f,15);
 V m=q+X*k*9+Y*13-Z*6;torus(m,X,Y,5,.54,wood,26);
 for(int i=0;i<12;i++){float a=i*tau/12+T*.46;V b=X*cosf(a)+Y*sinf(a);
 line(m,m+b*5.8,.24,dark);rod(m+b*4.93,m+b*5.97,.58,.48,wood);}}
 flare({0,23,75},fire,12,.39);
 }
 if(id==15){
 cam=curve({-69,20,-21},{-107,34,46},{-66,62,182},{61,71,124},t);look={0,32+7*t,75};bank=-.18*sinf(t*5);
 birds({-42+T*9,31+T*1.46f,27+T*5},9,1.61,white);
 for(int j=0;j<8;j++){float a=j*tau/8;banner(rad(a,27,36+7*cosf(a))+Z*75,red,1.58);}
 lady=true;actor({0,19.35f,50},pi,5.4f,rgb(0x8ea4d6),.3f+.2f*sinf(T*.5f),5);lady=false;tag({0,30.3f,50},16);
 }
}
#include "final.h"
void lateScene(){if(id<=15)strongholds();else climax();}
void lateMotion(){if(id<=15)flyLords();else flyEnd();}

