(()=>{
const btn=document.getElementById('musicToggle');
const range=document.getElementById('musicVolume');
const out=document.getElementById('musicVolumeValue');
const status=document.getElementById('musicStatus');
const mood=document.getElementById('musicMood');
const desc=document.getElementById('musicDescription');
const audio=new Audio('https://commons.wikimedia.org/wiki/Special:Redirect/file/W._A._Mozart_-_Andante_from_Piano_Concerto_K_467_b._1-23_fading.ogg');
audio.preload='none';
audio.loop=true;
audio.volume=0.18;
// Expose playback controls and track details on the phone lock screen where supported.
if('mediaSession' in navigator){
 try{navigator.mediaSession.metadata=new MediaMetadata({title:'Mozart — Andante',artist:'Wolfgang Amadeus Mozart',album:'Piano Concerto No. 21'});navigator.mediaSession.setActionHandler('play',()=>audio.play().catch(()=>{}));navigator.mediaSession.setActionHandler('pause',()=>audio.pause());navigator.mediaSession.setActionHandler('stop',()=>audio.pause());}catch(e){}
}
audio.addEventListener('play',()=>{if('mediaSession' in navigator)navigator.mediaSession.playbackState='playing'});
audio.addEventListener('pause',()=>{if('mediaSession' in navigator)navigator.mediaSession.playbackState='paused'});
mood.textContent='موزارت — Andante';
desc.textContent='الحركة الهادئة من كونشيرتو البيانو رقم 21 لموزارت، بتسجيل كلاسيكي ناعم.';
range.value='18';
out.textContent='18%';
function setStatus(t){status.textContent=t}
function syncButton(){btn.textContent=audio.paused?'▶ تشغيل الموسيقى':'Ⅱ إيقاف الموسيقى'}
btn.addEventListener('click',async()=>{
 if(audio.paused){
  try{await audio.play();setStatus('موسيقى موزارت تعمل الآن، وستُعاد تلقائيًا عند نهايتها.')}
  catch(e){setStatus('تعذر تشغيل المقطوعة. تأكد من اتصال الإنترنت ثم حاول مرة أخرى.')}
 }else{audio.pause();setStatus('تم إيقاف الموسيقى مؤقتًا.')}
 syncButton();
});
audio.addEventListener('play',syncButton);
audio.addEventListener('pause',syncButton);
audio.addEventListener('error',()=>setStatus('تعذر تحميل المقطوعة من المصدر. تحقق من اتصال الإنترنت.'));
range.addEventListener('input',()=>{
 audio.volume=Number(range.value)/100;
 out.textContent=range.value+'%';
});
window.addEventListener('pagehide',()=>{audio.pause();audio.src=''});
})();