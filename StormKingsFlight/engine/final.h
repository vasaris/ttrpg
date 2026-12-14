void shell(V p,float h){
 V prev=p;
 for(int i=0;i<16;i++){
 float a=i*.74,u=i/16.f;
 V q=p+rad(a,h*(.156f-.15f*u),u*h);float w=h*(.18f-.161f*u);
 rod(prev,q,w,w*.81,white,12);rod(q,q+rad(a,h*.14*(1-u),h*.095),w*.31,0,white);
 orb(q-rad(a,w*.84),w*.27,ice,7,4);prev=q;}
}
void undersea(){
 floorland(rgb(0x618074));
 V p(0,0,85);
 for(int j=0;j<24;j++){
 float a=tau*j/24;
 if(cosf(a)<-.68f)continue;
 V q=p+rad(a,31,-2);
 shell(q,19+16*R());
 }
 for(int k:{-1,1}){
 for(int j=0;j<6;j++){
 V q(k*(13.f+1.2f*sinf(j)),0,j*14.f);
 pillar(q,18,2.91,rgb(0x89b79c));
 orb(q+Y*18.91,1.79,ice);flare(q+Y*19,ice,5,.39);
 if(j%2)arch({0,14,j*14.f},11.32,1.7,2.68,gold,.95);}
 for(int j=0;j<15;j++){
 float h=9+18*pow4(j/14.f);V q(k*(j*.87+.41),0,84-7*sq(j*.071f));
 cyl(q,h,.499,.398,(j%2?rgb(0xec6856):rgb(0xf79768)));
 cyl(q+Y*(h-1),1.29,.44,.74,gold);
 orb(q+Y*(h+.6),.57,fire);flare(q+Y*(h+.6),fire,2.43,.47);}
 for(int j=0;j<6;j++)shell({k*R(18,36),-2,R(4,55)},R(9,26));}
 for(int i=0;i<470;i++){
 float x=R(4,35)*(i%2?1:-1),z=R(0,109);V p=ground(x,z);float r=R(.27,3.57);
 V c=i%3?rgb(0xed6265):rgb(0xee9fc4);
 if(i%3){for(int j=0;j<6;j++){V q=p+rad(R(0,tau),r*R(.29,.93),r*R(.42,1.31));
 rod(p,q,r*.102,r*.083,c,5);rod(q,q+Y*r*.53,r*.085,r*.041,c,5);rod(mix(q,p,.39f),q+X*r*.43,r*.061,0,c,5);}}
 else rock(p,V(r),rgb(0x335e77));
 }
 for(int i=0;i<5;i++){V q(-6+i*3.f,0,69.f+i*1.1f);lady=i>0&&i<4;actor(q,pi,4.61,i%2?gold:rgb(0x4c839d),0,6);lady=false;}
}
void fish(V p,float a,float s,V c){
 V d=Z.rot(a)*s;orb(p,V(.23,.49,1)*s,c,6,4,a);
 tri(p-d*.76,p-d*1.53+Y*s*.53,p-d*1.53-Y*s*.41,c);
 tri(p+d*.14,p-d*.7,p-d*.29+Y*s*.74,c);
 for(int k:{-1,1}){
 V u=X.rot(a)*k*s;
 tri(p+u*.14,p+u*.18-d*.39,p+u*.76-d*.49,c*.81f);
 if(s>1)orb(p+d*.51+u*.177+Y*.17*s,s*.061,ice,6,3);}
}
void yartar(){
 mountains(4);floorland(rgb(0x4e5432));
 for(int k:{-1,1}){
 box({k*26.f,0,55},{10,5,142},stone*.57);
 for(int j=0;j<14;j++){
 V q(26.f*k,2.5,9*j-4);
 house(q,1,-k*1.57,2+j%3,false,false);
 street(q-X*k*5.1f-Z*2);
 house(q+X*k*12,1.29,-k*1.57,4,false,false);
 if(j%4==0)tower(q+X*k*18,23,4.12,stone,slate);
 }
 tower({k*19.f,1,107},28,4.2,stone,slate);}
 arch({0,0,106},17.9,3.47,6,stone,.82);
 box({0,17.08,106},{50,1.7,6},stone);
 V p(1,1.22,55);hull(p,2.51,0,wood,false);
 for(int j=0;j<2;j++){
 float h=5+j*3.31;
 box(p+Y*h,V(9-j*3,3.31,23-j*4),red);
 box(p+Y*(h+1.71),V(11-j*3,.38,25-j*4),gold);
 for(int k:{-1,1}){
 for(int i=0;i<9-j*2;i++){
 V q=p+V(k*(4.54f-1.5f*j),h,(i-4+j)*2.54f);
 box(q,V(.12,1.82,1.56),fire);
 box(q+X*k*.074,V(.08,2.01,.1),wood);
 line(q-X*k*.09+Z+Y*1.61,q-X*k*.09+Z-Y*1.61,.121,gold);
 flare(q+X*k*.23,fire,2.13,.26);}
 for(int i=-2+j;i<=2-j;i++){
 V q=p+V(i*1.78f,h,k*(11.55f-2*j));box(q,V(1,1.63,.11),fire);flare(q,fire,2.52,.39);}
 }
 }
 for(int k:{-1,1})for(int i=-10;i<=10;i++){
 V q=p+V(k*3.8,12.22f+1.72f*sq(i*.1f),i*1.11f);
 if(abs(i)==10)line(q,q-Y*4.3,.096,gold);
 if(i<10)line(q,q+Z*1.11+Y*(.034*i+.017),.031,wood);
 orb(q,.185,i%3?fire:ice,7,4);flare(q,i%3?fire:ice,1.26,.52);}
}
void islands(){
 for(int i=0;i<66;i++){
 float x=R(id==18?22:52,109)*(i%2?1:-1);
 V p(x,-3,R(14,154));
 float h=R(5,35);rock(p,V(R(5,11),h,R(4,11)),rgb(0x3f344f),8);
 }
 if(id==18){rock({-14,-3,71},{14,29,14},slate);tower({-16,19,72},13,2.21,stone,slate);flare({-15,31,70},fire,8,.8);}
 if(id==19){
 V p(0,1.5,72);hull(p,2.31,2.76,black);
 orb(p+V(5,1,-15),V(5.4,3.8,5.61),rgb(0x603659),12,7);
 for(int k=0;k<8;k++){
 V q(5+(k-3.5f)*1.2f,2,56);
 for(int j=1;j<8;j++){V r=V(5+(k-3.5f)*(1.2+j*.45)+sinf(j),2-j*.42f,-j*1.5f+56);rod(q,r,.98-j*.09,.88-j*.094,black);q=r;}}
 for(int k:{-1,1}){V m=p+V(5+2.87*k,1.39,-19.29);orb(m,V(.92,.64,.7),fire);flare(m,fire,3,.88);}
 for(int j=0;j<12;j++)actor(p+V(R(-3,3),2.65,R(-7,7)),pi,1,red,T,0);
 }
}
void desert(){
 floorland(rgb(0xdf9b5d));mountains(3);
 V c(0,0,81);
 if(id==20){
 for(int j=0;j<49;j++){
 V p(R(11,95)*(j%2?1:-1),-1,R(0,162));
 if(j%5==0){hull(p+Y*3,R(1.67,2.81),R(-.83,.83),stone,false);}
 else if(j%3){float h=R(8,25);pillar(p,h,R(1.05,3.5),rgb(0xd3a16f));}
 else rock(p,{8,11,8},rgb(0xb56442));}
 for(int k:{-1,1}){pillar({k*10.6f,0,67},24,2.54,stone);tower({k*16.f,0,125},35,5.4,rgb(0xcda473),stone,false);}
 arch({0,19,67},9.47,2.52,3.52,stone,.69);runes({0,19,65.12},10.69,fire);
 }else{
 for(int j=0;j<64;j++){
 float a=tau*j/64;
 if(cosf(a)<-.8f&&j%4!=0)continue;
 for(int i=0;i<13;i++){
 float y=2.4+i*.85+.85*cosf(j*4.f);float r=20+i*1.2;
 V q=c+rad(a,r,y*.5);box(q,V(4,y,1.49),rgb(0xc09374)*R(.77,1.18),a);}
 if(j%2==0){
 V q=c+rad(a,36.5f);float h=R(16,26);
 pillar(q,h,1.49,stone*.82);
 if(j%6)box(q+Y*h,{7.52,1.39,3.5},stone*.73,a);
 if(j%4==0)dragon(q+Y*(h+1.75),a+pi,.46,stone,.09);}
 }
 for(int i=0;i<14;i++){
 float a=i*2.4;V p=c+rad(a,11,2);
 if(i%3==0)actor(p,a+pi,4.8,slate,.1,1);
 else actor(p,a+pi,1.18,i%2?red:wood,.1);}
 for(int i=0;i<136;i++){float a=i*2.38f;rock(c+rad(a,R(11,20),2),V(R(.4,1.66)),rgb(0xad7357));}
 }
}
void bolt(V a,V b,V col,int depth,float r){
 if(depth==0){line(a,b,r,col);flare(a,col,3,.28);return;}
 float d=(a-b).norm();V m=mix(a,b,.5f)+V(R(-.13,.13),R(-.085,.085),R(-.12,.12))*d;
 bolt(a,m,col,depth-1,r);bolt(m,b,col,depth-1,r);
 if(depth>2&&R()<.45)bolt(m,m+V(R(-.37,.37),-.34,R(-.16,.16))*d,col,depth-2,r*.48);
}
void thunder(float when,V p){
 float d=T-when;
 if(d<0||d>1)return;
 flash+=.61*sm(.52,0,d)+.24*sm(.19,0,abs(d-.23));
 if(d<.38)bolt(p+Y*97+X*12,p,V(324,425,620)*sm(.52,.13,d),6,.171);
}
void firework(V p,V c,float a){
 if(a<0||a>3.1)return;
 unsigned o=seed;seed=uint32_t(p.z*239);
 for(int i=0;i<92;i++){
 V v=V(R(-1,1),R(-1,1),R(-1,1)).unit()*R(3.4,10);V q=p+v*(a*(1-.159*a))-Y*a*a*1.67;
 float w=sm(3.1,1.15,a)*R(.45,1.2);flare(q,c,1.41,w*.93);
 rod(q,q-v*.13+Y*.26*a,.102*w,.016,c*w,4);}
 seed=o;}
void kraken(V p,int k,float h,float phase){
 V v=p-Y*3;
 for(int i=1;i<=23;i++){
 float a=i/23.f;float u=1.81*a+.47*sinf(T*.8+phase)*a;
 V q=p+V(k*(5*sinf(3.7*a)-7*a*a+2*sinf(phase+a*5+T)*a),h*(sinf(u)+.19*sinf(2.11*u))-.65,a*4+cosf(T+phase)*4*a);
 float w=2.28f*(1-a*.98);
 rod(v,q,w+.17,w,rgb(0x793868),11);
 if(i<22){V l=mix(v,q,.5f)-Z*w*.916-X*w*.23*k;orb(l,V(.41,.46,.24)*w,rgb(0xe59187),7,4);orb(l-Z*w*.21,V(.24,.26,.114)*w,wood,6,3);}
 v=q;}
 for(int j=0;j<16;j++){V q=p+rad(tau*j/16,2.68+cosf(6*T+j*3.f),.21);flare(q,snow,1.6,.25*sm(0,8,h),1);}}
void climax(){if(id==16)undersea();else if(id==17)yartar();else if(id<20)islands();else desert();}
void flyEnd(){
 if(id==16){
 cam=curve({-5,5,-3},{11,14,34},{-9,3,47},{1,15,61},t);
 look={-2.46f*cosf(t*8),10.3f+2.8f*cosf(t*6),cam.z+23};bank=.17f*sinf(t*7);
 for(int i=0;i<83;i++){
 float a=i%2?-1:1;V q={a*(T*4-21)+R(-9,9),R(6,12)+sinf(T+i),R(26,54)+a*11};
 fish(q,a*1.49f+.27f*sinf(T*5+i),R(.22,.66),i%3?gold:rgb(0x559ddb));}
 for(int j=0;j<4;j++){V p(24-T*6+j*9,17+1.64f*sinf(j+T),54+j*7);fish(p,-1.86,3.21,slate);}
 tag({-3,9.5f,70.1f},18);tag({0,9.9f,71.2f},17);tag({3,9.5f,72.3f},19);
 for(int j=0;j<8;j++){V p(-8+j*4.f,29,49+j);for(int i=0;i<18;i++)flare(p-Y*i+X*(i*.41f+sinf(T+j)),V(49,177,194),3.6,.041f);}
 }
 if(id==17){
 cam=curve({-6,2,-4},{-16,5,37},{-17,17,64},{2,17,91},t);
 look=curve({6,7,43},{-2,7,55},{5,10,68},{11,13,56},t);
 bank=.131*sinf(6*t);
 for(int i=0;i<10;i++)for(int k:{-1,1}){
 float a=T*1.86f+i;V q(1+(i%2?-1.74:1.74),11.27,48+i/2*3.3f);
 actor(q+rad(a,.73*k),a+(k==1?pi:0),1,k==1?red:i%2?white:slate,T*4+i);}
 for(int j=0;j<22;j++)actor({j%2?22.f:-22.f,2.54f,R(12,97)+T},0,1,j%2?red:gold,T*4+j);
 firework({9,19,82},fire,T-.45);firework({-9,23,87},ice,T-1.39);firework({22,24,63},V(470,90,98),T-3.48);firework({22,19,47},fire,T-6.11);
 }
 if(id==18){
 cam=curve({-3,4,-4},{8,1,37},{4,5,68},{1,16,111},t);look={5*cosf(t*7),6+5*t,cam.z+24};
 bank=.187*sinf(9*t);thunder(1.63,{-27,0,121});thunder(4.35,{23,0,129});
 }
 if(id==19){
 cam=curve({-10,3,-5},{14,6,26},{68,15,69},{35,36,119},t);
 look={1,12-4*sinf(6*t),71};bank=.163*cosf(t*8);
 for(int j=0;j<7;j++){float a=tau*j/7;
 kraken(rad(a,28)+Z*73,j%2?1:-1,(14+7*sinf(j*5+T*1.32))*sm(j*.6,j*.6+1.9,T),j);}
 thunder(.21,{-21,0,107});thunder(3.94,{-9,0,95});thunder(7.14,{-41,0,71});tag({0,19,73},20);
 }
 if(id==20){
 cam=curve({-4,19,-5},{12,22,35},{-12,14,81},{5,35,131},t);look={-5*sinf(t*9),11+4*sinf(t*8),cam.z+29};bank=.19*sinf(7*t);
 birds({32-T*7,24-t*8,71},6,2.8);
 for(int j=0;j<14;j++){V q=ground(-6+T*1.17+j*1.19,81+j*1.54);beast(q,pi*.52,1.71,wood,T*3+j,false);actor(q+Y*1.28f,pi*.5,1.13,j%2?red:slate,.32);}
 }
 if(id==21){
 cam=curve({-24,14,-14},{36,29,39},{-115,48,90},{1,52,168},t);
 look=curve({-4,15,55},{-7,28,80},{3,18,91},{0,31,89},t);bank=.128*sinf(t*tau);
 V q=curve({39,35,120},{-36,29,60},{-4,22,57},{16,46,127},t);
 q+=Y*(2.31f*sinf(T*1.81));
 V d=curve({39,35,120},{-36,29,60},{-4,22,57},{16,46,127},t+.01f)-q;
 dragon(q,atan2f(d.x,d.z),1.99,V(35,107,241),T*2.33);tag(q+Y*6,21);
 thunder(1.99,{-31,1,137});thunder(6.75,{11,4,67});thunder(10.43,{35,1,31});
 }
}

