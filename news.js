(() => {
'use strict';
const dataUrl='news-data.json';
const root=document.getElementById('dailyNews');
if(!root)return;
const escapeHtml=value=>String(value||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function render(items,updated){
 const visibleItems=items.filter(item=>!item.category||item.category==='breaking');
 const cards=visibleItems.map(item=>{
  return '<article class="news-card"><div class="news-card-top"><span class="news-source">ملخص إخباري · المصدر: اليوم السابع</span><time>'+escapeHtml(item.date_label||'')+'</time></div>'+
   '<h3>'+escapeHtml(item.title_ar)+'</h3>'+
   (item.summary_ar?'<p>'+escapeHtml(item.summary_ar)+'</p>':'')+
   '</article>';
 }).join('');
 root.innerHTML='<div class="news-heading"><div><span class="news-eyebrow">آخر الأخبار العاجلة</span><h2>📰 أخبار اليوم</h2><p>أحدث الأخبار وملخصاتها داخل المنصة</p></div><span class="news-updated">'+(updated?'آخر تحديث: '+escapeHtml(updated):'')+'</span></div>'+
  (cards||'<p class="news-empty">لا توجد أخبار متاحة حاليًا. حاول مرة أخرى بعد قليل.</p>');
}
async function loadNews(){
 try{
  const response=await fetch(dataUrl+'?v='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('News unavailable');
  const data=await response.json();
  render(Array.isArray(data.items)?data.items:[],data.updated_label||data.updated_at||'');
 }catch(error){
  if(!root.querySelector('.news-card'))root.innerHTML='<div class="news-heading"><div><span class="news-eyebrow">LATEST EGYPT NEWS</span><h2>📰 أخبار اليوم</h2><p>تعذر تحميل الأخبار مؤقتًا.</p></div></div><p class="news-empty">تأكد من اتصال الإنترنت وحاول مرة أخرى.</p>';
 }
}
loadNews();
// الصفحة تعيد قراءة آخر نسخة منشورة كل دقيقة.
setInterval(loadNews,60*1000);
})();
