// The groups that roam the open world. The page keeps each of them on a route and asks for it
// to be drawn where it stands now, so a caravan seen on the map is the one found on the road.
using namespace Terrain;
EXPORT(being) int being(int kind,float x,float y,float z,float yaw,float phase,float size,unsigned salt){
 const int base=nv;seed=salt*2654435761u+17;
 V p(x,y,z),u=X.rot(yaw),v=Z.rot(yaw);
 auto on=[&](float side,float ahead){V q=p+u*side+v*ahead;q.y=surface(q.x,q.z);return q;};
 auto walkers=[&](int n,int k,float s,V c1,V c2,float gap,float pace){
  for(int j=0;j<n;j++){float sd=(j%2?1:-1)*gap*(.5f+.5f*R());actor(on(sd,-j*gap*.9f),yaw,s*R(.93f,1.07f),j%2?c1:c2,phase*pace+j*1.7f,k);}
 };
 switch(kind){
 case 0:{ // caravan: wagons, oxen, guards on foot and an outrider
  wagon(on(0,0),yaw);for(int k:{-1,1})beast(on(k*.62f,3.3f),yaw,1.37f,wood,phase*5+k,false);
  if(salt&1){wagon(on(0,-7),yaw);for(int k:{-1,1})beast(on(k*.62f,-3.7f),yaw,1.37f,stone,phase*5+k+2,false);}
  walkers(3+(salt>>1)%3,0,1,slate,red,1.9f,5);
  V r=on(2.6f,5);brute(r,yaw,1,salt&4?white:wood*1.2f,phase*5,3);actor(r+Y*.82f,yaw,.95f,salt&8?rgb(0x2d2d3a):rgb(0x355a8a),.3f);
 }break;
 case 1:walkers(3+salt%4,0,1,rgb(0x6b5a3a),rgb(0x40566b),1.4f,5);break;
 case 2:{ // riders under a banner
  int n=4+salt%3;V flag=salt&1?rgb(0xc8ccd6):salt&2?rgb(0x2a3f7a):red;
  for(int j=0;j<n;j++){
   V r=on(j%2?1.3f:-1.3f,-j*2.6f);brute(r,yaw,1.05f,j%3?wood:dark,phase*7+j,3);actor(r+Y*.86f,yaw,.96f,flag,.3f);
   if(!j)banner(r+Y*1.2f+u*.3f,flag,.8f);
  }
 }break;
 case 3:{ // hill giants and the ogres that follow them
  for(int j=0;j<2+int(salt%2);j++)actor(on(j*5-3,-j*4),yaw,3.5f*R(.9f,1.1f),rgb(0x6d5a3c),phase*2+j*2,8);
  for(int j=0;j<2+int(salt%3);j++)actor(on(R(-9,9),R(2,9)),yaw,1.95f,rgb(0x5a4a33),phase*3+j,10);
 }break;
 case 4:{ // frost giants with winter wolves
  for(int j=0;j<3;j++)actor(on(j*6-6,-j*5),yaw,4.5f,slate,phase*2+j*2,1);
  for(int j=0;j<2+int(salt%2);j++)brute(on(R(-10,10),R(4,12)),yaw,1.9f,snow,phase*6+j,1);
 }break;
 case 5:{ // fire giants hauling what they dug up, orcs alongside
  for(int j=0;j<2;j++)actor(on(j*7-3.5f,-3),yaw,4.2f,black,phase*2+j*2,2);
  walkers(5,9,1.05f,rgb(0x3a3230),rgb(0x5a2a22),2.2f,5);
  V c=on(0,7);wagon(c,yaw);orb(c+Y*2.3f,V(1.1f,.9f,1.5f),slate,7,4,yaw);
  for(int k:{-1,1})brute(on(k*.9f,11),yaw,1.5f,dark,phase*5+k,5);
 }break;
 case 6:for(int j=0;j<2+int(salt%2);j++)actor(on(j*6-4,-j*5),yaw,3.6f,stone,phase*1.8f+j*2,7);break;
 case 7:{ // a dragon on the wing; the colour is fixed per dragon
  static const int hue[]={0x8a2f24,0x3d7a3a,0x2a5fb8,0xe4eef4,0xa9763a,0xb9c3cf};
  dragon(p+Y*(sinf(phase*.6f)*2.5f*size),yaw,1.25f*size,rgb(hue[salt%6]),phase*2.5f);
 }break;
 case 8:{ // a cloud giant castle adrift
  cumulus(p,34*size);tower(p+Y*4*size,36*size,9*size,white,slate);
  for(int j=0;j<5;j++)tower(p+rad(j*tau/5+yaw,18*size,3*size),20*size,4.2f*size,white,slate);
  for(int j=0;j<4;j++)banner(p+rad(j*tau/4,9*size,40*size),rgb(0x6f86c9),1.8f*size);
 }break;
 case 9:{ // merchant cog
  V q=p;q.y=y+.7f+.3f*sinf(phase*1.3f);hull(q,1.5f,yaw,wood);
  for(int i=0;i<4;i++)actor(q+Y*1.55f+v*(i*1.6f-2.4f),yaw+1.2f,1,i%2?red:slate,phase+i);
  for(int j=0;j<22;j++)flare(q-v*(9+j*.5f)+u*((j%2?1:-1)*(1.8f+j*.14f)),snow,1.8f,.34f,1);
 }break;
 case 10:{ // longship of the Northlanders
  V q=p;q.y=y+.6f+.3f*sinf(phase*1.3f);hull(q,1.9f,yaw,rgb(0x4a3a30));
  for(int i=0;i<5;i++)actor(q+Y*1.8f+v*(i*2.2f-4.4f),yaw,1,i%2?rgb(0x5a4a3a):slate,phase+i);
  for(int j=0;j<26;j++)flare(q-v*(11+j*.55f)+u*((j%2?1:-1)*(2.2f+j*.15f)),snow,2,.34f,1);
 }break;
 case 11:for(int j=0;j<3;j++){ // griffon riders in a wedge
  V q=p+u*(j*9-9)-v*(abs(j-1)*7)+Y*(1.5f*sinf(phase+j));
  raptor(q,yaw,1.5f,rgb(0x8a6a3c),phase*4+j*1.3f,1);actor(q+Y*.5f,yaw,.9f,rgb(0x1f3d7a),.3f);
 }break;
 case 12:{walkers(7+salt%4,9,1.08f,rgb(0x4a3f33),rgb(0x6a2f26),1.6f,5.5f);actor(on(0,3),yaw,1.3f,black,phase*5,9);banner(on(1,3)+Y*1.2f,rgb(0x7a1d18),.9f);}break;
 case 13:{walkers(5,0,1.08f,rgb(0x7a6248),rgb(0x8c8474),1.7f,5);for(int j=0;j<2;j++)brute(on(j?4:-4,3),yaw,1,rgb(0x8f8f8a),phase*6+j,1);}break;
 case 14:for(int j=0;j<8;j++)beast(on(R(-9,9),R(-12,6)),yaw+R(-.2f,.2f),1.6f,j%3?wood:stone,phase*5+j,true);break;
 case 15:for(int j=0;j<3+int(salt%2);j++)brute(on(j*9-12,R(-8,8)),yaw,j==3?1.5f:2.6f,rgb(0x5a4030)*R(.85f,1.15f),phase*2.2f+j,2);break;
 case 16:for(int j=0;j<5+int(salt%3);j++)brute(on(R(-7,7),R(-9,5)),yaw+R(-.15f,.15f),1.05f,size>1.5f?snow:rgb(0x77736c),phase*7+j,1);break;
 case 17:for(int j=0;j<1+int(salt%2);j++)actor(on(j*4,j*-3),yaw,1.75f,white,phase*3+j,13);break;
 case 18:worm(on(0,0),yaw,1.6f,rgb(0x8fb3c9),phase,true);break;
 case 19:treant(on(0,0),yaw,1.6f,phase*1.6f);if(salt&1)treant(on(9,-6),yaw+.3f,1.25f,phase*1.6f+2);break;
 case 20:for(int j=0;j<2+int(salt%2);j++)actor(on(j*3.4f-2,-j*3),yaw,2.2f,rgb(0x4d5a3a),phase*3.4f+j*2,14);break;
 case 21:for(int j=0;j<2+int(salt%3);j++)actor(on(j*3.2f-3,-j*2.6f),yaw,1.95f,rgb(0x5a4a33),phase*3+j*2,10);break;
 case 22:{walkers(6,11,.82f,rgb(0x6d6f78),rgb(0x8a3b2a),1.2f,6);banner(on(0,2)+Y*.8f,gold,.7f);}break;
 case 23:walkers(4,12,1.02f,rgb(0x2f5a3a),rgb(0x4a6a44),1.5f,5);break;
 case 24:{float old=T;T=phase;airborne(p);T=old;}break;
 case 25:for(int i=0;i<3;i++){ // whales
  V q=p+u*(i*7)+v*(i*-9);float h=max(0.f,sinf(phase*.9f+i*2.6f));q.y=y-1+h*2;
  orb(q,{1.6f,1.4f,5.2f},slate,10,7,yaw);V tail=q-v*5+Y*h*2;
  for(int k:{-1,1})tri(q-v*3,tail+u*k*2.4f-v*1.1f,tail-Y,slate);
  for(int j=0;j<10;j++)flare(q+Y*(1.6f+h*R(1,6))+u*R(-1,1),white,1.5f,h*.5f,1);
 }break;
 case 26:for(int j=0;j<2+int(salt%2);j++)brute(on(j*3-2,-j*4),yaw,1.15f,size>1.5f?snow:rgb(0xa08a64),phase*7+j*2,4);break;
 case 27:twister(on(0,0),1.5f*size,phase,haze*.9f);break;
 case 28:raptor(p+Y*(3*sinf(phase*.4f)),yaw,6.5f,rgb(0x6a5236),phase*1.4f,0);break;
 case 29:dragon(p+Y*sinf(phase)*1.5f,yaw,.5f,rgb(0x6b5d4a),phase*3.3f);break;
 case 30:{V q=p+Y*sinf(phase);raptor(q,yaw,1.7f,rgb(0x8a3d2a),phase*4,1);for(int j=0;j<6;j++)rod(q-v*3.2f+Y*.2f,q-v*3.5f+rad(j,.5f,.4f),.05f,0,dark,4);}break;
 case 31:worm(on(0,0),yaw,2.6f,rgb(0x6d3f7a),phase*.8f,false);break;
 case 32:{walkers(6+salt%3,4,.7f,rgb(0x4f4a2f),rgb(0x5f3a2a),1.1f,7);brute(on(0,3),yaw,1.1f,rgb(0x5d5a55),phase*7,1);}break;
 case 33:turtle(V(x,y-.4f,z),yaw,1.5f,phase);break;
 case 34:for(int j=0;j<3;j++)raptor(p+u*(j*14-14)+Y*(j*4+2*sinf(phase+j)),yaw,1.2f,rgb(0x5a4632),phase*3+j,0);break;
 case 35:for(int j=0;j<3+int(salt%2);j++)brute(on(j*4-4,-j*3),yaw,1.5f,size>1.5f?snow:rgb(0x5a4433),phase*4+j,5);break;
 }
 idx=34;val(flash);val(sprites.len);val(lights.len);info[70]=tags.len;
 return nv-base;
}
