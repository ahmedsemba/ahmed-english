(() => {
'use strict';
const API='https://api.alquran.cloud/v1';
const SVG_BASE='https://raw.githubusercontent.com/quran-ws/quran-svg/main/mushafs/hafs/kfqc/svg/';
const CDN_BASE='https://cdn.quran.ws/svg/pages/v1.1.1/hafs-kfqc/';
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
let currentPage=1,zoom=100,loading=false,requestNo=0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path){
 const response=await fetch(API+path,{cache:'force-cache'});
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
 const svg=pageEl.querySelector('svg');
 if(svg)svg.style.width=zoom+'%';
 pageEl.style.width='100%';
 zoomLevel.textContent=zoom+'%';
}
async function fetchSvg(url){
 const response=await fetch(url,{cache:'force-cache'});
 if(!response.ok)throw new Error('HTTP '+response.status);
 const source=await response.text();
 if(!source.includes('<svg'))throw new Error('Invalid SVG');
 const doc=new DOMParser().parseFromString(source,'image/svg+xml');
 if(doc.querySelector('parsererror'))throw new Error('تعذر قراءة صورة الصفحة');
 const svg=doc.documentElement;
 svg.removeAttribute('width');
 svg.removeAttribute('height');
 svg.setAttribute('preserveAspectRatio','xMidYMid meet');
 svg.style.width='100%';
 svg.style.height='auto';
 svg.style.display='block';
 svg.style.maxWidth='100%';
 return document.importNode(svg,true);
}
async function showPage(number,save=true){
 const target=Math.max(1,Math.min(604,Number(number)||1));
 const token=++requestNo;
 loading=true;
 currentPage=target;
 statusEl.textContent='جارٍ تحميل صفحة المصحف '+target+'...';
 pageEl.innerHTML='<div class="quran-loading">جارٍ تحميل الصفحة...</div>';
 updateControls();
 try{
  let svg;
  const file=String(target).padStart(3,'0')+'.svg';
  try{svg=await fetchSvg(SVG_BASE+file);}
  catch(firstError){svg=await fetchSvg(CDN_BASE+file);}
  if(token!==requestNo)return;
  pageEl.replaceChildren(svg);
  statusEl.textContent='مصحف المدينة المنورة · حفص عن عاصم · الرسم العثماني · صفحة '+target;
  setZoom(100);
  if(save){try{localStorage.setItem('ahmedQuranLastPage',String(target));}catch(_){}}
 }catch(error){
  if(token!==requestNo)return;
  pageEl.innerHTML='<div class="quran-loading">لم نتمكن من تحميل صفحة المصحف من المصدر. جرّب مرة أخرى بعد التأكد من الإنترنت.</div>';
  statusEl.textContent='تعذر تحميل الصفحة ('+esc(error.message)+')';
 }finally{if(token===requestNo)loading=false;}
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