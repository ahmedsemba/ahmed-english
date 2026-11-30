(() => {
'use strict';
const root=document.getElementById('dailyMatches');
if(!root)return;
const state={items:[],filter:'all',updatedAt:'',date:'',loading:false,loadMessage:''};
// Set this to the workers.dev URL after deploying cloudflare/matches-refresh-worker.js.
const MATCH_REFRESH_WORKER_URL='PASTE_WORKER_URL_HERE';
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const safeUrl=value=>/^https:\/\//i.test(String(value||''))?String(value):'';
const isLive=m=>/مباشر|جارية|الشوط|استراحة/.test(m.status||'');
const isFinished=m=>/انتهت|نهاية|مكتملة/.test(m.status||'');
function cairoOffset(date){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',timeZoneName:'longOffset'}).formatToParts(new Date(date+'T12:00:00Z'));
 return (parts.find(p=>p.type==='timeZoneName')?.value||'GMT+02:00').replace('GMT','');
}
function kickoffDate(m){
 if(!state.date||!/\d{1,2}:\d{2}/.test(m.time||''))return null;
 const value=new Date(state.date+'T'+m.time+':00'+cairoOffset(state.date));
 return Number.isNaN(value.getTime())?null:value;
}
function displayedStatus(m){
 const status=String(m.status||'لم تبدأ');
 if(/لم تبدأ|لم تبدا/.test(status)){
  const kickoff=kickoffDate(m);
  if(kickoff&&Date.now()>kickoff.getTime()+15*60*1000)return 'الحالة غير محدثة';
 }
 return status;
}
function filtered(){
 return state.items.filter(m=>state.filter==='all'||(state.filter==='live'&&isLive(m))||(state.filter==='finished'&&isFinished(m))||(state.filter==='upcoming'&&!isLive(m)&&!isFinished(m)));
}
function render(){
 const items=filtered();
 const counts={all:state.items.length,live:state.items.filter(isLive).length,finished:state.items.filter(isFinished).length,upcoming:state.items.filter(m=>!isLive(m)&&!isFinished(m)).length};
 const dateLabel=state.date?new Date(state.date+'T12:00:00').toLocaleDateString('ar-EG',{weekday:'long',year:'numeric',month:'long',day:'numeric'}):'مباريات اليوم';
 let html='<div class="matches-heading"><div><span class="matches-eyebrow">FOOTBALL MATCH CENTER</span><h1>⚽ مباريات اليوم</h1><p>'+esc(dateLabel)+' · '+state.items.length+' مباراة · المواعيد بتوقيت القاهرة</p></div><div class="matches-meta"><span>آخر تحديث: '+esc(state.updatedAt?new Date(state.updatedAt).toLocaleString('ar-EG'):'لم يتم التحديث بعد')+'</span><button type="button" class="matches-refresh" id="matchesRefresh">↻ تحديث</button></div></div>';
 if(state.loadMessage)html+='<p class="matches-empty" role="status">'+esc(state.loadMessage)+'</p>';
 const filters=[['all','كل المباريات'],['live','مباشر الآن'],['upcoming','لم تبدأ'],['finished','انتهت']];
 html+='<div class="matches-filters" role="group" aria-label="تصفية المباريات">'+filters.map(([key,label])=>'<button type="button" class="matches-filter '+(state.filter===key?'active':'')+'" data-filter="'+key+'">'+label+' ('+counts[key]+')</button>').join('')+'</div>';
 if(!items.length){html+='<p class="matches-empty">'+(state.items.length?'لا توجد مباريات في هذا التصنيف.':'لا توجد مباريات معلنة في هذا التاريخ حتى الآن.')+'</p>';root.innerHTML=html;bind();return;}
 const sorted=[...items].sort((a,b)=>{
  const ta=kickoffDate(a)?.getTime()??Number.POSITIVE_INFINITY;
  const tb=kickoffDate(b)?.getTime()??Number.POSITIVE_INFINITY;
  return ta-tb;
 });
 const groups=new Map();
 for(const match of sorted){
  const name=String(match.competition||'مباريات أخرى').trim()||'مباريات أخرى';
  if(!groups.has(name))groups.set(name,[]);
  groups.get(name).push(match);
 }
 for(const [competition,matches] of groups){
  html+='<section class="matches-group"><h2 class="matches-competition"><span>'+esc(competition)+'</span><small>'+matches.length+' مباراة</small></h2>';
  for(const m of matches){
   const homeLogo=safeUrl(m.home_logo),awayLogo=safeUrl(m.away_logo);
   const hasScore=(isLive(m)||isFinished(m))&&m.home_score!==null&&m.away_score!==null&&m.home_score!==''&&m.away_score!=='';
   const center=hasScore?'<div class="match-score">'+esc(m.home_score)+' - '+esc(m.away_score)+'</div>'+(m.score_detail?'<small class="match-score-detail">'+esc(m.score_detail)+'</small>':''):(isLive(m)||isFinished(m)?'<div class="match-time">النتيجة قيد التحديث</div>':'<div class="match-time">'+esc(m.time||'--:--')+'</div>');
   const statusClass=isLive(m)?'live':isFinished(m)?'finished':'';
   const rawChannel=String(m.channel||'').trim();
   const channel=m.channel_source==='YallaKora'&&rawChannel?rawChannel:'لم تُحدد بعد';
   html+='<article class="match-card"><div class="match-team home">'+(homeLogo?'<img src="'+esc(homeLogo)+'" alt="" loading="lazy">':'')+'<span>'+esc(m.home_team)+'</span></div><div class="match-center">'+center+'<span class="match-status '+statusClass+'">'+esc(displayedStatus(m))+'</span></div><div class="match-team away">'+(awayLogo?'<img src="'+esc(awayLogo)+'" alt="" loading="lazy">':'')+'<span>'+esc(m.away_team)+'</span></div><div class="match-extra"><span class="match-channel">📺 القناة الناقلة: '+esc(channel)+'</span></div></article>';
  }
  html+='</section>';
 }
 root.innerHTML=html;bind();
}
function bind(){
 root.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{state.filter=btn.dataset.filter;render();}));
 const refresh=root.querySelector('#matchesRefresh');if(refresh)refresh.addEventListener('click',requestRefresh);
}
async function requestRefresh(){
 if(state.loading)return;
 if(!MATCH_REFRESH_WORKER_URL||MATCH_REFRESH_WORKER_URL==='PASTE_WORKER_URL_HERE'){
  state.loadMessage='زر التحديث المباشر لم يُربط بعد. يلزم نشر Cloudflare Worker ووضع رابطه هنا.';
  render();return;
 }
 state.loading=true;
 const previousUpdatedAt=state.updatedAt;
 const button=root.querySelector('#matchesRefresh');
 if(button){button.disabled=true;button.textContent='جارٍ طلب التحديث...';}
 try{
  const trigger=await fetch(MATCH_REFRESH_WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'}});
  let result={};
  try{result=await trigger.json();}catch(_){}
  if(!trigger.ok||!result.ok)throw new Error(result.error||'تعذر إرسال طلب التحديث');
  state.loadMessage='تم إرسال طلب التحديث للمصدر. ننتظر نشر النتائج الجديدة...';
  render();
  for(let attempt=0;attempt<23;attempt++){
   await new Promise(resolve=>setTimeout(resolve,4000));
   const response=await fetch('matches-data.json?refresh='+Date.now(),{cache:'no-store'});
   if(!response.ok)continue;
   const data=await response.json();
   if(!data||!Array.isArray(data.matches))continue;
   const changed=!!data.updated_at&&data.updated_at!==previousUpdatedAt;
   if(changed){
    state.items=data.matches;state.updatedAt=data.updated_at;state.date=data.date||'';
    state.loadMessage='تم تحديث بيانات المباريات بنجاح.';
    render();return;
   }
  }
  state.loadMessage='طلب التحديث ما زال قيد التنفيذ أو لم تُنشر بيانات جديدة خلال 90 ثانية. المعروض حاليًا هو آخر ملف منشور.';
  render();
 }catch(error){
  state.loadMessage='لم يكتمل التحديث: '+(error.message||'حدث خطأ غير معروف')+'. نحتفظ بالبيانات السابقة.';
  render();
 }finally{
  state.loading=false;
  const button=root.querySelector('#matchesRefresh');
  if(button){button.disabled=false;button.textContent='↻ تحديث';}
 }
}
async function load(){
 if(state.loading)return;
 state.loading=true;
 const currentButton=root.querySelector('#matchesRefresh');
 if(currentButton){currentButton.disabled=true;currentButton.textContent='جارٍ التحديث...';}
 try{
  // Read the newest published full match list, bypassing browser and CDN caches.
  const response=await fetch('matches-data.json?refresh='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('تعذر تحميل البيانات');
  const data=await response.json();
  if(!data||!Array.isArray(data.matches))throw new Error('صيغة بيانات المباريات غير صحيحة');
  state.items=data.matches;
  state.updatedAt=data.updated_at||'';
  state.date=data.date||'';
  state.loadMessage='';
  render();
 }catch(error){
  state.loadMessage='تعذر جلب أحدث ملف للمباريات الآن. نحتفظ بالبيانات السابقة ونحاول مجددًا تلقائيًا.';
  if(state.items.length)render();
  else root.innerHTML='<p class="matches-empty">'+esc(state.loadMessage)+'</p>';
 }finally{
  state.loading=false;
  const button=root.querySelector('#matchesRefresh');
  if(button){button.disabled=false;button.textContent='↻ تحديث';}
 }
}
load();
// The source workflow updates every five minutes; reload its complete published file on the same cadence.
setInterval(load,5*60*1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
})();