(() => {
'use strict';
const dataUrl='news-data.json';
const root=document.getElementById('dailyNews');
if(!root)return;
const escapeHtml=value=>String(value||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function render(items,updated){
 const visibleItems=items.filter(item=>!item.category||item.category==='breaking');
 const cards=visibleItems.map(item=>{
  const url=/^https?:\/\//i.test(item.url||'')?item.url:'https://www.youm7.com/Section/%D8%A3%D8%AE%D8%A8%D8%A7%D8%B1-%D8%B9%D8%A7%D8%AC%D9%84%D8%A9/65/1';
  return '<article class="news-card"><div class="news-card-top"><span class="news-source">اليوم السابع · أخبار عاجلة</span><time>'+escapeHtml(item.date_label||'')+'</time></div>'+
   '<h3>'+escapeHtml(item.title_ar)+'</h3>'+
   (item.summary_ar?'<p>'+escapeHtml(item.summary_ar)+'</p>':'')+
   '<div class="news-card-actions"><a href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer">اقرأ الخبر كاملاً في اليوم السابع ↗</a></div></article>';
 }).join('');
 root.innerHTML='<div class="news-heading"><div><span class="news-eyebrow">آخر الأخبار العاجلة</span><h2>📰 أخبار اليوم</h2><p>أحدث الأخبار العاجلة من موقع اليوم السابع</p></div><span class="news-updated">'+(updated?'آخر تحديث: '+escapeHtml(updated):'')+'</span></div>'+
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
