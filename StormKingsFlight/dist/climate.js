'use strict';
// World clock, the moon and the weather. The engine turns these numbers into light and sky.
// One game hour lasts a real minute by default, so a day passes in 24 minutes.
function createClimate(g,q){
 const N=North,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
 const number=(k,d)=>q.has(k)&&Number.isFinite(+q.get(k))?+q.get(k):d;
 // Day 0 is the 12th of Kythorn. The moon is a day short of full, so the first night is bright.
 let hours=clamp(number('hour',9.5),0,24),rate=number('rate',60),held=false,mode=q.get('weather')||'auto';
 let now={gloom:0,rain:0,snow:0,murk:0,gale:0,aur:0},wind=1,bolt=null,nextBolt=0,settled=false,gust=0,force={};
 if(q.has('aurora'))force.aur=1;
 const rates=[[0,'Время стоит'],[1,'Как в жизни'],[60,'Час за минуту'],[600,'День за 2½ минуты']];
 const modes={auto:'По карте',clear:'Ясно',cloud:'Пасмурно',rain:'Дождь',storm:'Гроза',fog:'Туман',snow:'Снегопад'};
 if(!(mode in modes))mode='auto';
 const months=['Хаммер','Альтуриак','Чес','Тарсах','Миртул','Киторн','Флеймрул','Элесиас','Элейнт','Марпенот','Уктар','Найтал'];
 const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;
 }
 const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1+7,y*2.1+3)*.3+noise(x*4.3+13,y*4.3+29)*.15;
 // Weather over a point of the survey sheet at an hour. Fronts are about 200 km across and drift east.
 function over(a,b,T){
  const front=fbm(a/300-T*.045,b/300+T*.014),shower=fbm(a/120-T*.07+40,b/120+9);
  return {
   gloom:clamp((front-.56)*5,0,1),
   fall:clamp((front-.64)*5,0,1)*clamp(.45+(shower-.4)*2.4,0,1),
   gale:clamp((front-.74)*6,0,1),
   mist:clamp((fbm(a/80+T*.02+90,b/80-T*.01)-.63)*5,0,1)
  };
 }
 const day=()=>Math.floor(hours/24),hour=()=>((hours%24)+24)%24;
 const phase=()=>((day()+14.2+hour()/24)/30.4)%1;
 function want(cam,grid,cold){
  const [a,b]=N.sheet([cam[0],cam[2]]),h=hour(),w=over(a,b,hours);
  const dawn=ease(2.5,5.5,h)*ease(9.5,7,h);
  let t={gloom:w.gloom,rain:cold?0:w.fall,snow:cold?w.fall:0,murk:w.mist*(.3+.7*dawn),gale:w.gale,aur:0};
  if(mode!=='auto')t={clear:{gloom:0,rain:0,snow:0,murk:0,gale:0},cloud:{gloom:.8,rain:0,snow:0,murk:.1,gale:0},
   rain:{gloom:.9,rain:.7,snow:0,murk:.2,gale:.25},storm:{gloom:1,rain:1,snow:0,murk:.25,gale:1},
   fog:{gloom:.45,rain:0,snow:0,murk:1,gale:0},snow:{gloom:.85,rain:0,snow:.85,murk:.3,gale:.2}}[mode];
  // Northern lights above the Spine of the World on some nights.
  t.aur=ease(330,150,b)*ease(.38,.62,noise(day()*3.7+Math.floor(hours/3)*.6,5.5));
  // Climb through the cloud deck and the weather stays below.
  const above=ease(1300,2500,grid?grid.agl:0);
  t.rain*=1-above;t.snow*=1-above;t.murk*=1-above;t.gloom*=1-above*.8;
  return Object.assign(t,force);
 }
 function apply(){
  g.clock(hour(),phase(),now.gloom,now.rain,now.snow,now.murk,now.aur,now.gale);
 }
 // dt in real seconds. Returns what the renderer and the sound need for this frame.
 function tick(dt,cam,grid,cold,time){
  if(!held)hours+=dt*rate/3600;
  const t=want(cam,grid,cold),k=settled?1-Math.exp(-dt/3.5):1;settled=true;
  for(const n in now)now[n]+=(t[n]-now[n])*k;
  gust+=dt;wind=.75+now.gale*1.9+now.gloom*.35+.22*Math.sin(gust*.23)+.14*Math.sin(gust*.61+2);
  apply();
  // Lightning: a strike somewhere within a kilometre, every few seconds while the gale lasts.
  if(now.gale>.3&&time>nextBolt&&grid&&grid.agl<2200){
   const d=160+Math.random()*850,a=cam[3]+(Math.random()-.5)*2.6;
   bolt={p:[cam[0]+Math.sin(a)*d,0,cam[2]+Math.cos(a)*d],at:time,salt:Math.floor(Math.random()*1e8),size:1.6+d/160};
   nextBolt=time+2.5+Math.random()*11/now.gale;
  }
  if(bolt&&time-bolt.at>1.2)bolt=null;
  return {wind,flash:0,expose:1,bolt,...now};
 }
 function label(){
  const h=hour(),d=day(),m=Math.floor(h),pad=n=>String(n).padStart(2,'0');
  const date=(((d+11)%30)+1)+' '+months[(5+Math.floor((d+11)/30))%12];
  const sky=now.gale>.45?'гроза':now.rain>.3?'дождь':now.snow>.3?'снег':now.murk>.45?'туман':now.gloom>.55?'пасмурно':now.gloom>.2?'облачно':'ясно';
  return {time:pad(m)+':'+pad(Math.floor((h-m)*60)),date,sky,night:h<5||h>=20.5};
 }
 return {tick,apply,label,over,rates,modes,
  get hour(){return hour()},set hour(v){hours=day()*24+clamp(v,0,23.999)},
  get hours(){return hours},get day(){return day()},get phase(){return phase()},
  get rate(){return rate},set rate(v){rate=v},get held(){return held},set held(v){held=v},
  get mode(){return mode},set mode(v){if(v in modes){mode=v;settled=false}},
  skip(h){hours=Math.max(0,hours+h)},now:()=>now,force(v){force=v||{};settled=false}};
}
if(typeof module!=='undefined')module.exports=createClimate;
