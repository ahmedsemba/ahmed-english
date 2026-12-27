(() => {
'use strict';
const root = document.getElementById('sportsNews');
if (!root) return;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const teamNames = {
  'Arkadag':'أركاداغ','Al-Jazira':'الجزيرة','Gol Gohar':'جل گهر','Muharraq':'المحرق',
  'Al Riffa':'الرفاع','Al Nasr':'النصر','Al Sha\'ab Hadhramaut':'شعب حضرموت','NEOM':'نيوم',
  'Khalidiya':'الخلدية','Al Kuwait':'الكويت','Al-Nahda':'النهضة','Al Faisaly':'الفيصلي',
  'Al-Rayyan SC':'الريان','Al Taawon':'التعاون','Al Wahda FC':'الوحدة','Nasaf':'ناساف',
  'Al Zawra\'a':'الزوراء','Qatar SC':'قطر','Real Betis':'ريال بيتيس','Como':'كومو',
  'Slovan Bratislava':'سلوفان براتيسلافا','Shakhtar Donetsk':'شاختار دونيتسك',
  'Future FC':'مودرن سبورت','Modern Sport FC':'مودرن سبورت','Olympic El Qanah':'القناة',
  'Zamalek SC':'الزمالك','AL Masry':'المصري','Al Masry':'المصري',
  'Rayo Vallecano':'رايو فاييكانو','Athletic Club':'أتلتيك بلباو',
  'Arsenal':'أرسنال','Real Madrid':'ريال مدريد','Borussia Dortmund':'بوروسيا دورتموند',
  'Inter':'إنتر ميلان','Fenerbahçe':'فنربخشة','Liverpool':'ليفربول','FC Porto':'بورتو',
  'Manchester City':'مانشستر سيتي','Manchester United':'مانشستر يونايتد',
  'Chelsea':'تشيلسي','Barcelona':'برشلونة','Atletico Madrid':'أتلتيكو مدريد',
  'Bayern München':'بايرن ميونخ','Bayern Munich':'بايرن ميونخ','Paris Saint Germain':'باريس سان جيرمان',
  'PSG':'باريس سان جيرمان','Juventus':'يوفنتوس','AC Milan':'ميلان','Napoli':'نابولي',
  'Tottenham':'توتنهام','Newcastle':'نيوكاسل','Aston Villa':'أستون فيلا',
  'Fenerbahce':'فنربخشة','Galatasaray':'غلطة سراي','Besiktas':'بشكتاش',
  'Al Ahly':'الأهلي','Al Ahly SC':'الأهلي','Pyramids FC':'بيراميدز',
  'Ismaily SC':'الإسماعيلي','Ceramica Cleopatra':'سيراميكا كليوباترا',
  'ENPPI':'إنبي','Smouha SC':'سموحة','El Gouna':'الجونة'
};
const leagueNames = {
  'UEFA Champions League':'دوري أبطال أوروبا',
  'UEFA Europa League':'الدوري الأوروبي',
  'UEFA Conference League':'دوري المؤتمر الأوروبي',
  'AFC Champions League Two':'دوري أبطال آسيا 2',
  'AFC Champions League':'دوري أبطال آسيا',
  'AGCFF Gulf Champions League':'دوري أبطال الخليج',
  'Premier League':'الدوري الإنجليزي الممتاز',
  'Egyptian Premier League':'الدوري المصري الممتاز',
  'La Liga':'الدوري الإسباني',
  'Serie A':'الدوري الإيطالي',
  'Bundesliga':'الدوري الألماني',
  'Ligue 1':'الدوري الفرنسي',
  'Super Lig':'الدوري التركي',
  'Turkish Super Lig':'الدوري التركي',
  'FA Cup':'كأس الاتحاد الإنجليزي',
  'EFL Cup':'كأس الرابطة الإنجليزية',
  'Copa del Rey':'كأس ملك إسبانيا',
  'Egypt Cup':'كأس مصر',
  'Africa Cup of Nations':'كأس الأمم الأفريقية',
  'CAF Champions League':'دوري أبطال أفريقيا',
  'CAF Confederation Cup':'كأس الكونفدرالية الأفريقية'
};
const countryNames = {Egypt:'مصر',England:'إنجلترا',Spain:'إسبانيا',Italy:'إيطاليا',France:'فرنسا',Germany:'ألمانيا',Turkey:'تركيا',World:'بطولة دولية'};
const teamName = name => teamNames[name] || name || 'غير محدد';
const leagueName = (name, country) => {
  if (name === 'Premier League') {
    if (country === 'Egypt') return 'الدوري المصري الممتاز';
    if (country === 'England') return 'الدوري الإنجليزي الممتاز';
  }
  return leagueNames[name] || name || 'مباريات أخرى';
};
const cairoTime = value => {
  if (!value) return 'موعد غير متاح';
  const date = new Date(value);
  return new Intl.DateTimeFormat('ar-EG', {timeZone:'Africa/Cairo', hour:'numeric', minute:'2-digit', hour12:true}).format(date);
};
const statusText = item => item.status_long || '';
const score = item => {
  if (item.home_goals === null || item.home_goals === undefined || item.away_goals === null || item.away_goals === undefined) return '<span class="match-vs">VS</span>';
  return '<strong class="match-score">' + esc(item.home_goals) + ' - ' + esc(item.away_goals) + '</strong>';
};
function render(data) {
  const items = Array.isArray(data.items) ? data.items : [];
  const groups = new Map();
  for (const item of items) {
    const key = (item.country || '') + '::' + (item.league || 'مباريات أخرى');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const sections = [...groups.entries()].map(([groupKey, matches]) => {
    const separator = groupKey.indexOf('::');
    const country = separator >= 0 ? groupKey.slice(0, separator) : '';
    const league = separator >= 0 ? groupKey.slice(separator + 2) : groupKey;
    return '<section class="match-league-group"><h3 class="match-league-title">🏆 ' + esc(leagueName(league, country)) + (country ? ' <small>' + esc(countryNames[country] || country) + '</small>' : '') + '</h3>' +
    matches.map(item => '<article class="match-card">' +
      '<div class="match-team match-home">' + (item.home_logo ? '<img src="' + esc(item.home_logo) + '" alt="" loading="lazy">' : '') + '<strong>' + esc(teamName(item.home)) + '</strong></div>' +
      '<div class="match-center"><div class="match-time"><strong>' + esc(cairoTime(item.date)) + '</strong><span>' + esc(statusText(item)) + '</span></div><div class="match-result">' + score(item) + '</div></div>' +
      '<div class="match-team match-away">' + (item.away_logo ? '<img src="' + esc(item.away_logo) + '" alt="" loading="lazy">' : '') + '<strong>' + esc(teamName(item.away)) + '</strong></div>' +
      (item.round ? '<div class="match-round">' + esc(item.round) + '</div>' : '') +
      '<div class="match-broadcaster" style="grid-column:1/-1;text-align:center;font-size:.82rem;margin-top:5px;color:var(--text-secondary,#64748b)">📺 <strong>الناقل:</strong> ' +
      ((Array.isArray(item.broadcasters) && item.broadcasters.length) ? item.broadcasters.map(ch => {
        const name = esc(ch.name || '');
        const url = String(ch.url || '');
        return (url.startsWith('https://') || url.startsWith('http://')) ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + name + '</a>' : name;
      }).join(' / ') : 'غير محدد من المصدر') + '</div>' +
    '</article>').join('') + '</section>';
  }).join('');
  const dayLabel = data.date ? new Intl.DateTimeFormat('ar-EG',{dateStyle:'full',timeZone:'Africa/Cairo'}).format(new Date(data.date + 'T12:00:00+02:00')) : '';
  root.innerHTML = '<div class="news-heading"><div><span class="news-eyebrow">TODAY\'S IMPORTANT FOOTBALL MATCHES</span><h2>⚽ مباريات اليوم</h2><p>' + esc(dayLabel) + ' · المواعيد بتوقيت القاهرة</p></div><span class="news-updated">' + (data.updated_label ? 'آخر تحديث: ' + esc(data.updated_label) : '') + '</span></div>' +
    '<div class="matches-summary"><strong>' + items.length + '</strong> مباراة اليوم</div>' +
    (sections || '<p class="news-empty">لا توجد مباريات من البطولات المختارة اليوم. تابعنا غدًا لمعرفة المواجهات القادمة.</p>') +
    '<p class="sports-news-source">مصدر المباريات: <a href="https://www.filgoal.com/matches" target="_blank" rel="noopener noreferrer">في الجول</a> · مصدر القنوات الناقلة: <a href="https://www.kooora.com/كرة-القدم/مباريات-اليوم" target="_blank" rel="noopener noreferrer">كووورة</a></p>';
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