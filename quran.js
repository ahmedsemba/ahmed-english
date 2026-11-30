(() => {
'use strict';
const API='https://api.alquran.cloud/v1';
const RAW='https://raw.githubusercontent.com/quran-ws/quran-svg/main/mushafs/hafs/kfqc/svg/';
const CDN='https://cdn.quran.ws/svg/pages/v1.1.1/hafs-kfqc/';
const pageEl=document.getElementById('quranPage');
if(!pageEl)return;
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
 statusEl.textContent='';
 pageEl.innerHTML='<div class="quran-loading">جارٍ تحميل الصفحة...</div>';
 const img=document.createElement('img');
 img.alt='صفحة المصحف الشريف رقم '+page;
 img.decoding='async';
 img.loading='eager';
 let triedFallback=false;
 img.onload=()=>{
  if(token!==requestNo)return;
  pageEl.replaceChildren(img);
  statusEl.textContent='';
  if(save){try{localStorage.setItem('ahmedQuranLastPage',String(page));}catch(_){}}
 };
 img.onerror=()=>{
  if(token!==requestNo)return;
  if(!triedFallback){
   triedFallback=true;
   img.src=CDN+page+'.svg';
  }else{
   pageEl.innerHTML='<div class="quran-loading">تعذر تحميل صورة صفحة المصحف. تحقق من اتصال الإنترنت.</div>';
   statusEl.textContent='';
  }
 };
 img.src=RAW+page+'.svg';
}
async function loadIndexes(){
 try{
  const surahs=await api('/surah');
  surahSelect.innerHTML='<option value="">انتقل إلى سورة</option>'+surahs.map(s=>'<option value="'+s.number+'">'+esc(s.name.replace(/^سُورَةُ\s*/,''))+'</option>').join('');
  juzSelect.innerHTML='<option value="">انتقل إلى جزء</option>'+Array.from({length:30},(_,i)=>'<option value="'+(i+1)+'">الجزء '+(i+1)+'</option>').join('');
 }catch(_){
  surahSelect.innerHTML='<option value="">تعذر تحميل السور</option>';
  statusEl.textContent='تعذر تحميل فهرس السور والأجزاء.';
 }
}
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