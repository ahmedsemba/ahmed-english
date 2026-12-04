(() => {
'use strict';
const root=document.getElementById('sportsNews');
if(!root)return;
const esc=value=>String(value||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function render(items,updated){
 const cards=items.map(item=>{
  const url=/^https:\/\/www\.rosaelyoussef\.com\/\d+$/.test(String(item.url||''))?item.url:'';
  const image=/^https:\/\/cdn\.rosaelyoussef\.com\//.test(String(item.image||''))?item.image:'';
  return '<article class="news-card sports-news-card">'+
   (image?'<img class="sports-news-image" src="'+esc(image)+'" alt="" loading="lazy">':'')+
   '<h3>'+esc(item.title)+'</h3>'+
   (item.date?'<div class="sports-news-date">'+esc(item.date)+'</div>':'')+
   (url?'<div class="news-card-actions"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">رابط الخبر من بوابة روز اليوسف ↗</a></div>':'')+
   '</article>';
 }).join('');
 root.innerHTML='<div class="news-heading"><div><span class="news-eyebrow">ROSA EL YOUSSEF · SPORTS</span><h2>🏅 أخبار الرياضة</h2><p>أحدث الأخبار من الصفحة الأولى لقسم الرياضة</p></div><span class="news-updated">'+(updated?'آخر تحديث: '+esc(updated):'')+'</span></div>'+
  (cards||'<p class="news-empty">لا توجد أخبار متاحة حاليًا. حاول مرة أخرى لاحقًا.</p>')+
  '<p class="sports-news-source">المصدر: <a href="https://www.rosaelyoussef.com/category/62" target="_blank" rel="noopener noreferrer">بوابة روز اليوسف – رياضة</a></p>';
}
async function load(){
 try{
  const response=await fetch('sports-news-data.json?v='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('Unavailable');
  const data=await response.json();
  render(Array.isArray(data.items)?data.items:[],data.updated_label||'');
 }catch(error){
  if(!root.querySelector('.sports-news-card'))root.innerHTML='<div class="news-heading"><div><span class="news-eyebrow">SPORTS NEWS</span><h2>🏅 أخبار الرياضة</h2></div></div><p class="news-empty">تعذر تحميل الأخبار مؤقتًا. حاول مرة أخرى بعد قليل.</p>';
 }
}
load();
setInterval(load,5*60*1000);
})();