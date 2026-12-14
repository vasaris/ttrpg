List<V,512> mills;
void banner(V p,V c,float s){
 cyl(p,s*3,.065f*s,.046f*s,gold,6);
 V a=p+Y*2.89*s;
 for(int i=1;i<=8;i++){
 V b=p+V(.315f*i,2.92f-.19f*sinf(i*.72f-T*2),.26f*cosf(i*.76f-T*3))*s;
 quad(a,b,b-Y*s*(1.11f-i*.101f),a-Y*s*(1.21f-i*.101f),c);a=b;}
}
void house(V p,float s,float a=0,int floors=2,bool frost=false,bool detail=true){
 V u=X.rot(a)*s,v=Y*s,w=Z.rot(a)*s;
 auto q=[&](float x,float y,float z){return p+u*x+v*y+w*z;};
 auto block=[&](V m,V e,V c){box(m,e*s,c,a);};
 V roof=frost?snow:(R()<.44?rgb(0x994631):rgb(0x4e4c58))*R(.73,1.28);
 V wall=rgb(0xc5aa84)*R(.73,1.16);
 float h=floors*2.98f;
 block(q(0,h*.5f-.12,0),V(6,h+.24f,7.9),wall);
 block(q(0,.21,0),V(6.21,.58,8.06),stone*.77f);
 for(int k:{-1,1}){
 tri(q(-3,h,k*3.963),q(3,h,k*3.963),q(0,h+3.2,k*3.963),wall);
 {Surf tiles(roofing(roof));quad(q(0,h+3.29,-4.51),q(k*3.6,h-.35,-4.51),q(k*3.6,h-.35,4.51),q(0,h+3.29,4.51),roof);}
 block(q(k*3.53,h-.36,0),V(.24,.26,9.12),wood);
 for(int l:{-1,1}){
 line(q(0,h+3.34,l*4.52),q(k*3.7,h-.41,l*4.52),.145*s,dark);
 block(q(k*2.95,h*.5,l*3.93),V(.24,h+.39f,.26),wood);}
 for(int i=0;i<floors;i++){
 float y=1.61f+i*2.98f;
 for(int l:{-1,1}){
 V m=q(l*1.85,y,k*3.99);block(m,V(1.03,1.4,.11),wood*.56f);
 {Mat pane(5);block(m+w*k*.063,V(.77,1.16,.093),R()>.21?fire:slate);}
 if(detail){block(m+w*k*.13,V(.078,1.22,.055),wood);block(m+w*k*.121,V(.85,.077,.04),wood);}
 V b=q(k*3.025,y,l*2.27);block(b,V(.17,1.37,1.05),wood*.57f);
 {Mat pane(5);block(b+u*(k*.077),V(.086,1.11,.78),R()>.39?fire:slate);}if(detail)block(b+u*(k*.139),V(.046,1.2,.087),wood);
 }
 block(q(0,y+1.27,0),V(6.26,.2,8.18),wood);
 block(q(k*3.04,y,0),V(.16,2.93,.17),wood);
 if(detail){line(q(k*1.08,y-1.33,-4),q(k*2.97,y+1.33,-4),.085*s,wood);line(q(k*3.06,y-1.33,-1.81),q(k*3.06,y+1.13,0),.086*s,wood);}
 }}
 block(q(0,1.19,-4.01),V(1.4,2.35,.18),wood*.74f);
 {Mat pane(5);block(q(0,h+1.27,-4.01),V(.8,.96,.12),fire);}
 block(q(1.61,h+1.65,1.69),V(.85,4.23,.93),stone*.58f);
 block(q(1.61,h+3.69,1.69),V(1.09,.29,1.15),wood);
 if(detail&&R()>.4)smokes.push_back(q(1.61,h+3.99,1.69));
 if(detail){
 for(int k:{-1,1})for(int j=1;j<9;j++)block(q(k*j*.395,h+3.29-j*.398,0),V(.093,.083,9.02),roof*.64f);
 {Surf tiles(roofing(roof));block(q(0,2.43,-4.34),V(2.07,.21,.84),roof);}
 {Mat glass(7);block(q(1.08,2.12,-4.33),V(.27,.53,.24),fire);}flare(q(1.1,2.18,-4.59),fire,1.71*s,.34,2);}
}
void tower(V p,float h,float r,V wall,V roof,bool spire=true){
 int n=16;
 cyl(p,h,r,r*.914f,wall,n);
 for(float u:{.034f,.69f,.96f,1.f})cyl(p+Y*h*u,.18f*r,r*(u>.9?1.19:1.06),r*(u>.9?1.2:1.06),u==.96f?wall*.63f:wall,n);
 for(int i=0;i<12;i++){
 float a=i*tau/12;
 if(!spire)box(p+rad(a,r*1.06f,h+r*.32f),V(.32,.48,.29)*r,wall,a);
 if(i%2==0)for(float z:{.39f,.83f}){V q=p+rad(a,r*(1.012f-z*.076f),z*h);
 box(q,V(.26,.62,.093)*r,dark,a);Mat pane(5);box(q+rad(a,r*.045f),V(.137,.51,.061)*r,fire,a);}
 }
 if(spire){
 V q=p+Y*(h+.15*r);{Surf tiles(roofing(roof));cyl(q,r*.71f,r*1.41f,r*.89f,roof,16);cyl(q+Y*(r*.69),r*2.62,r*.91f,0,roof,16);}cyl(q+Y*.69*r,r*.068,r*.98,r*.98,gold,16);
 cyl(q+Y*r*3.05,r*.81,r*.08,0,gold);orb(q+Y*r*3.26,V(r*.108),fire,6,3);}
}
void mill(V p,float s=1){
 {Surf daub(1);cyl(p,s*9,s*2.5,s*1.92,white*.87f,12);}{Surf shingles(5);cyl(p+Y*s*9,s*3,s*2.55,0,red*.76,12);}
 for(int j=0;j<3;j++)cyl(p+Y*s*(j*3+2.4),s*.27,s*(2.49-j*.18),s*(2.49-j*.18),wood,12);
 mills.push_back({p.x,p.y+7.2f*s,p.z-2.67f*s});}
void blades(V p,float s){
 for(int i=0;i<4;i++){float k=T*.77f+i*pi/2;V v=V(cosf(k),sinf(k),0)*s,u=Z.cross(v);
 line(p,p+v*6.32f,.11*s,wood);
 quad(p+v*1.45,p+v*6.24,p+v*6.24+u*1.08,p+v*1.45+u*.67,white);
 for(int j=0;j<6;j++)line(p+v*(1.49+j*.91)-Z*.036,p+v*(1.49+j*.91)+u*(.73+j*.084)-Z*.036,.047*s,wood);}
 rod(p-Z*.4,p+Z*.6,.38*s,.38*s,wood);
}
void street(V p){
 cyl(p,3.31,.117,.079,wood);line(p+Y*3.2,p+Y*3.2+X*.79,.075,wood);
 V q=p+Y*2.81+X*.66;{Mat glass(7);box(q,V(.29,.59,.34),fire);}cyl(q+Y*.27,.22,.36,0,black,6);flare(q,fire,2.4,.4,2);flare(p+X*.67+Y*.27,fire,2.51,.085,2);lamp(q,V(255,150,62),-9);
}
void wagon(V p,float a){
 V v=Z.rot(a),x=X.rot(a);box(p+Y*.92,V(1.69,.54,3.42),wood,a);
 for(int j:{-1,1})for(int k:{-1,1}){
 V q=p+Y*.61+x*j*.9+v*k*1.24;
 torus(q,v,Y,.59,.088,dark,12);for(int u=0;u<4;u++){V g=(Y*cosf(u*.78f)+v*sinf(u*.78f))*.59;line(q-g,q+g,.051,wood);}}
 for(int j=0;j<9;j++){
 auto pt=[&](int i){return p+x*cosf(pi*i/9)*.92+Y*(1.18+1.25*sinf(pi*i/9));};
 V m=pt(j),b=pt(j+1);quad(m-v*1.61,b-v*1.61,b+v*1.61,m+v*1.61,white*.87f);
 for(float u:{-1.61f,-.51f,.51f,1.61f})line(m+v*u,b+v*u,.038,wood);}
}
void beast(V p,float yaw,float s,V col,float step,bool horns){
 Mat hide(4);
 V a=X.rot(yaw)*s,d=Z.rot(yaw)*s,b=Y*s;
 orb(p+b*.76,V(.4,.43,.79)*s,col,8,5,yaw);
 V q=p+b*.98+d*.73;
 orb(q,V(.27,.29,.379)*s,col*.86f,7,5,yaw);orb(q+d*.29-b*.086,V(.22,.15,.18)*s,dark,6,4,yaw);
 for(int k:{-1,1}){V e=q+a*k*.19+b*.17;rod(e,e+a*k*.14+b*(horns?.39:.176),s*.106,0,horns?white:col,6);for(int j:{-1,1}){
 V m=p+a*k*.21+d*j*.48;
 rod(m+b*.66,m+d*(sinf(step)*k*j*.216),s*.12,s*.064,dark,6);}}
}
void wall(V p,float w,float h=5){
 for(int j=0;j<2*w;j++){V q=p+X*(j*.5-w*.5);float l=h+R(-.21,.24);cyl(q,l,.32,.29,wood*R(.75,1.22),6);cyl(q+Y*l,.55,.295,0,wood,6);}
 for(int j:{1,3})box(p+Y*h*j*.261-Z*.28,V(w,.32,.16),dark);
}
void cumulus(V p,float s){
 Mat vapour(9);
 for(int j=0;j<12;j++){V q=p+V(R(-1,1),R(-.18,.13),R(-.67,.62))*s;float r=R(.29,.59)*s;
 orb(q,V(r,r*.68,r),rgb(0xe6e6ff)*R(.95,1.12),9,6,0,.089);flare(q-Y*r*.36f,V(236,221,238),r*1.64,.65,1);}
}
void cloudland(){
 mountains(2);for(int j=0;j<37;j++){
 V p=rad(j*2.39,R(72,147),R(-31,3))+Z*53;cumulus(p,R(12,39));}
 for(int j=0;j<7;j++)cumulus(V(R(-64,64),R(-32,-20),R(-14,124)),24);
}
void village(){
 mountains(0);
 if(id==1){
 box({0,-2,77},{95,4,95},rgb(0x8b7849));box({0,-.4,10},{6,.68,42},wood);
 for(int j=-8;j<30;j++){box({0,-.036f,float(j)},{6.1,.08,.89},wood*R(.71,1.24));}
 for(int k:{-1,1}){
 for(int i=-6;i<=28;i+=3)cyl({k*3.f,-2.3f,float(i)},3.43,.17,.14,wood);
 line({k*3.f,1,-7},{k*3.f,1,29},.133,dark);
 tower({k*6.92f,-2,30},11,3.51,stone,slate);
 wall({k*26.f,0,31},33,5.4);
 street({k*3.f-.6f,0,34});
 for(int i=0;i<4;i++)house({k*(8.4f+R(-.2,1)),0,40.f+11*i},1,-k*1.48f,1+i%2);
 for(int j=0;j<13;j++)house({k*R(18,41),0,R(36,92)},R(.74,1.26),R(0,6),1+j%2,false,false);
 }
 for(int j=0;j<11;j++)rock({R(-3,3),-.34f,R(43,79)},V(R(.6,2.1)),stone*.7f);
 mill({-9,0,85});rock({9,1,116},V(26,17,20),rgb(0x74635b));
 tower({12,13,111},18,6,stone,slate,false);tower({-2,12,109},14,4,stone,slate);
 box({6,18,114},{16,12,9},stone*.86f);tower({22,12,118},16,4,stone,slate);
 for(int j=0;j<390;j++){float x=R(46,95)*(j%2?1:-1);pine({x,-3,R(8,147)},R(8,21),false,true);}
 }else if(id==3){
 floorland(snow);for(int k:{-1,1}){
 wall({k*31.f,0,51},53,6.3);tower({k*7.25f,0,50},10,3.2,wood,snow);
 for(int j=0;j<8;j++)house({k*(8.8f+(j%2)*11),0,61.f+6*j},1.12f,-k*1.52f,1+j%3,true);
 for(int j=0;j<130;j++)pine({k*R(24,74),0,R(1,111)},R(4,14),true,true);
 }
 for(int j=0;j<191;j++)rock({R(-47,47),-.44f,R(4,44)},V(R(.3,.98)),snow*.93f);
 }else if(id==4){
 floorland(rgb(0xd79b39),true);grass(20600,32,112,rgb(0xf9bd41),1.67);
 for(int k:{-1,1}){
 for(int j=0;j<56;j++){float z=j*2,x=road(z)+k*4;V p=ground(x,z);
 cyl(p-Y*.23,1.45,.083,.09,wood,5);line(p+Y*.89,ground(road(z+2)+k*4,z+2)+Y*.89,.077,wood);}
 for(int j=0;j<6;j++)house({k*R(22,43),-.52f,R(36,97)},R(.91,1.52),R(-1,1),1);
 for(int j=0;j<7;j++)oak({k*R(12,37),-.54f,R(2,86)},R(4,11),rgb(0x888934));}
 mill({-10,-.5,29},1.28);mill({10,-.4,68},1.28);mill({-20,0,79},1.28);
 tower({-8,0,108},17,4.5,white,slate);tower({9,0,110},19,4.6,white,slate);house({0,0,111},2.45,0,2);grove(436,48,94);
 }else if(id==5){
 floorland(rgb(0x777442),true);grove(434,39,90);
 for(int k:{-1,1})for(int j=0;j<9;j++){
 V q(k*R(9.7,12),0,9.f+11*j);house(q,R(.88,1.14),-k*pi*.5,1+j%2);
 if(j%2==0)street(q-X*k*5+Z*4.5);
 house(q+X*k*16,1.14,-k*pi*.5,2,false,false);}
 for(int i=0;i<4;i++)wagon({(i%2?1:-1)*4.41f,0,16.f+i*14},.08f);
 tower({0,0,111},21,5,stone,slate);mill({18,0,94});
 }else{
 floorland(rgb(0x777939),true);grove(1550,4.92,75);grass(7400,18,120,rgb(0x9c983f));
 for(int i=0;i<190;i++){float z=R(0,82);rock({road(z)+R(-3,3),.03f,z},V(.159,.054,.11)*R(.2,1.73),stone*.74f,4);}
 wagon({road(40)-2.19f,.022,40},.2);for(int i=0;i<4;i++)street({road(19*i+8)-3.2f,0,19.f*i+8});
 }
}

void zeph(){
 cloudland();V p={0,9,66};cumulus({0,3.6,66},16);
 tower(p,28,7.17,white,slate,false);
 for(int j=0;j<22;j++){
 float a=-1.53f-j*.123f;
 V q=p+rad(a,13,j*-.75)-Z*5;orb(q,{3.38,1.3,3.21},snow,8,4);}
 V q=p+Y*31.4;V roof=rgb(0x414888);
 {Surf slates(5);cyl(q,1.5,12.5,9.8,roof,24);}cyl(q+Y*1.44,1.2,10,8,gold,24);
 {Surf slates(5);rod(q+Y*2.6,q+V(-1,13,0),8.8,3.55,roof,20);rod(q+V(-1,13,0),q+V(3,20,0),3.58,1.84,roof,16);rod(q+V(3,20,0),q+V(10,18,0),1.85,0,roof,12);}
 for(int j=0;j<12;j++){float a=tau*j/12;V m=p+rad(a,7.2,21);cyl(m,6,.51,.41,white);orb(m+Y*5,.63,ice);}
}
void moveEarly(){
 float z=75*t;
 if(id==0){
 cam={road(z),2.28f+.29f*cosf(7*t)+sm(.56,1,t)*6,z};look={road(z+13),2+sm(.46,1,t)*10,z+14};bank=.113f*sinf(7*t);
 for(int i=0;i<5;i++){float q=18+i*3+T*1.1;actor(V(road(q)+1.61f,.07,q),atanf((road(q+1)-road(q))),.92f+i*.047f,i==3?rgb(0x507457):i%2?red:slate,T*5+i);}
 birds({T*4-23,6.1f+T*.8f,46},10,.67);
 for(int i=0;i<18;i++){float u=fmodf(T*.1f+i*.043f,1.f);V q={sinf(i+T)*2-3+u*6,6-6*u,i*4.f+12};quad(q,q+rad(T*3+i,.21),q+Y*.17+rad(T*3+i,.17),q+Y*.126,rgb(0xe19b36));}
 }
 if(id==1){
 cam={.72f*sinf(t*7),2.64f+.33f*cosf(t*8)+12.3f*sm(.51,1.11,t),z};look={-1.81f*sinf(t*6),3+12*sm(.46,1,t),z+21};bank=.07f*sinf(9*t);
 if(staged(1)){
 for(int i=0;i<6;i++)actor({(i%2?1:-1)*2.61f+.61f*sinf(T+i),.05f,60.f+i*3-T*2},pi,.68,rgb(0x635637),i+T*8,4);
 for(int i=0;i<4;i++){float h=39-1.94*sq(max(.0f,T-1.51f-i*.82f));V p={i%2?-15.f:17.f,h,70.f+i*6};
 if(h>0)rock(p,V(2.17),stone);else fogroll(V(p.x,1,p.z),7,haze,6,.35f);}
 }else{
 // Before the stones fell: villagers in the street, the lady of the keep and the innkeeper.
 for(int i=0;i<9;i++){float z=42+fmodf(i*9.3f+(i%2?T:-T)*.9f+300,44.f);actor({(i%2?1:-1)*(2.3f+.4f*sinf(i*2.f)),.05f,z},i%2?0:pi,.94f+.03f*(i%3),i%3?rgb(0x5f6e4a):red,T*5+i);}
 lady=true;actor({-1.6f,.05f,37},pi,1,rgb(0x6a3f7a),.2f);lady=false;tag({-1.6f,2.2f,37},22);
 actor({1.9f,.05f,38.5f},pi,.8f,rgb(0x7a5a33),.2f,11);tag({1.9f,1.95f,38.5f},23);
 }
 birds({T*4-30,13,83},17,.83);for(int i:{-1,1})banner({i*7.f,8,30},red,1.66);
 }
 if(id==2){
 cam=curve({-35,10,-17},{-31,23,25},{-40,33,82},{21,52,115},t);look={0,25+9*t,66};bank=-.17*sinf(t*7);
 // The book dresses him in a billowing purple robe with gold stars.
 actor({-12,9.6f,56},pi*.85f,5.2f,rgb(0x6a3d9a),.4f+.2f*sinf(T*.5f),5);tag({-12,20.2f,56},0);
 {V o={-12,9.6f,56},a=X.rot(pi*.85f)*5.2f,d=Z.rot(pi*.85f)*5.2f;
 for(int i=0;i<10;i++){float an=i*2.4f,h=i<7?.84f+.08f*i:.5f+.07f*(i-7);
  V q=i<7?a*(sinf(an)*.36f)+d*(cosf(an)*.36f):a*((i-8)*.2f)-d*.42f;
  orb(o+q+Y*(5.2f*h),V(.15f),gold,5,3);}}
 birds({-32+T*6,24+T,45},6,2.4,white*.74f);
 }
 if(id==3){
 cam=curve({-12,2,-10},{7,3,26},{-4,3,38},{2,11,72},t);
 look=curve({-5,5,15},{1,4,38},{-3,4,50},{3,8,93},t);bank=.111*cosf(9*t);
 if(staged(3)){
 // Drufi walks to the gate with a bodyguard on each side and her two winter wolves; more of the twelve close in behind.
 for(int i=0;i<5;i++){lady=i<2;actor({(i%2?-1:1)*(6.f+3*i),0,30.f+i*3+T*.72f},i?(i%2?.18f:-.18f)*(i<3?1:2):0,4.26,slate,T*1.54+i,1);}
 lady=false;tag({6,8.6f,30+T*.72f},1);
 for(int k:{-1,1})brute({6+k*3.3f,0,34.5f+T*.72f},0,2.2f,snow,T*4.2f+k,1);
 }
 actor({-2.6f,0,53},pi,1,rgb(0x3d4a6a),.2f);tag({-2.6f,2.15f,53},2);
 actor({2.3f,0,52.4f},pi,.8f,rgb(0x7a4a2a),.2f,11);tag({2.3f,1.9f,52.4f},3);
 lady=true;actor({.2f,0,56},pi,.97f,rgb(0x8a2f3a),.2f);lady=false;tag({.2f,2.1f,56},4);
 for(int j=0;j<17;j++)actor({R(-4,4),0,57+R(0,22)+T},0,.99,j%2?red:slate,T*5+j);
 }
 if(id==4){
 float x=road(z);cam={x+sm(.29,1,t)*3.5f,2.14f+9.3f*sm(.18,.83,t),z};look={road(z+17)-3+sm(.35,1,t)*6,2.81f+4*t,z+19};bank=-.19f*sinf(t*6);
 for(int j=0;j<13;j++)beast({R(5.6,17),.2,R(13,43)},R(-2,2),1.21,j%2?white:wood,j+T*1.1,true);
 for(int i=0;i<9;i++){float q=13+i*5+T;actor({road(q)-1.8f,.07,q},.04,.95,i%2?red:rgb(0x44706d),T*5+i);}
 if(staged(4)){
 // One of the gangs runs through the wheat toward the abbey: two ogres, four bugbears, ten goblins.
 // Lob and Ogg, who came over the wall after them, bring up the rear.
 actor({-10,0,58+T},0,3.72,rgb(0x8e5640),T*2,8);tag({-10,7.7f,58+T},24);
 actor({-15.5f,0,52+T*.9f},.06f,3.5f,rgb(0x7a5a3a),T*2+2,8);tag({-15.5f,7.3f,52+T*.9f},25);
 for(int i=0;i<2;i++)actor({-6.f-i*7,0,62.f-i*2+T*1.2f},0,1.75f,rgb(0x6b5a34),T*3+i,10);
 for(int i=0;i<4;i++)actor({-4.5f-i*2.5f,0,66.f-(i%2)*2+T*1.5f},0,1.2f,rgb(0x5a3f26),T*5+i,4);
 for(int i=0;i<10;i++)actor({-3.f-i*1.3f,0,70.f-(i%3)*1.7f+T*1.8f},0,.68f,rgb(0x635637),T*8+i,4);
 }
 birds({28-T*6,11,57},20,.61);
 treant({-7,0,96},pi*.9f,1.15f,.3f*sinf(T*.6f));tag({-7,9,96},5);
 lady=true;actor({3,0,99},pi,1,rgb(0x3a4f8a),.2f);lady=false;tag({3,2.15f,99},6);actor({5.2f,0,101},pi,1.04f,rgb(0x8a6a3a),.2f);tag({5.2f,2.2f,101},7);
 }
 if(id==5){
 cam={1.5f*sinf(6*t),2.55f+6*sm(.36,.93,t),z};look={-3*sinf(6*t),3.41f+2.9f*t,z+16};bank=.125*sinf(8*t);
 // The lord protector and two townsfolk. On a quiet day they greet the traveller; in the raid they stand in the street and face it.
 {float turn=staged(5)?0:pi;
 lady=true;actor({-2.2f,.03f,13},turn,1,rgb(0x2f5a8a),.2f);lady=false;tag({-2.2f,2.15f,13},8);
 actor({3.4f,.03f,11.5f},turn,1.02f,rgb(0x8a3a2a),.2f);tag({3.4f,2.2f,11.5f},9);
 lady=true;actor({-.9f,.03f,9.5f},turn,.98f,rgb(0x5a6a3a),.2f);lady=false;tag({-.9f,2.1f,9.5f},10);}
 if(!staged(5))for(int j=0;j<18;j++){float z=22+fmodf(R(0,84)+(j%2?T:-T)*1.1f+840,84.f);actor({(j%2?1:-1)*R(1.3,3.7),.03,z},j%2?0:pi,R(.79,1.04),j%3?slate:red,T*5+j);}
 else for(int j=0;j<36;j++){
 float u=R(22,106)-T*2.56;actor({(j%2?1:-1)*R(1.3,3.7),.03,u},pi,R(.79,1.04),j%2?red:slate,T*9+j);}
 if(staged(5)){
 // Okssort and Ildmane, who carries the rod. Orogs in plate clear the way, orcs ride axe beaks, magmins run to the houses.
 float adv=T*.68f;
 actor({4.2f,0,50-adv},pi,4.15,black,T*2,2);tag({4.2f,8.5f,50-adv},26);
 lady=true;actor({-3.95f,0,66-adv},pi,4.05f,black,T*2+1,2);lady=false;tag({-3.95f,8.3f,66-adv},27);
 {float st=sinf(T*2+1);V hand={-3.95f-.391f*4.05f,(.826f+.036f*fabsf(st))*4.05f,66-adv-4.05f*(.098f-.28f*st)};
 rod(hand-Y*.35f,hand+V(-.15f,3.f,-1.f),.1f,.13f,gold,6);flare(hand+V(-.15f,3.1f,-1.f),fire,1.2f,.4f);}
 for(int i=0;i<5;i++)actor({-4.4f+i*2.2f,0,41.f-(i%2)*1.6f-adv},pi,1.16f,rgb(0x4d525c),T*4+i,9);
 static const float rx[6]={-1.4f,1.6f,-2.8f,2.7f,-.6f,1.2f},rz[6]={38,37,34.5f,33.5f,31,29.5f};
 for(int i=0;i<6;i++){V q={rx[i],0,rz[i]-adv*1.5f};axebeak(q,pi,1.25f,T*7+i);actor(q+Y*1.1f,pi,.92f,rgb(0x6a3a2a),0,9);}
 for(int i=0;i<12;i++){float g=i<6?1:-1;magmin({g*(1.5f+(i%6)*.75f)+.4f*sinf(T*2+i),0,(i<6?46.f:62.f)-(i%3)*1.9f-adv*1.2f},pi+.4f*sinf(T+i),1.15f,T*9+i);}
 }
 if(staged(5))for(int j=0;j<5;j++){
 V p((j%2?1:-1)*6.7f,1.2f,24.f+j*13);
 plume(p+Y*3,2.6);
 lamp(p,V(262,72,11),11);
 for(int i=0;i<14;i++){V q=p+V(R(-1.1,1.1),.5,R(-2,2));float h=R(2.8,6.1)+1.26*sinf(i*27+T*6);
 rod(q-Y*1.74,q+Y*h+X*sinf(T*5+i),.72,0,i%2?V(391,91,8):fire,6);flare(q+Y*h*.25,fire,4.1,.297);}
 }}
 for(V v:mills)blades(v,id==4?1.28:1);
}
#include "later.h"
void scene(){if(id==2)zeph();else if(id<=5)village();else later();}
void motion(){if(id<=5)moveEarly();else travel();}

