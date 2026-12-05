(() => {
'use strict';
const root = document.getElementById('sportsNews');
if (!root) return;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const cairoTime = value => {
  if (!value) return 'موعد غير متاح';
  const date = new Date(value);
  return new Intl.DateTimeFormat('ar-EG', {timeZone:'Africa/Cairo', hour:'numeric', minute:'2-digit', hour12:true}).format(date);
};
const statusText = item => {
  const s = item.status || 'NS';
  if (['NS','TBD'].includes(s)) return 'لم تبدأ';
  if (['FT','AET','PEN'].includes(s)) return 'انتهت';
  if (['1H','2H','HT','ET','P','LIVE','BT'].includes(s)) return item.elapsed ? 'مباشر · ' + item.elapsed + "'" : 'مباشر';
  if (['PST','CANC','ABD','AWD','WO'].includes(s)) return 'مؤجلة / ملغاة';
  return item.status_long || 'قريبًا';
};
const score = item => {
  if (item.home_goals === null || item.home_goals === undefined || item.away_goals === null || item.away_goals === undefined) return '<span class="match-vs">VS</span>';
  return '<strong class="match-score">' + esc(item.home_goals) + ' - ' + esc(item.away_goals) + '</strong>';
};
function render(data) {
  const items = Array.isArray(data.items) ? data.items : [];
  const groups = new Map();
  for (const item of items) {
    const key = item.league || 'مباريات أخرى';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const sections = [...groups.entries()].map(([league, matches]) =>
    '<section class="match-league-group"><h3 class="match-league-title">🏆 ' + esc(league) + (matches[0].country ? ' <small>' + esc(matches[0].country) + '</small>' : '') + '</h3>' +
    matches.map(item => '<article class="match-card">' +
      '<div class="match-time"><strong>' + esc(cairoTime(item.date)) + '</strong><span>' + esc(statusText(item)) + '</span></div>' +
      '<div class="match-team">' + (item.home_logo ? '<img src="' + esc(item.home_logo) + '" alt="" loading="lazy">' : '') + '<strong>' + esc(item.home) + '</strong></div>' +
      '<div class="match-result">' + score(item) + '</div>' +
      '<div class="match-team match-away">' + (item.away_logo ? '<img src="' + esc(item.away_logo) + '" alt="" loading="lazy">' : '') + '<strong>' + esc(item.away) + '</strong></div>' +
      (item.round ? '<div class="match-round">' + esc(item.round) + '</div>' : '') +
    '</article>').join('') + '</section>'
  ).join('');
  const dayLabel = data.date ? new Intl.DateTimeFormat('ar-EG',{dateStyle:'full',timeZone:'Africa/Cairo'}).format(new Date(data.date + 'T12:00:00+02:00')) : '';
  root.innerHTML = '<div class="news-heading"><div><span class="news-eyebrow">TODAY\'S IMPORTANT FOOTBALL MATCHES</span><h2>⚽ مباريات اليوم</h2><p>' + esc(dayLabel) + ' · المواعيد بتوقيت القاهرة</p></div><span class="news-updated">' + (data.updated_label ? 'آخر تحديث: ' + esc(data.updated_label) : '') + '</span></div>' +
    '<div class="matches-summary"><strong>' + items.length + '</strong> مباراة مهمة اليوم</div>' +
    (sections || '<p class="news-empty">لا توجد مباريات من البطولات المختارة اليوم. تابعنا غدًا لمعرفة المواجهات القادمة.</p>') +
    '<p class="sports-news-source">مصدر البيانات: <a href="https://www.api-football.com/" target="_blank" rel="noopener noreferrer">API-Football</a></p>';
}
async function load() {
  try {
    const response = await fetch('matches-today.json?v=' + Date.now(), {cache:'no-store'});
    if (!response.ok) throw new Error('Unavailable');
    render(await response.json());
  } catch (error) {
    if (!root.querySelector('.match-card')) root.innerHTML = '<div class="news-heading"><div><span class="news-eyebrow">TODAY\'S MATCHES</span><h2>⚽ مباريات اليوم</h2></div></div><p class="news-empty">تعذر تحميل جدول المباريات مؤقتًا. حاول مرة أخرى بعد قليل.</p>';
  }
}
load();
setInterval(load, 5 * 60 * 1000);
})();