'use strict';
// All online playback uses a visible, user-initiated YouTube embed.
function createMusic(sound){
 const $=id=>document.getElementById(id),box=$('jukebox'),menu=$('track'),frame=$('ytbox'),label=$('trackStatus'),link=$('extern');
 const lists={ambient:'PL86uMVFDBU1TkE7ESCfK1lqAxaZtMlUqG',music:'PL86uMVFDBU1TspVSRfhs_GaBvksMTV-Jb'};
 const places=['6Em9tLXbhfo','pC1gJKzhU_M','jcwuMMQ_J8E','HkIzMuvIhNQ','q89BgsmHFMc','S3C1LfiLob8','wJ51tp1OYMg','XxEhuSJF780','PVbz9jObl4w','kxqJuc1HHbg','J4yp3l0EZPQ','ih4_1FyVjaY','3Hwr_BaekgM','RhvyGiJs120','UUrXaIrCVxM','BSFbKIW8HGs','NY3XkLe6oKQ','FM3Ep3yka44','WcqURB6_E5I','f43ANvCEltQ','L6nYMDvQRfY','fvRkWO5g2HE'];
 const captions=['Под кронами','Пустые улицы','Облачный путь','Северное селение','Рассвет над полями','Отблески пожара','У реки','Зачарованный лес','Ледяной перевал','Каменные своды','Тайга','Болота','Гул пещер','Среди льдин','Кузница','Над туманом','Под толщей воды','Праздник на реке','Прибой','Шторм','Песчаные руины','Дыхание пустыни'];
 const tracks=['Лесная тропа','Тихие улицы','За облаками','Зима','Рассвет','Тревога','Речная долина','Старое древо','Снег','Каменные своды','Крылья','Вечер у воды','Каньон','Дрейф','Горн','Воздушный дворец','Глубина','Огни на реке','Буря','Шторм','Пески','Гром'];
 let at=0,site=-1,next='',changed=0,selected='',muted=false;
 const online=()=>!['local','none'].includes(menu.value);
 function mix(){
  sound.levels(+$('volume').value/100,menu.value==='local'?+$('scoreLevel').value/100:0);
  $('scoreLevel').hidden=$('scoreLabel').hidden=menu.value!=='local';
 }
 $('volume').oninput=$('scoreLevel').oninput=mix;
 function render(){
  const v=menu.value;mix();frame.replaceChildren();frame.hidden=link.hidden=!online();
  if(!online()){
   label.textContent=v==='none'?'Ветер, вода, птицы и дальний гром':'Сейчас играет · '+tracks[at];
   $('musicTip').textContent='Выбери подборку YouTube для сетевого воспроизведения. Встроенная музыка работает и без интернета.';
   return;
  }
  const list=lists[v];
  const id=v==='adapt'?site===22?'YJW8AuJ0oIA':site===23?'35H1tJ-VUQ8':places[at]:v;
  selected=id;next='';
  const query=new URLSearchParams({playsinline:'1',controls:'1',autoplay:'1',rel:'0'});
  if(list){query.set('listType','playlist');query.set('list',list)}
  if(location.protocol==='https:')query.set('origin',location.origin);
  link.href='https://www.youtube.com/'+(list?'playlist?list='+list:'watch?v='+id);
  label.textContent=v==='adapt'?'Фон · '+(site===22?'Уотердип':site===23?'Невервинтер':captions[at]):'YouTube · '+menu.selectedOptions[0].text;
  $('musicTip').textContent='Для управления полётом нажми на небо. Закрытие плеера остановит YouTube. Если трек недоступен, открой подборку отдельно.';
  // A local file or a sandboxed host page cannot embed the player. The link below still works.
  if(muted||location.protocol==='file:'||window.northSandbox){
   frame.hidden=true;
   label.textContent=muted?'Звук выключен':window.northSandbox?'Встроенный плеер здесь недоступен. Открой YouTube по ссылке ниже.':'В автономном файле открывай YouTube по ссылке ниже.';
   return;
  }
  const video=document.createElement('iframe');video.title='Музыка · YouTube';
  video.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  video.referrerPolicy='strict-origin-when-cross-origin';video.allowFullscreen=true;
  video.src='https://www.youtube-nocookie.com/embed/'+(list?'videoseries':id)+'?'+query;
  frame.append(video);
 }
 function close(){
  box.hidden=true;
  if(online())menu.value='local';
  render();if(document.body.dataset.screen==='fly')$('world').focus();
 }
 function toggle(){
  if(!box.hidden){close();return}
  box.hidden=false;render();
 }
 $('closeMusic').onclick=close;
 menu.onchange=()=>{
  if(muted)$('sound').click();
  render();menu.blur();
 };
 function place(region,i,transfer){
  if(at!==region||site!==i){
   at=region;site=i;
   if(menu.value==='local'&&!box.hidden)label.textContent='Сейчас играет · '+tracks[at];
  }
  if(menu.value!=='adapt'||box.hidden||transfer)return;
  const n=site===22?'YJW8AuJ0oIA':site===23?'35H1tJ-VUQ8':places[at];
  if(n===selected){next='';return}
  if(n!==next){next=n;changed=performance.now()}
  if(performance.now()-changed>2800)render();
 }
 function mute(v){muted=v;if(!box.hidden)render()}
 mix();
 return {toggle,close,mute,place};
}
