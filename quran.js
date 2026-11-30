(() => {
'use strict';
const API='https://api.alquran.cloud/v1';
const IMAGE_API='https://api.islamic.app/v1/mushaf/page/';
const FALLBACK='https://raw.githubusercontent.com/quran-ws/quran-svg/main/mushafs/hafs/kfqc/svg/';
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
const zoomLevel=document.getElementById('zoomLevel');
let currentPage=1,zoom=100,loading=false,loadToken=0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path){
 const response=await fetch(API+path,{cache:'no-store'});
 if(!response.ok)throw new Error('تعذر تحميل فهرس المصحف');
 const json=await response.json();
 if(json.code!==200)throw new Error(json.status||'تعذر تحميل البيانات');
 return json.data;
}
function updateControls(){
 pageInput.value=currentPage;
 indicator.textContent='صفحة '+currentPage+' من 604';
 prev.disabled=currentPage<=1;
 next.disabled=currentPage>=604;
}
function setZoom(value){
 zoom=Math.max(70,Math.min(180,value));
 const img=pageEl.querySelector('img');
 if(img)img.style.width=zoom+'%';
 pageEl.style.width=zoom+'%';
 zoomLevel.textContent=zoom+'%';
}
function pageImageUrl(page){return IMAGE_API+page+'.svg?font=uthmani&theme=light&width=1200';}
async function showPage(number,save=true){
 const target=Math.max(1,Math.min(604,Number(number)||1));
 if(loading)return;
 loading=true;
 const token=++loadToken;
 statusEl.textContent='جارٍ تحميل صفحة المصحف '+target+'...';
 pageEl.innerHTML='<div class="quran-loading">جارٍ تحميل الصفحة...</div>';
 const img=document.createElement('img');
 img.alt='صفحة المصحف الشريف رقم '+target;
 img.decoding='async';
 img.draggable=false;
 img.onload=()=>{
  if(token!==loadToken)return;
  pageEl.replaceChildren(img);
  statusEl.textContent='مصحف المدينة المنورة · الرسم العثماني · صفحة '+target;
  loading=false;
 };
 img.onerror=()=>{
  if(token!==loadToken)return;
  if(img.dataset.fallback!=='used'){
   img.dataset.fallback='used';
   img.src=FALLBACK+String(target).padStart(3,'0')+'.svg';
   return;
  }
  pageEl.innerHTML='<div class="quran-loading">تعذر تحميل صورة الصفحة من المصدرين. تأكد من اتصال الإنترنت ثم حاول مرة أخرى.</div>';
  statusEl.textContent='تعذر تحميل صفحة المصحف';
  loading=false;
 };
 img.src=pageImageUrl(target);
 currentPage=target;
 setZoom(100);
 updateControls();
 if(save){try{localStorage.setItem('ahmedQuranLastPage',String(currentPage));}catch(_){}}
}
async function loadIndexes(){
 try{
  const surahs=await api('/surah');
  surahSelect.innerHTML='<option value="">انتقل إلى سورة...</option>'+surahs.map(s=>'<option value="'+s.number+'">'+esc(s.name.replace(/^سُورَةُ\s*/,''))+'</option>').join('');
  juzSelect.innerHTML='<option value="">انتقل إلى جزء...</option>'+Array.from({length:30},(_,i)=>'<option value="'+(i+1)+'">الجزء '+(i+1)+'</option>').join('');
 }catch(_){statusEl.textContent='تعذر تحميل فهرس السور؛ يمكنك التنقل برقم الصفحة.';}
}
document.getElementById('goPage').addEventListener('click',()=>showPage(pageInput.value));
pageInput.addEventListener('keydown',e=>{if(e.key==='Enter')showPage(pageInput.value);});
surahSelect.addEventListener('change',async()=>{
 if(!surahSelect.value)return;
 statusEl.textContent='جارٍ الانتقال إلى السورة...';
 try{const s=await api('/surah/'+surahSelect.value+'/quran-uthmani');await showPage(s.ayahs[0].page);}
 catch(_){statusEl.textContent='تعذر الانتقال إلى السورة.';}
});
juzSelect.addEventListener('change',async()=>{
 if(!juzSelect.value)return;
 statusEl.textContent='جارٍ الانتقال إلى الجزء...';
 try{const j=await api('/juz/'+juzSelect.value+'/quran-uthmani');await showPage(j.ayahs[0].page);}
 catch(_){statusEl.textContent='تعذر الانتقال إلى الجزء.';}
});
prev.addEventListener('click',()=>showPage(currentPage-1));
next.addEventListener('click',()=>showPage(currentPage+1));
document.getElementById('zoomIn').addEventListener('click',()=>setZoom(zoom+10));
document.getElementById('zoomOut').addEventListener('click',()=>setZoom(zoom-10));
document.getElementById('zoomReset').addEventListener('click',()=>setZoom(100));
let touchStartX=0;
swipeArea.addEventListener('touchstart',e=>{touchStartX=e.changedTouches[0].screenX;},{passive:true});
swipeArea.addEventListener('touchend',e=>{
 const delta=e.changedTouches[0].screenX-touchStartX;
 if(Math.abs(delta)>65)showPage(currentPage+(delta<0?1:-1));
},{passive:true});
(async()=>{
 await loadIndexes();
 let saved=1;
 try{saved=Number(localStorage.getItem('ahmedQuranLastPage'))||1;}catch(_){}
 await showPage(saved,false);
})();
})();