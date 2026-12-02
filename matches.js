(() => {
'use strict';
const root = document.getElementById('dailyMatches');
if (!root) return;

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[ch]));
const safeUrl = value => /^https:\/\//i.test(String(value || '')) ? String(value) : '';

function render(data) {
  const matches = [...data.matches].sort((a, b) =>
    String(a.time || '99:99').localeCompare(String(b.time || '99:99'))
  );
  const date = data.date
    ? new Date(data.date + 'T12:00:00').toLocaleDateString('ar-EG', {
        weekday:'long', year:'numeric', month:'long', day:'numeric'
      })
    : 'مواعيد مباريات اليوم';

  let html = '<div class="matches-heading"><div>' +
    '<span class="matches-eyebrow">DAILY FOOTBALL FIXTURES</span>' +
    '<h1>⚽ مباريات اليوم</h1><p>' + esc(date) + ' · ' + matches.length +
    ' مباراة · المواعيد بتوقيت القاهرة</p></div><div class="matches-meta">' +
    '<span>آخر تحديث للجدول: ' +
    esc(data.updated_at ? new Date(data.updated_at).toLocaleString('ar-EG') : 'غير متاح') +
    '</span></div></div>';

  if (!matches.length) {
    html += '<p class="matches-empty">لا توجد مباريات معلنة لهذا اليوم.</p>';
    root.innerHTML = html;
    return;
  }

  const groups = new Map();
  for (const match of matches) {
    const competition = String(match.competition || 'مباريات أخرى').trim();
    if (!groups.has(competition)) groups.set(competition, []);
    groups.get(competition).push(match);
  }

  for (const [competition, fixtures] of groups) {
    html += '<section class="matches-group"><h2 class="matches-competition">' +
      '<span>' + esc(competition) + '</span><small>' + fixtures.length + ' مباراة</small></h2>';
    for (const match of fixtures) {
      const homeLogo = safeUrl(match.home_logo);
      const awayLogo = safeUrl(match.away_logo);
      html += '<article class="match-card">' +
        '<div class="match-team home">' +
        (homeLogo ? '<img src="' + esc(homeLogo) + '" alt="" loading="lazy">' : '') +
        '<span>' + esc(match.home_team) + '</span></div>' +
        '<div class="match-center"><div class="match-time">' +
        esc(match.time || '--:--') + '</div><span class="match-status">موعد المباراة</span></div>' +
        '<div class="match-team away">' +
        (awayLogo ? '<img src="' + esc(awayLogo) + '" alt="" loading="lazy">' : '') +
        '<span>' + esc(match.away_team) + '</span></div>' +
        '<div class="match-extra"><span class="match-channel">📺 القناة الناقلة: ' +
        esc(match.channel || 'لم تُحدد بعد') + '</span></div></article>';
    }
    html += '</section>';
  }
  root.innerHTML = html;
}

async function load() {
  root.innerHTML = '<p class="matches-empty">جارٍ تحميل جدول المباريات...</p>';
  try {
    const response = await fetch('matches-data.json?v=' + encodeURIComponent(Date.now()), {
      cache: 'no-store'
    });
    if (!response.ok) throw new Error('Failed to load schedule');
    const data = await response.json();
    if (!data || !Array.isArray(data.matches)) throw new Error('Invalid schedule format');
    render(data);
  } catch (error) {
    root.innerHTML = '<p class="matches-empty">تعذر تحميل جدول المباريات الآن. حاول فتح الصفحة مرة أخرى لاحقًا.</p>';
  }
}

load();
})();
