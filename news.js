(() => {
'use strict';
const dataUrl='news-data.json';
const labels={breaking:'🚨 عاجل',sports:'⚽ رياضة'};
const state={category:'breaking',items:[]};
const root=document.getElementById('dailyNews');
if(!root)return;
const escapeHtml=value=>String(value||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function render(){
 const current=state.items.filter(item=>item.category===state.category);
 const tabs=Object.entries(labels).map(([key,label])=>'<button type="button" class="news-tab'+(key===state.category?' active':'')+'" data-news-category="'+key+'" aria-pressed="'+(key===state.category)+'">'+label+'</button>').join('');
 const cards=current.map((item,index)=>{
  const url=/^https?:\/\//i.test(item.url||'')?item.url:'#';
  const titleAr=escapeHtml(item.title_ar),summaryAr=escapeHtml(item.summary_ar);
  const titleEn=escapeHtml(item.title_en),summaryEn=escapeHtml(item.summary_en);
  const date=escapeHtml(item.date_label||'');
  return '<article class="news-card"><div class="news-card-top"><span class="news-source">اليوم السابع</span><time>'+date+'</time></div>'+
   '<section class="news-arabic" dir="rtl"><span class="news-language">الخبر بالعربية</span><h3>'+titleAr+'</h3><p>'+summaryAr+'</p></section>'+
   '<section class="news-english" lang="en" dir="ltr"><span class="news-language">IN ENGLISH</span><h3>'+titleEn+'</h3><p>'+summaryEn+'</p></section>'+
   '<div class="news-card-actions"><button type="button" class="news-listen" data-news-speak="'+index+'">🔊 استمع للإنجليزية</button><a href="'+escapeHtml(url)+'" target="_blank" rel="noopener noreferrer">اقرأ الخبر في اليوم السابع ↗</a></div></article>';
 }).join('');
 root.innerHTML='<div class="news-heading"><div><span class="news-eyebrow">LEARN ENGLISH WITH THE NEWS</span><h2>📰 خبر اليوم</h2><p>اختر نوع الأخبار واقرأ الخبر بالعربية والإنجليزية</p></div><span class="news-updated">'+(state.items[0]?.updated_label?'آخر تحديث: '+escapeHtml(state.items[0].updated_label):'')+'</span></div>'+
  '<div class="news-tabs" role="tablist" aria-label="نوع الأخبار">'+tabs+'</div>'+
  (cards||'<p class="news-empty">لا توجد أخبار متاحة في هذا القسم حاليًا. حاول مرة أخرى لاحقًا.</p>');
 root.querySelectorAll('[data-news-category]').forEach(button=>button.addEventListener('click',()=>{if('speechSynthesis'in window)window.speechSynthesis.cancel();state.category=button.dataset.newsCategory;render();}));
 root.querySelectorAll('[data-news-speak]').forEach(button=>button.addEventListener('click',()=>{
  const item=current[Number(button.dataset.newsSpeak)];if(!item||!('speechSynthesis'in window))return;
  window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(item.title_en+'. '+item.summary_en);utterance.lang='en-US';utterance.rate=.88;
  const voice=speechSynthesis.getVoices().find(v=>/^en/i.test(v.lang));if(voice)utterance.voice=voice;speechSynthesis.speak(utterance);
 }));
}
async function loadNews(){
 try{
  const response=await fetch(dataUrl+'?v='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('News unavailable');
  const data=await response.json();
  state.items=Array.isArray(data.items)?data.items:[];
  render();
 }catch(error){
  if(!state.items.length)root.innerHTML='<div class="news-heading"><div><span class="news-eyebrow">LEARN ENGLISH WITH THE NEWS</span><h2>📰 خبر اليوم</h2><p>الأخبار غير متاحة مؤقتًا. حاول مرة أخرى لاحقًا.</p></div></div><p class="news-empty">تعذر تحميل الأخبار الآن.</p>';
 }
}
loadNews();
// Refresh displayed news every minute; GitHub Actions fetches fresh news every five minutes.
setInterval(loadNews,60*1000);
})();