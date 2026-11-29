(() => {
'use strict';
const root=document.getElementById('dailyMatches');
if(!root)return;
const state={items:[],filter:'all',updatedAt:'',date:''};
const summaryCache=new Map();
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
function leagueCode(m){
 if(m.league_code)return m.league_code;
 const map={'Premier League':'eng.1','English Premier League':'eng.1','LaLiga':'esp.1','Spanish LALIGA':'esp.1','Bundesliga':'ger.1','German Bundesliga':'ger.1','Serie A':'ita.1','Italian Serie A':'ita.1','Ligue 1':'fra.1','French Ligue 1':'fra.1','UEFA Champions League':'uefa.champions','UEFA Europa League':'uefa.europa','Major League Soccer':'usa.1','Campeonato Brasileiro Série A':'bra.1','Brazilian Serie A':'bra.1','FIFA World Cup':'fifa.world','CAF Confederation Cup':'caf.confed'};
 return map[m.competition]||'';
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
 const sortedItems=[...items].sort((a,b)=>{
  const dateA=kickoffDate(a),dateB=kickoffDate(b);
  const timeA=dateA?dateA.getTime():Number.POSITIVE_INFINITY;
  const timeB=dateB?dateB.getTime():Number.POSITIVE_INFINITY;
  return timeA-timeB;
 });
 html+='<section class="matches-group">';
 for(const m of sortedItems){
  const homeLogo=safeUrl(m.home_logo),awayLogo=safeUrl(m.away_logo),url=safeUrl(m.url);
  const score=(isLive(m)||isFinished(m))&&m.home_score!==null&&m.away_score!==null&&m.home_score!==''&&m.away_score!==''?esc(m.home_score)+' - '+esc(m.away_score):'';
  const status=displayedStatus(m);
  const statusClass=isLive(m)?'live':isFinished(m)?'finished':'';
  html+='<article class="match-card '+(isFinished(m)?'match-card-clickable':'')+'" '+(isFinished(m)?'data-match-id="'+esc(m.id)+'" tabindex="0" role="button" aria-expanded="false"':'')+'><div class="match-team home">'+(homeLogo?'<img src="'+esc(homeLogo)+'" alt="">':'')+'<span>'+esc(m.home_team)+'</span></div><div class="match-center">'+(score?'<div class="match-score">'+score+'</div>':'<div class="match-time">'+esc(m.time||'--:--')+'</div>')+'<span class="match-status '+statusClass+'">'+esc(status)+'</span></div><div class="match-team away">'+(awayLogo?'<img src="'+esc(awayLogo)+'" alt="">':'')+'<span>'+esc(m.away_team)+'</span></div><div class="match-extra"><span class="match-channel">'+esc(m.competition||'مباريات أخرى')+(m.channel?' · 📺 '+esc(m.channel):m.round?' · '+esc(m.round):'')+'</span>'+(isFinished(m)?'<span class="match-open-hint">اضغط لعرض الملخص ＋</span>':'')+'</div></article>';
 }
 html+='</section>';
 root.innerHTML=html;bind();
}
function bind(){
 root.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{state.filter=btn.dataset.filter;render();}));
 root.querySelectorAll('.match-card-clickable').forEach(card=>{
  const open=()=>toggleMatchDetails(card,state.items.find(m=>String(m.id)===card.dataset.matchId));
  card.addEventListener('click',event=>{if(event.target.closest('a,button'))return;open();});
  card.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();open();}});
 });
 const refresh=root.querySelector('#matchesRefresh');if(refresh)refresh.addEventListener('click',load);
}
async function toggleMatchDetails(card,match){
 if(!match)return;
 const current=card.nextElementSibling;
 root.querySelectorAll('.match-details').forEach(panel=>panel.remove());
 root.querySelectorAll('.match-card-clickable').forEach(item=>item.setAttribute('aria-expanded','false'));
 if(current&&current.classList.contains('match-details'))return;
 const panel=document.createElement('section');
 panel.className='match-details';
 panel.innerHTML='<p class="match-details-loading">جارٍ تحميل ملخص المباراة...</p>';
 card.insertAdjacentElement('afterend',panel);
 card.setAttribute('aria-expanded','true');
 try{
  const key=String(match.id);
  let data=summaryCache.get(key);
  if(!data){
   const league=leagueCode(match);
   if(!league)throw new Error('league');
   const response=await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/'+encodeURIComponent(league)+'/summary?event='+encodeURIComponent(match.id),{cache:'no-store'});
   if(!response.ok)throw new Error('summary');
   data=await response.json();
   summaryCache.set(key,data);
  }
  if(!panel.isConnected)return;
  const plays=Array.isArray(data.scoringPlays)?data.scoringPlays:[];
  const videos=[...(Array.isArray(data.videos)?data.videos:[]),...(Array.isArray(data.highlights)?data.highlights:[])];
  // Only show actual match footage: highlight/recap/goal clips. Exclude studio analysis, previews, interviews and reaction videos.
  const videoTitle=v=>String(v.headline||v.title||v.description||'').toLowerCase();
  const analysisTerms=/analysis|analyst|breakdown|tactical|preview|prediction|reaction|debate|discussion|interview|press conference|studio|post.?game|post.?match|review|مدرب|تحليل|استوديو|مؤتمر صحفي|مقابلة|توقعات/;
  const matchClipTerms=/highlight|highlights|recap|goals?|extended.?highlights|match.?clip|goal.?clip|ملخص|أهداف|هدف|لقطات/;
  const uniqueVideos=[...new Map(videos.filter(v=>v&&v.id&&videoTitle(v)&&!analysisTerms.test(videoTitle(v))&&matchClipTerms.test(videoTitle(v))).map(v=>[String(v.id),v])).values()];
  const videoHtml=uniqueVideos.slice(0,3).map(v=>{
   const id=String(v.id).replace(/[^0-9]/g,'');
   if(!id)return '';
   return '<div class="match-video"><h4>'+esc(v.headline||v.title||'ملخص المباراة')+'</h4><iframe src="https://www.espn.com/core/video/iframe?id='+id+'" title="'+esc(v.headline||'فيديو المباراة')+'" loading="lazy" allowfullscreen></iframe></div>';
  }).join('');
  const goalsHtml=plays.length?'<div class="match-events"><h4>الأهداف</h4><ul>'+plays.map(play=>{
   const names=(play.participants||[]).map(p=>p.athlete?.displayName||p.name).filter(Boolean).join('، ');
   return '<li><strong>'+esc(play.clock?.displayValue||'')+'</strong> · '+esc(play.team?.displayName||'')+' — '+esc(names||play.type?.text||'هدف')+'</li>';
  }).join('')+'</ul></div>':'<p class="match-details-empty">لا تتوفر تفاصيل الأهداف لهذه المباراة.</p>';
  panel.innerHTML='<div class="match-details-heading"><strong>'+esc(match.home_team)+' '+esc(match.home_score)+' - '+esc(match.away_score)+' '+esc(match.away_team)+'</strong><span>'+esc(match.competition||'')+'</span></div>'+goalsHtml+(videoHtml||'<p class="match-details-empty">فيديو الملخص غير متاح حاليًا لهذه المباراة.</p>');
 }catch(error){
  if(panel.isConnected)panel.innerHTML='<p class="match-details-empty">تعذر تحميل تفاصيل المباراة حاليًا. حاول مرة أخرى لاحقًا.</p>';
 }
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
