(() => {
'use strict';
const root=document.getElementById('yesterdayMatches');
if(!root)return;
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const cairoTime=value=>value?new Intl.DateTimeFormat('ar-EG',{timeZone:'Africa/Cairo',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(value)):'';
const score=item=>(item.home_goals===null||item.home_goals===undefined||item.away_goals===null||item.away_goals===undefined)?'لم تبدأ / لا توجد نتيجة':String(item.home_goals)+' - '+String(item.away_goals);
function render(data){
 const items=Array.isArray(data.items)?data.items:[];
 const groups=new Map();
 for(const item of items){const key=item.league||'مباريات أخرى';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);}
 const sections=[...groups.entries()].map(([league,matches])=>'<section class="match-league-group"><h3 class="match-league-title">🏆 '+esc(league)+'</h3>'+matches.map(item=>{
   const query='ملخص أهداف مباراة '+(item.home||'')+' '+(item.away||'')+' '+(data.date||'');
   const videoUrl='https://www.youtube.com/results?search_query='+encodeURIComponent(query);
   return '<article class="match-card yesterday-match-card">'+
    '<div class="match-team match-home">'+(item.home_logo?'<img src="'+esc(item.home_logo)+'" alt="" loading="lazy">':'')+'<strong>'+esc(item.home||'')+'</strong></div>'+
    '<div class="match-center"><div class="match-time"><strong>'+esc(cairoTime(item.date))+'</strong><span>'+esc(item.status_long||'')+'</span></div><div class="match-result"><strong class="match-score">'+esc(score(item))+'</strong></div></div>'+
    '<div class="match-team match-away">'+(item.away_logo?'<img src="'+esc(item.away_logo)+'" alt="" loading="lazy">':'')+'<strong>'+esc(item.away||'')+'</strong></div>'+
    '<div class="yesterday-video-link"><a href="'+esc(videoUrl)+'" target="_blank" rel="noopener noreferrer">▶ شاهد الأهداف والملخص على YouTube</a></div>'+
   '</article>';
 }).join('')+'</section>').join('');
 const dateLabel=data.date?new Intl.DateTimeFormat('ar-EG',{dateStyle:'full',timeZone:'Africa/Cairo'}).format(new Date(data.date+'T12:00:00+02:00')):'';
 root.innerHTML='<div class="news-heading"><div><span class="news-eyebrow">YESTERDAY MATCH HIGHLIGHTS</span><h2>🎬 ملخص مباريات أمس</h2><p>'+esc(dateLabel)+' · نتائج ومباريات اليوم السابق</p></div><span class="news-updated">'+(data.updated_label?'آخر تحديث: '+esc(data.updated_label):'')+'</span></div>'+
 '<div class="matches-summary"><strong>'+items.length+'</strong> مباراة من مباريات أمس</div>'+
 (sections||'<p class="news-empty">لا توجد مباريات مسجلة لليوم السابق حاليًا.</p>')+
 '<p class="sports-news-source">مصدر المواعيد والنتائج: <a href="'+esc(data.source_url||'https://www.filgoal.com/matches')+'" target="_blank" rel="noopener noreferrer">في الجول</a>. روابط الفيديو تفتح نتائج البحث عن الملخص على YouTube.</p>';
}
async function load(){
 try{const response=await fetch('matches-yesterday.json?v='+Date.now(),{cache:'no-store'});if(!response.ok)throw new Error('Unavailable');const data=await response.json();render(data);}
 catch(_){root.innerHTML='<div class="news-heading"><div><span class="news-eyebrow">YESTERDAY MATCH HIGHLIGHTS</span><h2>🎬 ملخص مباريات أمس</h2></div></div><p class="news-empty">لم يتم تجهيز قائمة مباريات أمس بعد. حاول التحديث بعد قليل.</p>';}
}
load();
setInterval(load,5*60*1000);
})();
