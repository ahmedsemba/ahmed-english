(()=>{
'use strict';
const FEED='https://media.rss.com/alber-cultureactivities/feed.xml';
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
 return (box.textContent||'حلقة صوتية عربية من بودكاست البر.').replace(/\s+/g,' ').trim().slice(0,260);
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
 audio.src=audioUrl.replace(/^http:/i,'https:');
 audio.load();
 title.textContent=item.title||'حلقة بودكاست';
 desc.textContent=cleanDescription(item.description);
 btn.disabled=false;
 btn.textContent='▶ تشغيل الحلقة';
 status.textContent='حلقة اليوم جاهزة للاستماع.';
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
function nextEpisode(autoplay){
 if(!episodes.length)return;
 showEpisode(currentIndex+1);
 if(autoplay)playCurrent();
}
async function loadFeed(){
 const cacheKey='ahmedArabicPodcastFeedCacheV1';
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
  const rating=enc&&typeof enc==='object'&&enc.rating?String(enc.rating.value).toLowerCase():'';
  return !!link&&rating!=='true'&&(/audio|mp3|mpeg/i.test(type+' '+link));
 }).sort((a,b)=>new Date(b.pubDate)-new Date(a.pubDate));
 if(!episodes.length)throw Error('no playable episodes');
 currentIndex=((day%episodes.length)+episodes.length)%episodes.length;
 showEpisode(currentIndex);
 source.innerHTML='المصدر: <a href="https://rss.com/podcasts/alber-cultureactivities/" target="_blank" rel="noopener noreferrer">بودكاست البر — جمعية دار البر</a><br>يتم اختيار حلقة مختلفة تلقائيًا كل يوم، وتبدأ الحلقة التالية بعد انتهاء الحالية.';
}).catch(()=>{
 status.textContent='تعذر تحميل قائمة الحلقات الآن. تحقق من الإنترنت ثم أعد فتح الصفحة.';
 title.textContent='بودكاست اليوم بالعربي';
 btn.disabled=true;
});
btn.addEventListener('click',()=>{
 if(audio.paused)playCurrent();
 else{audio.pause();btn.textContent='▶ استكمال الحلقة';status.textContent='تم إيقاف الحلقة مؤقتًا.'}
});
audio.addEventListener('ended',()=>nextEpisode(true));
audio.addEventListener('error',()=>{
 if(changingEpisode||!episodes.length)return;
 changingEpisode=true;
 status.textContent='تعذر تشغيل هذه الحلقة، جارٍ تجربة الحلقة التالية...';
 changingEpisode=false;
 nextEpisode(true);
});
vol.addEventListener('input',()=>{
 audio.volume=Number(vol.value)/100;
 if(volOut)volOut.textContent=vol.value+'%';
});
})();