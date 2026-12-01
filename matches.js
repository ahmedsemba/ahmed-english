(() => {
'use strict';
const root=document.getElementById('dailyMatches');
if(!root)return;
const state={items:[],filter:'all',updatedAt:'',date:'',loading:false,loadMessage:''};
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
 let html='<div class="matches-heading"><div><span class="matches-eyebrow">FOOTBALL MATCH CENTER</span><h1>⚽ مباريات اليوم</h1><p>'+esc(dateLabel)+' · '+state.items.length+' مباراة · المواعيد بتوقيت القاهرة</p></div><div class="matches-meta"><span>آخر تحديث: '+esc(state.updatedAt?new Date(state.updatedAt).toLocaleString('ar-EG'):'لم يتم التحديث بعد')+'</span><button type="button" class="matches-refresh" id="matchesRefresh" '+(state.loading?'disabled':'')+'>'+(state.loading?'جارٍ التحديث...':'↻ تحديث')+'</button></div></div>';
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
   const statusText=displayedStatus(m)+(isLive(m)&&m.minute?' · '+m.minute+'′':'');
   const rawChannel=String(m.channel||'').trim();
   const channel=rawChannel||'لم تُحدد بعد';
   html+='<article class="match-card"><div class="match-team home">'+(homeLogo?'<img src="'+esc(homeLogo)+'" alt="" loading="lazy">':'')+'<span>'+esc(m.home_team)+'</span></div><div class="match-center">'+center+'<span class="match-status '+statusClass+'">'+esc(statusText)+'</span></div><div class="match-team away">'+(awayLogo?'<img src="'+esc(awayLogo)+'" alt="" loading="lazy">':'')+'<span>'+esc(m.away_team)+'</span></div><div class="match-extra"><span class="match-channel">📺 القناة الناقلة: '+esc(channel)+'</span></div></article>';
  }
  html+='</section>';
 }
 root.innerHTML=html;bind();
}
function bind(){
 root.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{state.filter=btn.dataset.filter;render();}));
 const refresh=root.querySelector('#matchesRefresh');if(refresh)refresh.addEventListener('click',requestRefresh);
}
const MATCH_REFRESH_WORKER_URL='https://YOUR-WORKER-NAME.YOUR-ACCOUNT.workers.dev';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function fetchLatestData(){
 const response=await fetch('matches-data.json?refresh='+Date.now(),{cache:'no-store'});
 if(!response.ok)throw new Error('تعذر تحميل البيانات المنشورة');
 const data=await response.json();
 if(!data||!Array.isArray(data.matches)||!data.updated_at)throw new Error('صيغة بيانات المباريات غير صحيحة');
 return data;
}
async function requestRefresh(){
 if(state.loading)return;
 if(MATCH_REFRESH_WORKER_URL.includes('YOUR-WORKER-NAME')){
  state.loadMessage='زر التحديث جاهز، ويتبقى نشر خدمة Cloudflare ووضع رابطها هنا.';
  render();
  return;
 }
 const previousTimestamp=Date.parse(state.updatedAt||'')||0;
 state.loading=true;
 state.loadMessage='جارٍ إرسال طلب تحديث حقيقي إلى Winwin...';
 render();
 try{
  const response=await fetch(MATCH_REFRESH_WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  let result={};
  try{result=await response.json();}catch(_){}
  if(!response.ok||!result.ok)throw new Error(result.error||'تعذر بدء التحديث من GitHub');
  state.loadMessage='تم إرسال طلب التحديث. ننتظر جلب النتائج ونشرها...';
  render();
  const deadline=Date.now()+90000;
  while(Date.now()<deadline){
   await wait(4000);
   const data=await fetchLatestData();
   const timestamp=Date.parse(data.updated_at)||0;
   if(timestamp>previousTimestamp){
    state.items=data.matches;
    state.updatedAt=data.updated_at;
    state.date=data.date||'';
    state.loadMessage='تم تحديث النتائج بنجاح من Winwin.';
    render();
    return;
   }
  }
  state.loadMessage='تم إرسال طلب التحديث، لكن لم تصل النسخة الجديدة خلال 90 ثانية. انتظر قليلًا ثم اضغط تحديث مرة أخرى.';
 }catch(error){
  state.loadMessage='لم يكتمل التحديث: '+(error.message||'حدث خطأ غير معروف');
 }finally{
  state.loading=false;
  render();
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