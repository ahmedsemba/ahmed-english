(() => {
'use strict';
const API='https://api.alquran.cloud/v1';
const pageEl=document.getElementById('quranPage');
if(!pageEl)return;
const pageInput=document.getElementById('pageInput');
const surahSelect=document.getElementById('surahSelect');
const juzSelect=document.getElementById('juzSelect');
const statusEl=document.getElementById('quranStatus');
const indicator=document.getElementById('pageIndicator');
const prev=document.getElementById('prevPage');
const next=document.getElementById('nextPage');
const swipeArea=document.getElementById('quranSwipeArea');
let currentPage=1;
let surahs=[];
let loading=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path){const response=await fetch(API+path,{cache:'force-cache'});if(!response.ok)throw new Error('تعذر الاتصال بمصدر المصحف');const json=await response.json();if(json.code!==200)throw new Error(json.status||'تعذر تحميل البيانات');return json.data;}
function updateControls(){pageInput.value=currentPage;indicator.textContent='صفحة '+currentPage+' من 604';prev.disabled=currentPage<=1;next.disabled=currentPage>=604;}
async function showPage(number,save=true){
 const target=Math.max(1,Math.min(604,Number(number)||1));
 if(loading)return;
 loading=true;statusEl.textContent='جارٍ تحميل الصفحة '+target+'...';pageEl.innerHTML='<div class="quran-loading">جارٍ تحميل الصفحة...</div>';
 try{
  const data=await api('/page/'+target+'/quran-uthmani');
  currentPage=target;
  let html='';
  let lastSurah=0;
  for(const ayah of (data.ayahs||[])){
   const surah=ayah.surah||{};
   if(surah.number!==lastSurah){
    if(lastSurah!==0)html+='';
    html+='<div class="quran-surah-heading">'+esc(surah.name||'')+'</div>';
    if(Number(surah.number)!==9&&Number(ayah.numberInSurah)===1)html+='<div class="quran-basmalah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>';
    lastSurah=surah.number;
   }
   html+='<span class="quran-ayah">'+esc(ayah.text)+' <span class="quran-ayah-number">'+Number(ayah.numberInSurah)+'</span></span>';
  }
  pageEl.innerHTML=html||'<div class="quran-loading">لا توجد آيات لهذه الصفحة.</div>';
  statusEl.textContent='مصحف المدينة المنورة · '+((data.ayahs&&data.ayahs[0]&&data.ayahs[0].surah&&data.ayahs[0].surah.name)||'القرآن الكريم');
  updateControls();
  if(save){try{localStorage.setItem('ahmedQuranLastPage',String(currentPage));}catch(_){}}
 }catch(error){pageEl.innerHTML='<div class="quran-loading">تعذر تحميل الصفحة. تأكد من اتصال الإنترنت ثم أعد المحاولة.</div>';statusEl.textContent=error.message||'حدث خطأ أثناء التحميل';}
 finally{loading=false;}
}
async function loadIndexes(){
 try{
  surahs=await api('/surah');
  surahSelect.innerHTML='<option value="">انتقل إلى سورة...</option>'+surahs.map(s=>'<option value="'+s.number+'">'+esc(s.name.replace(/^سُورَةُ\s*/,'') )+'</option>').join('');
  juzSelect.innerHTML='<option value="">انتقل إلى جزء...</option>'+Array.from({length:30},(_,i)=>'<option value="'+(i+1)+'">الجزء '+(i+1)+'</option>').join('');
 }catch(_){statusEl.textContent='تعذر تحميل فهرس السور؛ يمكنك التنقل برقم الصفحة.';}
}
document.getElementById('goPage').addEventListener('click',()=>showPage(pageInput.value));
pageInput.addEventListener('keydown',e=>{if(e.key==='Enter')showPage(pageInput.value);});
surahSelect.addEventListener('change',async()=>{if(!surahSelect.value)return;statusEl.textContent='جارٍ الانتقال إلى السورة...';try{const s=await api('/surah/'+surahSelect.value+'/quran-uthmani');await showPage(s.ayahs[0].page);}catch(_){statusEl.textContent='تعذر الانتقال إلى السورة.';}});
juzSelect.addEventListener('change',async()=>{if(!juzSelect.value)return;statusEl.textContent='جارٍ الانتقال إلى الجزء...';try{const j=await api('/juz/'+juzSelect.value+'/quran-uthmani');await showPage(j.ayahs[0].page);}catch(_){statusEl.textContent='تعذر الانتقال إلى الجزء.';}});
prev.addEventListener('click',()=>showPage(currentPage-1));
next.addEventListener('click',()=>showPage(currentPage+1));
let touchStartX=0;
swipeArea.addEventListener('touchstart',e=>{touchStartX=e.changedTouches[0].screenX;},{passive:true});
swipeArea.addEventListener('touchend',e=>{const delta=e.changedTouches[0].screenX-touchStartX;if(Math.abs(delta)>55)showPage(currentPage+(delta<0?1:-1));},{passive:true});
(async()=>{await loadIndexes();let saved=1;try{saved=Number(localStorage.getItem('ahmedQuranLastPage'))||1;}catch(_){}await showPage(saved,false);})();
})();