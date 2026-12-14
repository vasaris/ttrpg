'use strict';
// The living world: caravans, patrols, ships and beasts keep to their own routes whether or not
// anyone is watching. Positions follow the world clock, so the atlas and the flight always agree.
function createWorld(g){
 const N=North;
 // name, line for the sighting card, family, km per game hour, m per real second up close, draw radius in m, height above ground
 // The giants behave as the random encounters of the book describe them (pages 69 to 71).
 const kinds=[
  ['Торговый караван','Фургоны под охраной идут по тракту.','road',4,1.7,1500,0],
  ['Путники','Пешие с поклажей держатся обочины.','road',5,1.5,1200,0],
  ['Конный разъезд','Всадники идут рысью под знаменем.','road',9,4.5,1600,0],
  ['Холмовые великаны','Набивают мешки едой для вождихи. Огры плетутся следом.','giant',7,3.2,2600,0],
  ['Ледяные великаны','Налётчики ищут хутор или караван. С ними зимние волки.','giant',8,3.6,2800,0],
  ['Огненные великаны','Ищут обломки Вониндода и везут найденное под охраной орков.','giant',7,3.2,2800,0],
  ['Каменные великаны','Ищут селения и руины, чтобы сровнять их с землёй.','giant',7,3,2600,0],
  ['Дракон','В небе расправляются огромные крылья.','dragon',70,24,12000,420],
  ['Облачный замок','Твердыня облачных великанов дрейфует по ветру.','castle',14,4,30000,2300],
  ['Торговый когг','Идёт под парусом вдоль берега.','ship',9,4,4000,0],
  ['Драккар северян','Полосатый парус и щиты по бортам.','ship',11,5,4000,0],
  ['Грифоновая кавалерия','Воздушный патруль Уотердипа.','ally',55,17,5000,170],
  ['Орочий отряд','Идут быстро и не таясь.','foe',6,2,1500,0],
  ['Охотники утгардтов','Воины племени с волками идут по следу дичи.','folk',6,1.9,1500,0],
  ['Стадо лосей','Вожак ведёт стадо поперёк ветра.','wild',3,1.3,1300,0],
  ['Мамонты','Стадо идёт через тундру.','wild',4,1.6,2400,0],
  ['Волчья стая','Серые спины мелькают в траве.','wild',7,3.4,1300,0],
  ['Йети','Белый силуэт на снегу.','foe',5,1.8,1400,0],
  ['Ремораз','Снег вспучивается, и из него поднимается раскалённая спина.','foe',2,.5,2200,0],
  ['Древень','Старое дерево идёт своей дорогой.','folk',2,.9,1800,0],
  ['Тролли','Длиннорукие тени бродят по топям.','foe',5,2,1500,0],
  ['Огры','Ищут, чем поживиться.','foe',5,2,1500,0],
  ['Дозор дварфов','Щиты сомкнуты, знамя впереди.','ally',4,1.4,1300,0],
  ['Эльфы Высокого леса','Идут без звука.','folk',6,1.8,1200,0],
  ['Воздушный корабль','На палубе горят огни.','ship',30,7,9000,600],
  ['Киты','Над волнами поднимаются фонтаны.','wild',8,3,3000,0],
  ['Скальные кошки','Светлые спины мелькают среди камней.','wild',6,3,1200,0],
  ['Пыльный вихрь','Столб песка идёт по пустыне.','wild',12,5,3000,0],
  ['Птица Рух','Тень шире корабельного паруса.','foe',60,20,12000,700],
  ['Виверна','Кружит над топью.','foe',50,17,5000,260],
  ['Мантикора','Летит низко и высматривает добычу.','foe',40,14,4000,140],
  ['Пурпурный червь','Песок расходится волнами.','foe',2,.5,3000,0],
  ['Гоблины-налётчики','Мелкая шайка с волком на привязи.','foe',5,1.9,1200,0],
  ['Драконья черепаха','Панцирь как риф, и он движется.','foe',6,2,4000,0],
  ['Гигантские орлы','Трое ходят кругами в восходящем потоке.','wild',50,16,5000,380],
  ['Медведи','Идут через подлесок.','wild',4,1.5,1200,0]
 ];
 const hues=['Красный','Зелёный','Синий','Белый','Бронзовый','Серебряный'];
 const sea=k=>k===9||k===10||k===25||k===33;
 let seed=90210;
 const rnd=()=>((seed=Math.imul(seed^seed>>>15,2246822507)+0x9e3779b9>>>0)>>>8)/16777216;
 const all=[],drawn=[];
 const lengths=p=>{let s=0;const d=[0];for(let i=1;i<p.length;i++)d.push(s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return d};
 function add(kind,path,loop,salt){
  const d=lengths(path),total=d[d.length-1];
  if(total<50)return;
  all.push({id:all.length,kind,path,d,total,loop,salt:salt??Math.floor(rnd()*1e6),offset:rnd()*total*2,awake:false,local:0,x:0,z:0,y:0,yaw:0,dist:1e9,temp:0});
 }
 // Roads carry trade both ways.
 for(const road of N.roads){
  const path=road.map(N.metres),n=Math.ceil(lengths(path).pop()/160000);
  for(let i=0;i<n;i++){const r=rnd();add(r<.5?0:r<.75?1:2,path,false)}
 }
 // Sea lanes along the Sword Coast and out to the islands.
 const lanes=[[[705,925],[640,865],[575,790],[535,690],[500,600],[478,520],[452,440],[420,330],[330,290],[250,262],[180,222],[135,215]],
  [[420,315],[250,335],[-100,372],[-430,392],[-530,402]],[[700,920],[470,930],[255,925]],[[250,930],[60,760],[-300,520],[-570,385]],[[-700,110],[-640,250],[-585,350]]];
 for(const [i,lane] of lanes.entries()){const path=lane.map(N.metres);add(i>3?10:9,path,false);add(i===1||i>3?10:9,path,false)}
 // Everything else circles a home ground. Land groups stay on land, ships and whales at sea.
 function roam(kind,x,y,r,count=1,salt){
  for(let c=0;c<count;c++){
   const path=[],turn=rnd()*6.28;
   for(let i=0;i<6;i++){
    let k=1,q;
    for(let tries=0;tries<7;tries++,k*=.72){
     const a=turn+i*1.047+(rnd()-.5)*.7,d=r*(.45+.55*rnd())*k;
     q=[x+Math.cos(a)*d,y+Math.sin(a)*d];
     const h=g.relief(q[0],q[1]);
     if(kinds[kind][6]||(sea(kind)?h<-8:h>4&&h<2300))break;
    }
    path.push(N.metres(q));
   }
   path.push(path[0]);add(kind,path,true,salt);
  }
 }
 for(const [k,x,y,r,n,s] of [[3,869,740,60,2],[3,700,640,50],[3,930,600,60],[4,330,170,70,2],[4,520,110,60],[4,700,90,70],[4,250,240,40],
  [5,1300,170,70],[5,1120,300,80],[5,820,470,70],[6,1360,700,60,2],[6,1300,560,60],[8,700,500,400],[8,1150,700,350],[8,450,250,300],
  [7,650,170,160,1,0],[7,679,758,70,1,1],[7,160,110,150,1,3],[7,1590,420,120,1,2],[7,560,560,150,1,4],[7,1250,280,150,1,5],
  [11,710,902,45,2],[12,900,160,60],[12,1160,230,70],[12,1420,300,60],[13,600,307,50],[13,1185,121,50],[13,881,452,50],[13,1130,188,50],
  [20,965,400,45,2],[23,1090,650,90,2],[19,1113,598,80,2],[22,955,253,40],[22,1241,247,40],[22,1456,212,40],
  [15,420,90,70,2],[15,600,60,60],[17,680,130,50,2],[18,500,80,60],[16,560,200,70],[16,900,330,80],[16,1250,440,70],[16,760,600,70],
  [14,780,560,80],[14,1000,460,80],[14,860,860,70],[14,1200,330,70],[26,640,300,60],[26,1330,500,60],[35,600,440,60],[35,1150,560,70],
  [29,1112,1044,80],[28,1350,620,130],[34,1090,615,60],[30,1420,900,60],[31,1600,500,70],[27,1580,600,100,2],
  [25,100,500,250,3],[25,-300,300,200],[33,-200,620,200],[24,800,300,300],[32,780,880,40],[21,760,700,50],[10,60,90,120]])roam(k,x,y,r,n,s);
 const roster=all.length;
 function place(e,s){
  const {path,d,total}=e;let back=false;
  if(e.loop)s=((s%total)+total)%total;
  else{s=((s%(2*total))+2*total)%(2*total);if(s>total){s=2*total-s;back=true}}
  let i=1;while(i<d.length-1&&d[i]<s)i++;
  const a=path[i-1],b=path[i],k=(s-d[i-1])/Math.max(1e-6,d[i]-d[i-1]);
  e.x=a[0]+(b[0]-a[0])*k;e.z=a[1]+(b[1]-a[1])*k;
  e.yaw=Math.atan2(b[0]-a[0],b[1]-a[1])+(back?Math.PI:0);
 }
 // T is the world clock in hours, now is real seconds. Far groups cover ground at their map speed.
 // Close to the camera they slow to a pace the eye believes, and keep the ground they made.
 function tick(dt,cam,T,now){
  drawn.length=0;
  for(let n=all.length-1;n>=0;n--){
   const e=all[n],kind=kinds[e.kind],far=e.offset+kind[3]*1000*T;
   if(e.temp&&now>e.temp){all.splice(n,1);continue}
   if(e.awake)e.local+=kind[4]*dt;
   place(e,e.awake?e.local:far);
   const [mx,my]=N.sheet([e.x,e.z]);
   e.y=e.alt??(sea(e.kind)?0:Math.max(0,g.relief(mx,my)))+kind[6]*(e.kind===7?.6+.5*(e.salt%7)/7:1);
   const dist=Math.hypot(e.x-cam[0],e.z-cam[2],(e.y-cam[1])*.5),wake=Math.max(2200,kind[5]);
   if(!e.awake&&dist<wake){e.awake=true;e.local=far}
   else if(e.awake&&dist>wake*1.25&&!e.temp){e.awake=false;e.offset+=e.local-far}
   e.dist=dist;
   if(dist<kind[5])drawn.push(e);
  }
  drawn.sort((a,b)=>a.dist-b.dist);
  if(drawn.length>api.limit)drawn.length=api.limit;
  return drawn;
 }
 // rel maps world metres into the frame the engine is anchored in.
 function draw(rel,now){
  let n=0;
  for(const e of drawn){
   const [x,y,z]=rel([e.x,e.y,e.z]);
   n+=g.being(e.kind,x,y,z,e.yaw,now+e.id*3.1,e.cold?2:1+((e.salt>>3)%3)*.12,e.salt);
  }
  return n;
 }
 // A chance meeting: a group that exists for a little over a minute, set down ahead of the traveller.
 function spawn(kind,x,z,yaw,now,cold,alt){
  const d=200000,path=[[x-Math.sin(yaw)*d,z-Math.cos(yaw)*d],[x+Math.sin(yaw)*d,z+Math.cos(yaw)*d]];
  const e={id:roster+Math.floor(now*7)%9973,kind,path,d:[0,2*d],total:2*d,loop:false,salt:Math.floor(Math.random()*1e6),offset:0,awake:true,local:d,x,z,y:0,yaw,dist:0,temp:now+80,cold,alt};
  all.push(e);return e;
 }
 const describe=e=>({name:e.kind===7?hues[e.salt%6]+' дракон':kinds[e.kind][0],detail:kinds[e.kind][1],family:kinds[e.kind][2]});
 // A camera a little behind and above the group, looking the way it goes.
 function vantage(e){
  const high=kinds[e.kind][6],back=e.kind===8?260:high?70:26,up=e.kind===8?60:high?14:9;
  return [e.x-Math.sin(e.yaw)*back,e.y+up,e.z-Math.cos(e.yaw)*back,e.yaw,-.16,0];
 }
 const api={tick,draw,spawn,describe,vantage,kinds,roster,limit:6,get all(){return all},get near(){return drawn}};
 return api;
}
if(typeof module!=='undefined')module.exports=createWorld;
