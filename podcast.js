(()=>{
'use strict';
const FEED='https://podcasts.files.bbci.co.uk/p02pc9tn.rss';
const audio=document.getElementById('podcastAudio');
const btn=document.getElementById('podcastToggle');
const status=document.getElementById('podcastStatus');
const title=document.getElementById('podcastTitle');
const desc=document.getElementById('podcastDescription');
const source=document.getElementById('podcastSource');
const vol=document.getElementById('podcastVolume');
const volOut=document.getElementById('podcastVolumeValue');
if(!audio||!btn||!status||!title||!desc||!vol)return;
const now=new Date();
const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
let episodes=[],currentIndex=0,changingEpisode=false;
audio.volume=.75;
function cleanDescription(value){
 const box=document.createElement('div');box.innerHTML=value||'';
 return (box.textContent||'English episode from BBC 6 Minute English.').replace(/\\s+/g,' ').trim().slice(0,260);
}
function setMediaSession(item){
 if(!('mediaSession' in navigator)||typeof MediaMetadata==='undefined')return;
 try{
  navigator.mediaSession.metadata=new MediaMetadata({title:item.title||'Podcast',artist:'BBC Learning English',album:'6 Minute English'});
  navigator.mediaSession.setActionHandler('play',()=>audio.play().catch(()=>{}));
  navigator.mediaSession.setActionHandler('pause',()=>audio.pause());
  navigator.mediaSession.setActionHandler('stop',()=>audio.pause());
 }catch(e){}
}
function showEpisode(index){
 if(!episodes.length)return;
 currentIndex=(index+episodes.length)%episodes.length;
 const item=episodes[currentIndex];
 const enclosure=item.enclosure;
 const audioUrl=typeof enclosure==='string'?enclosure:(enclosure&&enclosure.link);
 if(!audioUrl){status.textContent='رابط الحلقة الصوتية غير متاح.';btn.disabled=true;return;}
 audio.pause();
 audio.removeAttribute('src');
 audio.src=audioUrl.replace(/^http:/i,'https:').replace('/proto/http/','/proto/https/');
 audio.load();
 title.textContent=item.title||'حلقة بودكاست';
 desc.textContent=cleanDescription(item.description);
 btn.disabled=false;
 btn.textContent='▶ تشغيل الحلقة';
 status.textContent='حلقة اليوم جاهزة للاستماع باللغة الإنجليزية.';
 setMediaSession(item);
}
async function playCurrent(){
 if(!audio.src)return;
 try{
  await audio.play();
  btn.textContent='Ⅱ إيقاف الحلقة';
  status.textContent='يتم تشغيل الحلقة الآن.';
 }catch(e){
  btn.textContent='▶ تشغيل الحلقة';
  status.textContent='لم يبدأ التشغيل. تأكد من اتصال الإنترنت ثم اضغط تشغيل مرة أخرى.';
 }
}
async function loadFeed(){
 const cacheKey='ahmedPodcastFeedCacheV2';
 try{
  const cached=JSON.parse(localStorage.getItem(cacheKey)||'null');
  if(cached&&cached.data&&Date.now()-cached.savedAt<6*60*60*1000)return cached.data;
 }catch(e){}
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const url='https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(FEED);
  const response=await fetch(url,{signal:controller.signal,cache:'no-store'});
  if(!response.ok)throw Error('feed http '+response.status);
  const data=await response.json();
  if(data.status!=='ok'||!Array.isArray(data.items))throw Error('invalid feed');
  try{localStorage.setItem(cacheKey,JSON.stringify({savedAt:Date.now(),data}))}catch(e){}
  return data;
 }finally{clearTimeout(timeout)}
}
loadFeed().then(data=>{
 episodes=(data.items||[]).filter(item=>{
  const enc=item.enclosure;
  const link=typeof enc==='string'?enc:(enc&&enc.link);
  const type=enc&&typeof enc==='object'?enc.type||'':'';
  return !!link&&(/audio|mp3|mpeg/i.test(type+' '+link));
 }).sort((a,b)=>new Date(b.pubDate)-new Date(a.pubDate));
 if(!episodes.length)throw Error('no playable episodes');
 currentIndex=((day%episodes.length)+episodes.length)%episodes.length;
 showEpisode(currentIndex);
 source.innerHTML='المصدر: <a href="'+(episodes[currentIndex].link||'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english')+'" target="_blank" rel="noopener noreferrer">افتح الحلقة على موقع BBC</a><br>يتم اختيار حلقة مختلفة تلقائيًا كل يوم.';
}).catch(()=>{
 status.textContent='تعذر تحميل قائمة الحلقات الآن. تحقق من الإنترنت ثم أعد فتح الصفحة.';
 title.textContent='BBC 6 Minute English';
 btn.disabled=true;
});
btn.addEventListener('click',()=>{
 if(audio.paused)playCurrent();
 else{audio.pause();btn.textContent='▶ استكمال الحلقة';status.textContent='تم إيقاف الحلقة مؤقتًا.'}
});
audio.addEventListener('play',()=>{if('mediaSession' in navigator)navigator.mediaSession.playbackState='playing'});
audio.addEventListener('pause',()=>{if('mediaSession' in navigator)navigator.mediaSession.playbackState='paused'});
audio.addEventListener('ended',()=>{
 btn.textContent='▶ تشغيل الحلقة التالية';
 status.textContent='انتهت الحلقة. اضغط لتشغيل الحلقة التالية.';
});
audio.addEventListener('error',()=>{
 if(changingEpisode)return;
 changingEpisode=true;
 btn.textContent='▶ إعادة المحاولة';
 status.textContent='تعذر تحميل الصوت (رمز الخطأ: '+(audio.error?audio.error.code:'غير معروف')+'). جرّب مرة أخرى أو افتح صفحة الحلقة في BBC.';
 changingEpisode=false;
});
vol.addEventListener('input',()=>{
 audio.volume=Number(vol.value)/100;
 if(volOut)volOut.textContent=vol.value+'%';
});
})();