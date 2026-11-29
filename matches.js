(() => {
'use strict';
const root=document.getElementById('dailyMatches');
if(!root)return;
const state={items:[],filter:'all',updatedAt:'',date:''};
const summaryCache=new Map();
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const safeUrl=value=>/^https:\/\//i.test(String(value||''))?String(value):'';
function youtubeVideoId(value){
 const url=safeUrl(value);
 const match=url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
 return match?match[1]:'';
}
function youtubeEmbedUrl(value){
 const id=youtubeVideoId(value);
 return id?'https://www.youtube-nocookie.com/embed/'+id:'';
}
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
function renderAvailableHighlights(){
 const videos=state.items.filter(m=>isFinished(m)&&youtubeVideoId(m.video_url));
 if(!videos.length)return '';
 return '<section class="available-highlights"><div class="available-highlights-heading"><h2>🎬 ملخصات وأهداف المباريات</h2><span>'+videos.length+' فيديو</span></div><div class="available-highlights-grid">'+videos.map(m=>{
  const id=youtubeVideoId(m.video_url);
  const thumbnail='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';
  return '<article class="available-highlight-card"><a class="available-highlight-link" href="'+esc(m.video_url)+'" target="_blank" rel="noopener noreferrer" aria-label="مشاهدة ملخص '+esc(m.home_team)+' ضد '+esc(m.away_team)+' على يوتيوب"><div class="available-highlight-thumb"><img src="'+thumbnail+'" alt="" loading="lazy"><span class="available-highlight-play" aria-hidden="true">▶</span></div><div class="available-highlight-info"><strong>'+esc(m.home_team)+' × '+esc(m.away_team)+'</strong><span>'+esc(m.home_score??'')+' - '+esc(m.away_score??'')+'</span></div><p>'+esc(m.video_title||'ملخص وأهداف المباراة')+'</p><span class="available-highlight-cta">▶ شاهد الملخص أو الأهداف على YouTube</span><small>المصدر: '+esc(m.video_source||'قناة فيديو')+'</small></a></article>';
 }).join('')+'</div></section>';
}
function displayedStatus(m){
 const status=String(m.status||'لم تبدأ');
 if(/لم تبدأ|لم تبدا/.test(status)){
  const kickoff=kickoffDate(m);
  if(kickoff&&Date.now()>kickoff.getTime()+15*60*1000)return 'الحالة غير محدثة';
 }
 return status;
}
function leagueCode(m){
 if(m.league_code)return m.league_code;
 const map={'Premier League':'eng.1','English Premier League':'eng.1','LaLiga':'esp.1','Spanish LALIGA':'esp.1','French Ligue 1':'fra.1','Ligue 1':'fra.1','UEFA Europa League':'uefa.europa','FIFA U20 World Cup':'fifa.world.u20','FIFA World Cup':'fifa.world','CAF Confederation Cup':'caf.confed'};
 return map[m.competition]||'';
}
function filtered(){return state.items.filter(m=>state.filter==='all'||(state.filter==='live'&&isLive(m))||(state.filter==='finished'&&isFinished(m))||(state.filter==='upcoming'&&!isLive(m)&&!isFinished(m)));}
function render(){
 const items=filtered();
 const counts={all:state.items.length,live:state.items.filter(isLive).length,finished:state.items.filter(isFinished).length,upcoming:state.items.filter(m=>!isLive(m)&&!isFinished(m)).length};
 const dateLabel=state.date?new Date(state.date+'T12:00:00').toLocaleDateString('ar-EG',{weekday:'long',year:'numeric',month:'long',day:'numeric'}):'مباريات اليوم';
 let html='<div class="matches-heading"><div><span class="matches-eyebrow">TODAY\'S FOOTBALL FIXTURES</span><h1>⚽ مباريات اليوم</h1><p>'+esc(dateLabel)+' · '+state.items.length+' مباراة · النتائج: <a href="https://www.espn.com/soccer/" target="_blank" rel="noopener noreferrer">ESPN</a> · مصادر الملخصات الرسمية: <a href="https://www.youtube.com/@beINSPORTS" target="_blank" rel="noopener noreferrer">beIN</a>، <a href="https://www.youtube.com/@UEFA" target="_blank" rel="noopener noreferrer">UEFA</a>، <a href="https://www.youtube.com/@LaLiga" target="_blank" rel="noopener noreferrer">LALIGA</a>، <a href="https://www.youtube.com/@CAF_TV" target="_blank" rel="noopener noreferrer">CAF</a>، <a href="https://www.youtube.com/@SportsUnitedeg" target="_blank" rel="noopener noreferrer">Sports United</a></p></div><div class="matches-meta"><span>آخر تحديث: '+esc(state.updatedAt?new Date(state.updatedAt).toLocaleString('ar-EG'):'لم يتم التحديث بعد')+'</span><button type="button" class="matches-refresh" id="matchesRefresh">↻ تحديث</button></div></div>';
 html+=renderAvailableHighlights();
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
  const homeLogo=safeUrl(m.home_logo),awayLogo=safeUrl(m.away_logo);
  const score=(isLive(m)||isFinished(m))&&m.home_score!==null&&m.away_score!==null&&m.home_score!==''&&m.away_score!==''?esc(m.home_score)+' - '+esc(m.away_score):'';
  const status=displayedStatus(m);
  const statusClass=isLive(m)?'live':isFinished(m)?'finished':'';
  html+='<article class="match-card '+(isFinished(m)?'match-card-clickable':'')+'" '+(isFinished(m)?'data-match-id="'+esc(m.id)+'" tabindex="0" role="button" aria-expanded="false"':'')+'><div class="match-team home">'+(homeLogo?'<img src="'+esc(homeLogo)+'" alt="">':'')+'<span>'+esc(m.home_team)+'</span></div><div class="match-center">'+(score?'<div class="match-score">'+score+'</div>':'<div class="match-time">'+esc(m.time||'--:--')+'</div>')+'<span class="match-status '+statusClass+'">'+esc(status)+'</span></div><div class="match-team away">'+(awayLogo?'<img src="'+esc(awayLogo)+'" alt="">':'')+'<span>'+esc(m.away_team)+'</span></div><div class="match-extra"><span class="match-channel">'+esc(m.competition||'مباريات أخرى')+(m.channel?' · 📺 '+esc(m.channel)+' (حسب بيانات المصدر)':m.round?' · '+esc(m.round):'')+'</span>'+(isFinished(m)?'<span class="match-open-hint">اضغط لعرض الأهداف والملخص ＋</span>':'')+'</div></article>';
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
 panel.innerHTML='<p class="match-details-loading">جارٍ تحميل تفاصيل المباراة...</p>';
 card.insertAdjacentElement('afterend',panel);
 card.setAttribute('aria-expanded','true');

 // ESPN goal events are optional; the Btolat video should still appear if ESPN is unavailable.
 let data={};
 try{
  const key=String(match.id);
  data=summaryCache.get(key);
  if(!data){
   const league=leagueCode(match);
   if(league){
    const response=await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/'+encodeURIComponent(league)+'/summary?event='+encodeURIComponent(match.id),{cache:'no-store'});
    if(response.ok){data=await response.json();summaryCache.set(key,data);}
   }
  }
 }catch(error){data={};}
 if(!panel.isConnected)return;

 const plays=Array.isArray(data.scoringPlays)?data.scoringPlays:[];
 const goalsHtml=plays.length?'<div class="match-events"><h4>الأهداف المسجلة</h4><ul>'+plays.map(play=>{
  const names=(play.participants||[]).map(p=>p.athlete?.displayName||p.name).filter(Boolean).join('، ');
  return '<li><strong>'+esc(play.clock?.displayValue||'')+'</strong> · '+esc(play.team?.displayName||'')+' — '+esc(names||play.type?.text||'هدف')+'</li>';
 }).join('')+'</ul></div>':'';
 const videoId=youtubeVideoId(match.video_url);
 const videoTitle=esc(match.video_title||'ملخص المباراة');
 const videoSource=esc(match.video_source||'مصدر رسمي');
 const videoHtml=videoId?'<div class="match-video"><h4>ملخص المباراة · '+videoSource+'</h4><p class="match-details-empty">'+videoTitle+'</p><a class="match-video-button" href="'+esc(match.video_url)+'" target="_blank" rel="noopener noreferrer">▶ مشاهدة الملخص أو الأهداف على YouTube</a></div>':'<p class="match-details-empty">لم نعثر حتى الآن على ملخص فيديو موثوق لهذه المباراة من القنوات الرسمية المعتمدة. سيظهر هنا فقط عند العثور على فيديو يطابق الفريقين ويجتاز التحقق من نوعه ومصدره.</p>';
 const score=match.home_score!==null&&match.away_score!==null?esc(match.home_score)+' - '+esc(match.away_score):'';
 panel.innerHTML='<div class="match-details-heading"><strong>'+esc(match.home_team)+' '+score+' '+esc(match.away_team)+'</strong><span>'+esc(match.competition||'')+'</span></div>'+goalsHtml+videoHtml;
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
setInterval(load,60*1000);
})();