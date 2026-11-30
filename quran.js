(() => {
'use strict';
const API='https://api.alquran.cloud/v1';
const RAW='https://raw.githubusercontent.com/quran-ws/quran-svg/main/mushafs/hafs/kfqc/svg/';
const CDN='https://cdn.quran.ws/svg/pages/v1.1.1/hafs-kfqc/';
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
let currentPage=1,requestNo=0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path){
 const res=await fetch(API+path,{cache:'force-cache'});
 if(!res.ok)throw new Error('تعذر تحميل الفهرس');
 const data=await res.json();
 if(data.code!==200)throw new Error('تعذر تحميل الفهرس');
 return data.data;
}
function controls(){
 pageInput.value=currentPage;
 indicator.textContent='صفحة '+currentPage+' من 604';
 prev.disabled=currentPage===1;
 next.disabled=currentPage===604;
}
async function getSvg(url){
 const res=await fetch(url,{cache:'force-cache',mode:'cors'});
 if(!res.ok)throw new Error('HTTP '+res.status);
 let svgText=await res.text();
 svgText=svgText.replace(/^\s*<\?xml[^?]*\?>\s*/i,'');
 if(!/<svg[\s>]/i.test(svgText))throw new Error('ملف الصفحة غير صالح');
 return svgText;
}
async function showPage(value,save=true){
 const page=Math.max(1,Math.min(604,parseInt(value,10)||1));
 const token=++requestNo;
 currentPage=page;
 controls();
 statusEl.textContent='جارٍ تحميل صفحة '+page+'...';
 pageEl.innerHTML='<div class="quran-loading">جارٍ تحميل الصفحة...</div>';
 const file=String(page).padStart(3,'0')+'.svg';
 try{
  let svgText;
  try{svgText=await getSvg(RAW+file);}
  catch(_){svgText=await getSvg(CDN+file);}
  if(token!==requestNo)return;
  pageEl.innerHTML=svgText;
  const svg=pageEl.querySelector('svg');
  if(!svg)throw new Error('لم يتم العثور على رسم الصفحة');
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.style.cssText='display:block;width:100%;height:auto;max-width:100%;';
  const groups=svg.querySelectorAll('#content,#ayah_markers');
  groups.forEach(g=>g.style.pointerEvents='none');
  statusEl.textContent='مصحف المدينة · حفص عن عاصم · صفحة '+page;
  if(save){try{localStorage.setItem('ahmedQuranLastPage',String(page));}catch(_){}}
 }catch(err){
  if(token!==requestNo)return;
  pageEl.innerHTML='<div class="quran-loading">لم يتم تحميل صورة المصحف. حاول مرة أخرى.</div>';
  statusEl.textContent='تعذر تحميل الصفحة: '+esc(err.message);
 }
}
async function loadIndexes(){
 try{
  const surahs=await api('/surah');
  surahSelect.innerHTML='<option value="">انتقل إلى سورة</option>'+surahs.map(s=>'<option value="'+s.number+'">'+esc(s.name.replace(/^سُورَةُ\s*/,''))+'</option>').join('');
  juzSelect.innerHTML='<option value="">انتقل إلى جزء</option>'+Array.from({length:30},(_,i)=>'<option value="'+(i+1)+'">الجزء '+(i+1)+'</option>').join('');
 }catch(_){
  surahSelect.innerHTML='<option value="">تعذر تحميل السور</option>';
  statusEl.textContent='تعذر تحميل فهرس السور والأجزاء؛ يمكنك استخدام رقم الصفحة.';
 }
}
document.getElementById('goPage').addEventListener('click',()=>showPage(pageInput.value));
pageInput.addEventListener('keydown',e=>{if(e.key==='Enter')showPage(pageInput.value);});
surahSelect.addEventListener('change',async()=>{
 if(!surahSelect.value)return;
 statusEl.textContent='جارٍ الانتقال إلى السورة...';
 try{const data=await api('/surah/'+surahSelect.value+'/quran-uthmani');await showPage(data.ayahs[0].page);}
 catch(_){statusEl.textContent='تعذر الانتقال إلى السورة.';}
});
juzSelect.addEventListener('change',async()=>{
 if(!juzSelect.value)return;
 statusEl.textContent='جارٍ الانتقال إلى الجزء...';
 try{const data=await api('/juz/'+juzSelect.value+'/quran-uthmani');await showPage(data.ayahs[0].page);}
 catch(_){statusEl.textContent='تعذر الانتقال إلى الجزء.';}
});
prev.addEventListener('click',()=>showPage(currentPage-1));
next.addEventListener('click',()=>showPage(currentPage+1));
let startX=0;
swipeArea.addEventListener('touchstart',e=>{startX=e.changedTouches[0].screenX;},{passive:true});
swipeArea.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].screenX-startX;
 if(Math.abs(dx)>65)showPage(currentPage+(dx<0?1:-1));
},{passive:true});
(async()=>{
 await loadIndexes();
 let last=1;
 try{last=parseInt(localStorage.getItem('ahmedQuranLastPage'),10)||1;}catch(_){}
 await showPage(last,false);
})();
})();