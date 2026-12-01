(()=>{
const btn=document.getElementById('musicToggle');
const range=document.getElementById('musicVolume');
const out=document.getElementById('musicVolumeValue');
const status=document.getElementById('musicStatus');
const mood=document.getElementById('musicMood');
const desc=document.getElementById('musicDescription');
const audio=new Audio('https://assets.mixkit.co/music/749/749.mp3');
audio.preload='none';
audio.loop=true;
audio.volume=0.22;
mood.textContent='Relaxation 05 — موسيقى هادئة';
desc.textContent='مقطوعة موسيقية حقيقية وناعمة بآلات الفلوت والهارب، بطابع هادئ مناسب للخلفية.';
range.value='22';
out.textContent='22%';
function setStatus(t){status.textContent=t}
function syncButton(){btn.textContent=audio.paused?'▶ تشغيل الموسيقى':'Ⅱ إيقاف الموسيقى'}
btn.addEventListener('click',async()=>{
 if(audio.paused){
  try{await audio.play();setStatus('الموسيقى تعمل الآن، وستُعاد تلقائيًا عند نهايتها.')}
  catch(e){setStatus('تعذر تشغيل المقطوعة. تأكد من اتصال الإنترنت ثم حاول مرة أخرى.')}
 }else{
  audio.pause();
  setStatus('تم إيقاف الموسيقى مؤقتًا.');
 }
 syncButton();
});
audio.addEventListener('play',syncButton);
audio.addEventListener('pause',syncButton);
audio.addEventListener('ended',()=>{if(audio.loop){setStatus('إعادة تشغيل الموسيقى.')}});
audio.addEventListener('error',()=>setStatus('تعذر تحميل المقطوعة من المصدر. تحقق من اتصال الإنترنت.'));
range.addEventListener('input',()=>{
 audio.volume=Number(range.value)/100;
 out.textContent=range.value+'%';
});
window.addEventListener('pagehide',()=>{audio.pause();audio.src=''});
})();