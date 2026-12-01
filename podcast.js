(()=>{
const FEED='https://podcasts.files.bbci.co.uk/p02pc9tn.rss';
const audio=document.getElementById('podcastAudio');
const btn=document.getElementById('podcastToggle');
const status=document.getElementById('podcastStatus');
const title=document.getElementById('podcastTitle');
const desc=document.getElementById('podcastDescription');
const source=document.getElementById('podcastSource');
const vol=document.getElementById('podcastVolume');
const volOut=document.getElementById('podcastVolumeValue');
const now=new Date();
const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
let episodes=[],currentIndex=0;
audio.volume=.75;
function cleanDescription(value){
 const box=document.createElement('div');box.innerHTML=value||'';
 return (box.textContent||'English episode from BBC 6 Minute English.').replace(/\s+/g,' ').trim().slice(0,260);
}
function setMediaSession(item){
 if(!('mediaSession' in navigator))return;
 try{navigator.mediaSession.metadata=new MediaMetadata({title:item.title||'بودكاست',artist:'BBC Learning English',album:'6 Minute English'});navigator.mediaSession.setActionHandler('play',()=>audio.play().catch(()=>{}));navigator.mediaSession.setActionHandler('pause',()=>audio.pause());navigator.mediaSession.setActionHandler('stop',()=>audio.pause());navigator.mediaSession.setActionHandler('previoustrack',()=>{showEpisode(currentIndex-1);playCurrent()});navigator.mediaSession.setActionHandler('nexttrack',()=>nextEpisode(true));}catch(e){}
}
function showEpisode(index){
 currentIndex=(index+episodes.length)%episodes.length;
 const item=episodes[currentIndex];
 audio.src=String(item.enclosure.link).replace(/^http:/i,'https:');
 title.textContent=item.title||'حلقة بودكاست';
 desc.textContent=cleanDescription(item.description);
 btn.disabled=false;
 btn.textContent='▶ تشغيل الحلقة';
 status.textContent='حلقة اليوم جاهزة للاستماع باللغة الإنجليزية.';
 setMediaSession(item);
}
async function playCurrent(){
 try{await audio.play();btn.textContent='Ⅱ إيقاف الحلقة';status.textContent='يتم تشغيل الحلقة الآن.'}
 catch(e){btn.textContent='▶ تشغيل الحلقة';status.textContent='تعذر تشغيل الحلقة. جرّب مرة أخرى.'}
}
function nextEpisode(autoplay){
 if(!episodes.length)return;
 showEpisode(currentIndex+1);
 if(autoplay)playCurrent();
}
function fail(){
 status.textContent='تعذر تحميل قائمة الحلقات الآن. حاول تحديث الصفحة لاحقًا.';
 title.textContent='BBC 6 Minute English';
 btn.disabled=true;
}
const cacheKey='ahmedPodcastFeedCache';
async function loadFeed(){
 try{
  const cached=JSON.parse(localStorage.getItem(cacheKey)||'null');
  if(cached&&Date.now()-cached.savedAt<86400000)return cached.data;
 }catch(e){}
 const response=await fetch('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(FEED));
 if(!response.ok)throw Error('feed');
 const data=await response.json();
 if(data.status!=='ok')throw Error('feed status');
 try{localStorage.setItem(cacheKey,JSON.stringify({savedAt:Date.now(),data}))}catch(e){}
 return data;
}
loadFeed().then(data=>{
 episodes=(data.items||[])
  .filter(x=>x.enclosure&&x.enclosure.link&&(!x.enclosure.rating||String(x.enclosure.rating.value).toLowerCase()!=='true')&&/audio|mp3|mpeg/i.test((x.enclosure.type||'')+' '+x.enclosure.link))
  .sort((a,b)=>new Date(b.pubDate)-new Date(a.pubDate));
 if(!episodes.length)throw Error('no audio');
 currentIndex=((day%episodes.length)+episodes.length)%episodes.length;
 showEpisode(currentIndex);
 source.innerHTML='المصدر: <a href="https://www.bbc.co.uk/learningenglish/english/features/6-minute-english" target="_blank" rel="noopener noreferrer">BBC Learning English – 6 Minute English</a><br>يتم اختيار حلقة مختلفة تلقائيًا كل يوم.';
}).catch(fail);
btn.addEventListener('click',()=>{if(audio.paused)playCurrent();else{audio.pause();btn.textContent='▶ استكمال الحلقة';status.textContent='تم إيقاف الحلقة مؤقتًا.'}});
audio.addEventListener('play',()=>{if('mediaSession' in navigator)navigator.mediaSession.playbackState='playing'});
audio.addEventListener('pause',()=>{if('mediaSession' in navigator)navigator.mediaSession.playbackState='paused'});
audio.addEventListener('ended',()=>nextEpisode(true));
audio.addEventListener('error',()=>{if(episodes.length>1){status.textContent='تعذر تشغيل هذه الحلقة، جارٍ الانتقال للتالية...';nextEpisode(true)}else{status.textContent='تعذر تشغيل الملف الصوتي.'}});
vol.addEventListener('input',()=>{audio.volume=Number(vol.value)/100;volOut.textContent=vol.value+'%'});
})();