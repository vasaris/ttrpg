'use strict';
// Procedural score, wind, chimes, storm and calls. No recordings or remote assets.
function createSound(){
 let ctx,bus,score,world,musicLevel=.55,ambientLevel=.7,voice,filter,wind,ocean,rain,beat=0,next=0,fxDue=0,enabled=false,lastFlash=0;
 function init(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
  score=ctx.createGain();world=ctx.createGain();score.connect(bus);world.connect(bus);levels(ambientLevel,musicLevel);
  const noise=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){const a=noise.getChannelData(ch);for(let k=0;k<a.length;k++)a[k]=Math.random()*2-1}
  function wash(f,q){
   const s=ctx.createBufferSource(),pass=ctx.createBiquadFilter(),gain=ctx.createGain();
   s.loop=true;s.buffer=noise;pass.type='lowpass';pass.frequency.value=f;pass.Q.value=q;gain.gain.value=0;
   s.connect(pass);pass.connect(gain);gain.connect(world);s.start(0,Math.random()*3);
   return [gain,pass];
  }
  [wind,filter]=wash(510,.35);[ocean]=wash(140,.63);[rain]=wash(6000,.4);
 }
 function note(hz,amplitude,duration,attack=.04,offset=0,pan=0,glide=0){
  const t=ctx.currentTime+offset,s=ctx.createOscillator(),env=ctx.createGain();
  s.type='sine';s.frequency.setValueAtTime(hz,t);if(glide)s.frequency.exponentialRampToValueAtTime(glide,t+duration);
  env.gain.setValueAtTime(.00001,t);env.gain.linearRampToValueAtTime(amplitude,t+attack);
  env.gain.exponentialRampToValueAtTime(.0001,t+duration);s.connect(env);
  if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;env.connect(p);p.connect(voice)}else env.connect(voice);
  s.start(t);s.stop(t+duration+.02);
 }
 function levels(a,m){
  ambientLevel=a;musicLevel=m;
  if(ctx){score.gain.setTargetAtTime(m*1.34,ctx.currentTime,.12);world.gain.setTargetAtTime(a*1.23,ctx.currentTime,.12)}
 }
 function toggle(on){
  if(on&&!(window.AudioContext||window.webkitAudioContext))return false;
  if(on&&!ctx)init();enabled=on;
  if(ctx){if(on)ctx.resume().catch(()=>{});bus.gain.setTargetAtTime(enabled?.53:0,ctx.currentTime,.13)}
  return enabled;
 }
 function suspend(hidden){if(ctx&&enabled){if(hidden)ctx.suspend();else ctx.resume()}}
 function tick(i,speed,h,flash,playing,sky={}){
  if(!enabled||!ctx)return;
  const t=ctx.currentTime,wet=[1,6,11,13,16,17,18,19].includes(i),storm=i===18||i===19;
  const cold=i===3||i===8||i===13,air=i===2||i===15,sea=i===16;
  const strength=.057+Math.min(.077,speed*.0021)+Math.min(.07,Math.max(0,h)*.0017)+(air||cold?.055:0);
  filter.frequency.setTargetAtTime((sea?150:cold?700:390)+Math.sin(t*.69)*83+speed*6,t,.44);
  wind.gain.setTargetAtTime(strength*(.85+.2*Math.sin(t*.85)),t,.23);
  rain.gain.setTargetAtTime(Math.max(storm?.081:.001,(sky.rain||0)*.1),t,.48);
  ocean.gain.setTargetAtTime(wet?.22+.08*Math.sin(t):.045,t,.41);
  voice=score;
  if(t>next){
   const low=i===9||i===14||storm||i===5||i===21;
   const tonic=low?73.416:sea?98:cold?82.407:air?130.81:i===20?87.31:i===17?146.83:110;
   const chord=(low?[0,-2,-5,-2]:air?[0,5,7,2]:cold?[0,3,-5,-2]:sea?[0,7,2,-2]:i===20?[0,1,5,3]:[0,-5,-3,2])[Math.floor(beat/4)%4];
   const root=tonic*2**(chord/12);
   if(beat%4===0){
    for(const [j,k] of [1,1.5,2,2.007,3].entries())
     note(root*k,.062/(1+j*.61),7.1,1.35,.035*j,(j-2)*.2);
   }
   if(beat%4!==3){
    const interval=[12,19,26,0,27,26,22,0,19,15,12,0,22,26,19,0][beat%16];
    const tune=root*2**(interval/12);
    note(tune,.041,3.7,.063,0,Math.sin(beat)*.46);
    note(tune*2.008,.012,2,.028,.019,-.26);
   }
   if(low||cold||i===17){
     if(beat%2===0){note(110,.073,.48,.011,0,.14,36);note(74,.046,.31,.011,.16,-.1,42)}
     if(beat%4===3)note(root*2,.054,1.1,.02,.36,-.21);
    }else if(air||sea||i===7){
     for(let j=0;j<4;j++)note(root*[3,4,4.5,6][j],.019,3,.082,j*.29,-.35+j*.19);
    }
    beat++;next=t+(low?1.22:sea?1.64:i===17?.71:cold?1.38:air?.92:1.08);
  }
  voice=world;
  if(flash>.21&&lastFlash<.12){
   for(let j=0;j<8;j++)note(41+Math.random()*27,.059,2.3+Math.random(),.038,.36+Math.random()*.62,Math.random()-.5,23+Math.random()*9);
  }
  lastFlash=flash;
  if(t>fxDue&&playing){
   if([0,4,7,6,11].includes(i)&&sky.night>.6){
    // After dark the birds give way to an owl and to crickets.
    const p=Math.random()*1.4-.7;
    if(Math.random()<.4){note(392,.03,.5,.08,0,p,370);note(330,.034,.8,.09,.62,p,300)}
    else for(let n=0;n<7;n++)note(4300+Math.random()*90,.0045,.07,.01,n*.085,p);
   }else if([0,4,7,6,11].includes(i)){
    const f=1360+Math.random()*770,p=Math.random()*1.4-.7;
    for(let n=0;n<3;n++)note(f+n*83,.021,.2,.045,n*.21,p,f*1.46);
   }else if([1,3,9,14,17].includes(i)){
    const tone=i===14?165:293.66;
    for(let j=0;j<4;j++)note(tone*[1,2.001,2.7,3.94][j],.054/(1+j*.6),4-j*.61,.016,.01*j,.37);
   }
   fxDue=t+2.9+Math.random()*4.6;
  }
 }
 return {toggle,tick,suspend,levels,get enabled(){return enabled}};
}
