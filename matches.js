(() => {
'use strict';
const root=document.getElementById('dailyMatches');
if(!root)return;
const state={items:[],filter:'all',updatedAt:'',date:''};
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const safeUrl=value=>/^https:\/\//i.test(String(value||''))?String(value):'';
const isLive=m=>/مباشر|جارية|الشوط|استراحة/.test(m.status||'');
const isFinished=m=>/انتهت|نهاية|مكتملة/.test(m.status||'');
function cairoOffset(date){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',timeZoneName:'longOffset'}).formatToParts(new Date(date+'T12:00:00Z'));
 return (parts.find(p=>p.type==='timeZoneName')?.value||'GMT+02:00').replace('GMT','');
}
function kickoffDate(m){
 if(!state.date||!/^\d{1,2}:\d{2}$/.test(m.time||''))return null;
 const offset=cairoOffset(state.date);
 const value=new Date(state.date+'T'+m.time+':00'+offset);
 return Number.isNaN(value.getTime())?null:value;
}
function displayedStatus(m){
 const status=String(m.status||'لم تبدأ');
 if(/لم تبدأ|لم تبدا/.test(status)){
  const kickoff=kickoffDate(m);
  // Never guess whether a match is live or finished: flag a past kickoff as unverified.
  if(kickoff&&Date.now()>kickoff.getTime()+15*60*1000)return 'الحالة غير محدثة';
 }
 return status;
}
function filtered(){return state.items.filter(m=>state.filter==='all'||(state.filter==='live'&&isLive(m))||(state.filter==='finished'&&isFinished(m))||(state.filter==='upcoming'&&!isLive(m)&&!isFinished(m)));}
function render(){
 const items=filtered();
 const counts={all:state.items.length,live:state.items.filter(isLive).length,finished:state.items.filter(isFinished).length,upcoming:state.items.filter(m=>!isLive(m)&&!isFinished(m)).length};
 const dateLabel=state.date?new Date(state.date+'T12:00:00').toLocaleDateString('ar-EG',{weekday:'long',year:'numeric',month:'long',day:'numeric'}):'مباريات اليوم';
 let html='<div class="matches-heading"><div><span class="matches-eyebrow">TODAY\'S FOOTBALL FIXTURES</span><h1>⚽ مباريات اليوم</h1><p>'+esc(dateLabel)+' · '+state.items.length+' مباراة · المصدر: <a href="https://www.espn.com/soccer/" target="_blank" rel="noopener noreferrer">ESPN</a></p></div><div class="matches-meta"><span>آخر تحديث: '+esc(state.updatedAt?new Date(state.updatedAt).toLocaleString('ar-EG'):'لم يتم التحديث بعد')+'</span><button type="button" class="matches-refresh" id="matchesRefresh">↻ تحديث</button></div></div>';
 const filters=[['all','كل المباريات'],['live','مباشر الآن'],['upcoming','لم تبدأ'],['finished','انتهت']];
 html+='<div class="matches-filters" role="group" aria-label="تصفية المباريات">'+filters.map(([key,label])=>'<button type="button" class="matches-filter '+(state.filter===key?'active':'')+'" data-filter="'+key+'">'+label+' ('+counts[key]+')</button>').join('')+'</div>';
 if(!items.length){html+='<p class="matches-empty">'+(state.items.length?'لا توجد مباريات في هذا التصنيف.':'لا توجد مباريات معلنة اليوم حتى الآن.')+'</p>';root.innerHTML=html;bind();return;}
 const groups=new Map();items.forEach(m=>{const key=m.competition||'مباريات أخرى';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(m);});
 for(const [competition,matches] of groups){
  html+='<section class="matches-group"><div class="matches-competition">'+(safeUrl(matches[0].competition_logo)?'<img src="'+esc(matches[0].competition_logo)+'" alt="">':'')+'<span>'+esc(competition)+'</span><small>'+matches.length+' مباراة</small></div>';
  for(const m of matches){
   const homeLogo=safeUrl(m.home_logo),awayLogo=safeUrl(m.away_logo),url=safeUrl(m.url);
   const score=(isLive(m)||isFinished(m))&&m.home_score!==null&&m.away_score!==null&&m.home_score!==''&&m.away_score!==''?esc(m.home_score)+' - '+esc(m.away_score):'';
   const status=displayedStatus(m);
   const statusClass=isLive(m)?'live':isFinished(m)?'finished':'';
   html+='<article class="match-card"><div class="match-team home">'+(homeLogo?'<img src="'+esc(homeLogo)+'" alt="">':'')+'<span>'+esc(m.home_team)+'</span></div><div class="match-center">'+(score?'<div class="match-score">'+score+'</div>':'<div class="match-time">'+esc(m.time||'--:--')+'</div>')+'<span class="match-status '+statusClass+'">'+esc(status)+'</span></div><div class="match-team away">'+(awayLogo?'<img src="'+esc(awayLogo)+'" alt="">':'')+'<span>'+esc(m.away_team)+'</span></div><div class="match-extra"><span class="match-channel">'+(m.channel?'📺 '+esc(m.channel):esc(m.round||''))+'</span>'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">تفاصيل المباراة ↗</a>':'')+'</div></article>';
  }
  html+='</section>';
 }
 root.innerHTML=html;bind();
}
function bind(){
 root.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{state.filter=btn.dataset.filter;render();}));
 const refresh=root.querySelector('#matchesRefresh');if(refresh)refresh.addEventListener('click',load);
}
async function load(){
 try{
  const response=await fetch('matches-data.json?v='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('تعذر تحميل البيانات');
  const data=await response.json();
  state.items=Array.isArray(data.matches)?data.matches:[];
  state.updatedAt=data.updated_at||'';state.date=data.date||'';render();
 }catch(error){root.innerHTML='<p class="matches-empty">تعذر تحميل المباريات مؤقتًا. حاول مرة أخرى بعد قليل.</p>';}
}
load();
// The page reads the latest published file every minute; GitHub Actions fetches source data every five minutes.
setInterval(load,60*1000);
})();
