using namespace Terrain;
// Encounters are anchored in the world at the time they are rolled. They do not
// follow the camera or disappear if it rolls over into an adjacent grid cell.
EXPORT(life) int life(float age,unsigned salt,int group,float x,float y,float z,float yaw,float size){
 const int base=nv;
 seed=salt+1;
 float dir=R()<.5f?1.f:-1.f;
 float a=yaw+dir*pi*.5f;
 V u=X.rot(yaw)*dir,v=Z.rot(yaw);
 V p(x,y,z);
 float f=age-8;
 auto landAt=[](V a){a.y=surface(a.x,a.z);return a;};
 if(group==0){
   for(int j=0;j<7;j++){
    V q=landAt(p+v*(j*.86)+u*(f*1.85f+j*1.1f));
    actor(q,a,R(.87,1.12),j%2?red:rgb(0x267378),j+T*6);
   }
 }else if(group==1||group==2){
   for(int j=0;j<(group==1?9:4);j++){
    V q=landAt(p+u*(f*4.f+j*1.94f-6)+v*R(-7,7));
    beast(q,a,group==2?1.22f:1.63f,group==2?snow:j%3?wood:stone,j+T*7,group==1);
    if(group==1){
     for(int k:{-1,1}){
      V root=q+Y*1.94+u*1.25+v*k*.21,t=root+v*k*.64+Y*.81-u*.34;
      line(root,t,.065,white);
      for(int b=1;b<=3;b++){
       V b0=mix(root,t,b*.26f);line(b0,b0+Y*.34+u*.21,.046,white);
      }
     }
    }
   }
 }else if(group==3||group==4){
  for(int j=0;j<3;j++){
   V q=landAt(p+u*(f*1.85f+j*5.5f-4)+v*j*3);
   actor(q,a,group==3?4.61:3.34,group==3?slate:wood,j+T*2.2,group==3?1:3);
  }
 }else if(group==5){
   V q=landAt(p+u*(f*2.4));wagon(q,a);
   for(int k:{-1,1}){
    V r=landAt(q+u*3.65+v*k*.68);
    beast(r,a,1.41,wood,T*5,false);actor(landAt(q+v*2*k),a,1,slate,T*6);
   }
 }else if(group==6){
   V q=p+u*(f*10*size)+Y*(sinf(age*1.78)*size);
   dragon(q,a,1.1f*size,theme==8||theme==13?snow:rgb(0x874338),T*2.6);
 }else if(group==7){
   V q=p-u*(f*4.36*size)+Y*(sinf(T*.49)*1.49f);
   airborne(q);
 }else if(group==8){
   for(int j=0;j<2;j++){
    V q=p+u*(f*3.15+j*21)+v*(j*16);
    q.y=-oy+.67f+sinf(T*1.3+j)*.29f;hull(q,1.34,a,wood);
    for(int i=0;i<5;i++)actor(q+Y*1.47+u*(i*1.41-2.8),a+1.24,1,red,T+i);
    for(int j=0;j<26;j++)flare(q-u*(8+j*.42f)+v*((j%2?1:-1)*(1.7f+j*.134f)),snow,1.76,.36,1);
   }
 }else if(group==9){
   for(int i=0;i<3;i++){
    V q=p+u*(f*7+i*6)+v*i*7;
    float h=max(0.f,sinf(T*.91+i*2.6));
    q.y=-oy-1+h*2;
    orb(q,{1.57,1.4,5.2},slate,10,7,a);V tail=q-u*5+Y*h*2;
    for(int k:{-1,1})tri(q-u*3,tail+v*k*2.42-u*1.1,tail-Y,slate);
    for(int j=0;j<12;j++)flare(q+Y*(1.6+h*R(1,6))+v*R(-1,1),white,1.51,h*.5,1);
   }
 }else if(group==10){
  for(int j=0;j<21;j++)fish(p+u*(f*4+R(-4,4))+Y*(R(-3,3)+sinf(j+age))+v*R(-7,7),a,R(.56,1.5),j%3?gold:rgb(0x45aac7));
 }else if(group==11){
  V q=p+u*f*2;
  cumulus(q,24);tower(q+Y*3,29,7,white,slate);
  for(int j=0;j<5;j++)tower(q+rad(j*tau/5,14,2),17,3.6,white,slate);
 }else if(group==12){
  V q=landAt(p);
  actor(q+u*8,a+pi,5,black,T*1.3,2);
  for(int j=0;j<13;j++){
   V b=landAt(p+rad(j*tau/13,5));
   actor(b,j*tau/13+pi,j%3?.71:1.8,wood,T*4+j,4);
  }
  orb(q+Y*1.48,{4.1,2,2},slate);torus(q+Y*2,u,Y,1.51,.132,fire);
  plume(q,1.56);
 }else if(group==13){
  for(int j=0;j<38;j++){
   V q=p+rad(j*2.4+age*.47f,3+R()*6,3*sinf(j+T));orb(q,V(.09),ice,4,3);flare(q,ice,1.41,.39);
  }
 }else if(group==14){
  birds(p+u*(f*7*size),16,size*1.3,theme==8?snow:black);
 }else if(group==15){
  for(int j=0;j<6;j++){
   V q=landAt(p+u*(f*3.6+j*2.61-5)+v*(j%2?2:-2));
   beast(q,a,1.56,j%2?wood:dark,T*6+j,false);
   actor(q+Y*1.2,a,.96,j%2?red:slate,.21);
  }
 }else if(group==16){
  thunder(T-(age-3),p);thunder(T-(age-8.5f),p+u*49);
 }
 idx=34;val(flash);val(sprites.len);val(lights.len);
 return nv-base;
}
// Weather lightning: one bolt of any size, with the same flash as the staged storms.
EXPORT(strike) int strike(float age,unsigned salt,float x,float z,float size){
 const int base=nv;seed=salt+1;
 V p(x,surface(x,z),z);
 if(age>=0&&age<1){
  flash+=.61f*sm(.52f,0,age)+.24f*sm(.19f,0,abs(age-.23f));
  if(age<.38f)bolt(p+Y*(97*size)+X*(12*size),p,V(324,425,620)*sm(.52f,.13f,age),6,.171f*size);
 }
 idx=34;val(flash);val(sprites.len);val(lights.len);
 return nv-base;
}
