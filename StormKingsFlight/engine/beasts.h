// Bestiary. Every creature is built from the same rods and orbs as the rest of the world
// and takes a phase, so it walks, flaps or coils wherever it is drawn.

// Four-legged: 1 wolf, 2 mammoth, 3 horse, 4 great cat, 5 bear.
void brute(V p,float yaw,float s,V col,float step,int type){
 Mat hide(4);
 V a=X.rot(yaw)*s,d=Z.rot(yaw)*s,b=Y*s;
 float tall=type==3?1.16f:type==2?1.34f:type==4?.6f:type==5?.8f:.68f,len=type==2?.95f:type==4?.86f:.78f;
 float girth=type==2?.62f:type==5?.48f:type==3?.36f:.28f;
 V body=p+b*tall;
 orb(body,V(girth,girth*1.05f,len)*s,col,8,5,yaw);
 V neck=body+d*(len*.8f)+b*(type==3?.42f:.12f),head=neck+d*(type==3?.36f:.3f)+b*(type==3?.34f:type==4?.02f:.06f);
 rod(body+d*len*.55f+b*.1f,head,girth*.62f*s,girth*.45f*s,col*.95f,7);
 orb(head,V(.21f,.2f,.3f)*s*(type==2?1.7f:1),col*.9f,7,4,yaw);
 if(type==2){
  // Trunk and tusks.
  V t0=head+d*.5f,q=t0;
  for(int i=1;i<=5;i++){V r=t0+d*(.1f*i+.05f*sinf(step*.5f+i))-b*(.3f*i);rod(q,r,(.16f-.02f*i)*s,(.14f-.02f*i)*s,col*.8f,6);q=r;}
  for(int k:{-1,1}){V r=head+a*k*.28f-b*.2f+d*.3f,m=r+d*.9f-b*.35f+a*k*.2f;rod(r,m,.09f*s,.05f*s,white,6);rod(m,r+d*1.5f+b*.1f+a*k*.1f,.05f*s,0,white,6);}
  for(int k:{-1,1})tri(head+a*k*.3f+b*.2f,head+a*k*.75f-b*.25f-d*.1f,head+a*k*.3f-b*.3f,col*.85f);
 }else{
  orb(head+d*.26f-b*.06f,V(.11f,.1f,.18f)*s,type==3?col*.7f:dark,6,3,yaw);
  for(int k:{-1,1}){V e=head+a*k*.13f+b*.17f;rod(e,e+a*k*.06f+b*.2f,.07f*s,0,col*.8f,5);}
 }
 if(type==3)for(int i=0;i<5;i++){V m=mix(neck,head,i/5.f)+b*.16f;rod(m,m-d*.14f+b*.1f,.08f*s,0,dark,4);}
 V rump=body-d*len*.95f+b*.1f;
 float tl=type==4?1.05f:type==1?.62f:type==3?.7f:type==2?.5f:.16f;
 V mid=rump-d*tl*.6f+b*(type==1?.1f:-.25f)+a*(.12f*sinf(step*.7f));
 rod(rump,mid,.07f*s,.05f*s,type==3?dark:col*.85f,5);
 if(tl>.4f)rod(mid,rump-d*tl+b*(type==4?.05f:-.5f),.05f*s,0,type==3?dark:col*.7f,5);
 for(int k:{-1,1})for(int j:{-1,1}){
  float ph=step+(k*j>0?0:pi);
  V hip=body+a*k*girth*.62f+d*j*len*.62f-b*girth*.5f;
  V foot=p+a*k*girth*.62f+d*(j*len*.62f+sinf(ph)*.3f)+b*(.05f+.12f*max(0.f,cosf(ph)));
  V knee=mix(hip,foot,.5f)+d*(j>0?.06f:-.1f);
  float th=type==2?.2f:type==5?.15f:.085f;
  rod(hip,knee,th*1.25f*s,th*s,col*.9f,6);rod(knee,foot,th*s,th*.8f*s,type==3||type==2?col*.7f:dark,6);
 }
 flare(p+Y*.04f,V(26,18,28),.7f*s*(girth+.5f),.4f,1);
}
// Winged: 0 great eagle or roc, 1 griffon and its darker cousins.
void raptor(V p,float yaw,float s,V col,float phase,int type){
 Mat hide(4);
 V a=X.rot(yaw)*s,d=Z.rot(yaw)*s,b=Y*s,pelt=rgb(0xb98a4e);
 float flap=sinf(phase);
 orb(p,V(.42f,.4f,type?1.05f:.8f)*s,type?pelt:col,8,5,yaw);
 V head=p+d*(type?1.1f:.85f)+b*.28f;
 orb(head,V(.24f,.25f,.3f)*s,type?white:col*1.2f,7,4,yaw);
 rod(head+d*.22f,head+d*.52f-b*.12f,.1f*s,0,gold,5);
 for(int k:{-1,1}){
  V root=p+a*k*.34f+b*.18f+d*.2f,wrist=root+a*k*1.7f+b*(.2f+flap*1.1f)-d*.1f,tip=wrist+a*k*1.9f+b*(flap*1.6f-.1f)-d*.5f;
  rod(root,wrist,.13f*s,.09f*s,col,5);rod(wrist,tip,.09f*s,.03f*s,col,5);
  for(int i=0;i<5;i++){
   float f=i/4.f;V e0=mix(root,wrist,f),e1=mix(wrist,tip,f);
   tri(e0,mix(root,wrist,min(1.f,f+.25f)),e0-d*(1.1f-.3f*f)-b*.05f,col*(.75f+.1f*i));
   tri(e1,mix(wrist,tip,min(1.f,f+.25f)),e1-d*(1.25f-.9f*f)-b*.05f,col*(.6f+.1f*i));
  }
 }
 if(type){
  rod(p-d*.95f,p-d*1.9f-b*.2f,.07f*s,.04f*s,pelt,5);orb(p-d*1.95f-b*.2f,V(.1f)*s,dark,5,3);
  for(int k:{-1,1})for(int j:{-1,1}){V hip=p+a*k*.25f+d*j*.6f-b*.2f;rod(hip,hip-b*.55f-d*.25f,.11f*s,.06f*s,j>0?gold:pelt,5);}
 }else for(int i=-2;i<=2;i++)tri(p-d*.6f,p-d*1.5f+a*(i*.22f-.12f),p-d*1.5f+a*(i*.22f+.12f),col*.8f);
}
// A body arching out of the ground: the remorhaz of the ice with its glowing back, or the worm of the sands.
void worm(V p,float yaw,float s,V col,float phase,bool hot){
 Mat hide(4);
 V d=Z.rot(yaw)*s,a=X.rot(yaw)*s;V q=p-Y*s*1.5f-d*4.5f;
 for(int i=1;i<=14;i++){
  float u=i/14.f;
  V r=p+d*(u*9-4.5f+.5f*sinf(phase+u*5))+Y*s*(sinf(u*pi*.92f)*(3.2f+.5f*sinf(phase*.7f))-1.2f)+a*(.6f*sinf(phase*.9f+u*7));
  float w=(1.05f-.5f*u)*s*.55f;
  rod(q,r,w*1.08f,w,col*(i%2?1.f:.82f),8);
  if(hot&&i>1&&i<13)orb(mix(q,r,.5f)+Y*w*.9f,V(w*.5f,w*.35f,w*.5f),fire,6,3);
  if(i%2==0&&i<13)for(int k:{-1,1})rod(r,r+a*k*(w/s+.5f)-Y*s*.5f,w*.18f,0,dark,4);
  q=r;
 }
 orb(q,V(.6f,.5f,.75f)*s,col*.9f,8,5,yaw);
 for(int k:{-1,1}){
  rod(q+a*k*.3f+d*.5f,q+a*k*.12f+d*1.25f-Y*s*.15f,.14f*s,0,hot?white:rgb(0xe9d9a0),5);
  orb(q+a*k*.32f+d*.35f+Y*s*.22f,V(.1f*s),hot?fire:black,5,3);
 }
 if(hot)flare(p+Y*s*2,fire,s*5,.2f);
 for(int j=0;j<9;j++)flare(p-d*4.5f+rad(j*.7f,s*1.2f)+Y*s*.3f,haze,s*1.4f,.3f,1);
}
void treant(V p,float yaw,float s,float phase){
 V a=X.rot(yaw)*s,d=Z.rot(yaw)*s,b=Y*s;float sw=sinf(phase);
 V hip=p+b*2.2f,top=p+b*5.2f+d*.2f;
 rod(hip,top,.75f*s,.55f*s,wood,8);
 for(int k:{-1,1}){
  V foot=p+a*k*.7f+d*(k*sw*.9f),knee=mix(hip,foot,.5f)+d*.4f;
  rod(hip+a*k*.4f,knee,.42f*s,.34f*s,wood*.9f,6);rod(knee,foot,.34f*s,.5f*s,wood*.8f,6);
  V sh=top-b*.9f+a*k*.6f,el=sh+a*k*1.5f-b*(.9f-k*sw*.5f)+d*.5f,ha=el+a*k*.5f-b*1.3f+d*(.6f+k*sw*.6f);
  rod(sh,el,.33f*s,.26f*s,wood,6);rod(el,ha,.26f*s,.12f*s,wood*.9f,6);
  for(int i=0;i<3;i++)rod(ha,ha+rad(yaw+i*2.1f,.5f*s,-.5f*s),.07f*s,0,wood,4);
  orb(top+b*.15f+a*k*.24f+d*.5f,V(.09f*s),V(170,420,90),5,3);
 }
 Mat leaf(2,.6f);
 for(int i=0;i<7;i++)rock(top+b*(1.1f+.5f*sinf(i*2.f))+rad(i*.9f,1.35f*s),V(1.2f,1,1.2f)*s,i%2?rgb(0x3f6b34):rgb(0x5d7f2e),6);
}
void twister(V p,float s,float phase,V col){
 for(int i=0;i<26;i++){float u=i/26.f,r=s*(.4f+2.6f*u*u);flare(p+rad(phase*3+i*1.7f,r,u*s*9),col,s*(.8f+1.9f*u),.3f,1);}
}
// Dragon turtle: a shell like a reef and a beaked head.
void turtle(V p,float yaw,float s,float phase){
 Mat hide(4);
 V a=X.rot(yaw)*s,d=Z.rot(yaw)*s,scale=rgb(0x4d7a68);
 orb(p,V(3.2f,1.5f,4.3f)*s,rgb(0x3b5e52),10,6,yaw);
 for(int i=0;i<9;i++)rod(p+d*(i-4)*.8f+Y*s*1.2f,p+d*(i-4)*.8f+Y*s*(2.1f+.3f*(i%2)),.38f*s,0,rgb(0x6f8a4a),5);
 V head=p+d*5.4f+Y*s*(.6f+.25f*sinf(phase));
 rod(p+d*3.6f,head,.95f*s,.75f*s,scale,8);orb(head,V(.95f,.8f,1.3f)*s,scale,8,5,yaw);
 rod(head+d,head+d*1.9f-Y*s*.4f,.45f*s,0,gold*.8f,6);
 for(int k:{-1,1}){
  orb(head+a*k*.6f+Y*s*.35f+d*.5f,V(.15f*s),fire,5,3);
  tri(p+a*k*2.6f+d*2,p+a*k*5.2f+d*(1.2f+sinf(phase+k)),p+a*k*2.8f+d*.4f,scale);
  tri(p+a*k*2.6f-d*2.2f,p+a*k*4.6f-d*(3.2f+sinf(phase+k)),p+a*k*2.2f-d*3.4f,scale);
 }
 for(int j=0;j<14;j++)flare(p+rad(j*.45f+yaw,s*4.6f)+Y*.2f,snow,s*1.6f,.3f,1);
}
// Axe beak: a tall flightless bird with a wedge of a beak. Orcs ride them into Triboar.
void axebeak(V p,float yaw,float s,float phase){
 Mat hide(4);
 V a=X.rot(yaw)*s,d=Z.rot(yaw)*s,b=Y*s,plume=rgb(0x8c6b3f);
 V body=p+b*1.12f;
 orb(body,V(.3f,.34f,.52f)*s,plume,8,5,yaw);
 V neck=body+d*.4f+b*.18f,head=neck+d*.22f+b*.66f;
 rod(neck,head,.12f*s,.08f*s,plume*.92f,6);
 orb(head,V(.12f,.13f,.16f)*s,plume*1.08f,6,4,yaw);
 V tip=head+d*.46f-b*.12f;
 for(int k:{-1,1}){
  tri(head+b*.13f+d*.08f,tip,head+a*k*.04f+d*.1f,gold);tri(head-b*.15f+d*.08f,tip,head+a*k*.04f+d*.1f,gold*.8f);
  float ph=phase+(k>0?0:pi);
  V hip=body+a*k*.15f-b*.2f,foot=p+a*k*.15f+d*(sinf(ph)*.38f)+b*(.04f+.14f*max(0.f,cosf(ph)));
  V knee=mix(hip,foot,.5f)-d*.15f;
  rod(hip,knee,.1f*s,.055f*s,plume*.8f,5);rod(knee,foot,.045f*s,.04f*s,gold*.7f,5);
  tri(body-d*.42f+b*.1f,body-d*.95f+b*.34f+a*k*.22f,body-d*.9f+b*.05f,plume*.78f);
 }
 flare(p+Y*.04f,V(26,18,28),.6f*s,.4f,1);
}
// Magmin: a crust of black rock around a small fire.
void magmin(V p,float yaw,float s,float phase){
 V a=X.rot(yaw)*s,d=Z.rot(yaw)*s,b=Y*s,crust=rgb(0x2b1d1c);
 V body=p+b*(.46f+.1f*fabsf(sinf(phase)));
 {Mat hide(4);
 orb(body,V(.22f,.26f,.2f)*s,crust,7,4,yaw);
 for(int k:{-1,1}){
  rod(body-b*.18f+a*k*.1f,p+a*k*.12f+d*(k*.18f*sinf(phase)),.065f*s,.05f*s,crust,5);
  rod(body+a*k*.2f+b*.08f,body+a*k*.36f-b*.1f+d*.12f,.055f*s,.04f*s,crust,5);
 }}
 Mat flame(6);
 orb(body+b*.36f,V(.17f,.19f,.17f)*s,fire,6,4,yaw);
 rod(body+b*.48f,body+b*(.84f+.08f*sinf(phase*3)),.1f*s,0,V(391,91,8),5);
 flare(body+b*.4f,fire,1.1f*s,.28f);
}
