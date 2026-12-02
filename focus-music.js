(()=>{
const btn=document.getElementById('musicToggle'),range=document.getElementById('musicVolume'),out=document.getElementById('musicVolumeValue'),status=document.getElementById('musicStatus'),mood=document.getElementById('musicMood'),desc=document.getElementById('musicDescription'),credit=document.getElementById('musicCredit');
const tracks=[
['Andante — Piano Concerto No. 21','Wolfgang Amadeus Mozart','حركة أندانتي الهادئة من كونشيرتو البيانو رقم 21.','W._A._Mozart_-_Andante_from_Piano_Concerto_K_467_b._1-23_fading.ogg','W._A._Mozart_-_Andante_from_Piano_Concerto_K_467_b._1-23_fading.ogg'],
['Nocturne in E-flat major, Op. 9 No. 2','Frédéric Chopin','نوكتورن شوبان الشهير، بعزف بيانو هادئ وناعم.','Chopin.Nocturne.Es-Dur.opus.9.2.ogg','Chopin.Nocturne.Es-Dur.opus.9.2.ogg'],
['Nocturne in F minor, Op. 55 No. 1','Frédéric Chopin','مقطوعة بيانو هادئة من نوكتورنات شوبان.','Chopin_-_Nocturne-op-55-no-1.ogg','Chopin_-_Nocturne-op-55-no-1.ogg'],
['Nocturne in E-flat major, Op. 55 No. 2','Frédéric Chopin','مقطوعة بيانو كلاسيكية هادئة بإيقاع رقيق.','Chopin_-_Nocturne-op-55-no-2.ogg','Chopin_-_Nocturne-op-55-no-2.ogg'],
['Nocturne in G minor, Op. 37 No. 1','Frédéric Chopin','نوكتورن هادئ لشوبان مناسب للاستماع أثناء المذاكرة.','Chopin-_Nocturne_op._37_no._1.ogg','Chopin-_Nocturne_op._37_no._1.ogg'],
['Moonlight Sonata — First Movement','Ludwig van Beethoven','الحركة الأولى الهادئة من سوناتا ضوء القمر لبيتهوفن.','Moonlight_Sonata.ogg','Moonlight_Sonata.ogg'],
['Air on the G String','Johann Sebastian Bach','مقطوعة باخ الكلاسيكية الهادئة بآلات وترية مع البيانو.','Air_%28Bach%29.ogg','Air_%28Bach%29.ogg'],
['Clair de Lune','Claude Debussy','ضوء القمر — مقطوعة بيانو رقيقة وهادئة لديبوسي.','Clair_de_Lune_by_Claude_Debussy_%281905%2C_piano_solo%29.opus','Clair_de_Lune_by_Claude_Debussy_%281905%2C_piano_solo%29.opus']
];
const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),p={};parts.forEach(x=>p[x.type]=x.value);
const n=Math.floor(Date.UTC(+p.year,+p.month-1,+p.day)/86400000),t=tracks[((n%tracks.length)+tracks.length)%tracks.length];
const page='https://commons.wikimedia.org/wiki/File:'+t[4],audio=new Audio('https://commons.wikimedia.org/wiki/Special:Redirect/file/'+t[3]);
audio.preload='none';audio.loop=true;audio.volume=.18;mood.textContent=t[1]+' — '+t[0];desc.textContent=t[2]+' تتغير المقطوعة تلقائيًا كل يوم حسب توقيت القاهرة.';
credit.innerHTML='التسجيل من ويكيميديا كومنز؛ راجع <a href="'+page+'" target="_blank" rel="noopener">المصدر والترخيص</a>.';
range.value='18';out.textContent='18%';
function sync(){btn.textContent=audio.paused?'▶ تشغيل الموسيقى':'Ⅱ إيقاف الموسيقى'}
if('mediaSession'in navigator&&typeof MediaMetadata!=='undefined'){try{navigator.mediaSession.metadata=new MediaMetadata({title:t[0],artist:t[1],album:'موسيقى هادئة للمذاكرة'});navigator.mediaSession.setActionHandler('play',()=>audio.play().catch(()=>{}));navigator.mediaSession.setActionHandler('pause',()=>audio.pause())}catch(e){}}
btn.addEventListener('click',async()=>{if(audio.paused){try{await audio.play();status.textContent='تعمل الآن: '+t[0]+' — '+t[1]+'.'}catch(e){status.textContent='تعذر التشغيل؛ تحقق من اتصال الإنترنت.'}}else{audio.pause();status.textContent='تم إيقاف الموسيقى مؤقتًا.'}sync()});
audio.addEventListener('play',sync);audio.addEventListener('pause',sync);audio.addEventListener('error',()=>status.textContent='تعذر تحميل المقطوعة من المصدر. تحقق من اتصال الإنترنت.');
range.addEventListener('input',()=>{audio.volume=Number(range.value)/100;out.textContent=range.value+'%'});
window.addEventListener('pagehide',()=>{audio.pause();audio.src=''});
})();