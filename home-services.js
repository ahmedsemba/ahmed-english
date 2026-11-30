(() => {
  'use strict';

  const modal = document.getElementById('daily-service-modal');
  const title = document.getElementById('dailyServiceTitle');
  const content = document.getElementById('dailyServiceContent');
  const foot = document.getElementById('dailyServiceFoot');
  if (!modal || !title || !content || !foot) return;

  const services = {
    gold: { title: 'أسعار الذهب في مصر' },
    currency: { title: 'أسعار العملات في مصر' },
    prayer: { title: 'مواقيت الصلاة في مصر' },
    traffic: { title: 'حركة المرور' }
  };
  const currencyNames = {
    'us-dollar':'الدولار الأمريكي','euro':'اليورو','british-pound':'الجنيه الإسترليني',
    'saudi-riyal':'الريال السعودي','uae-dirham':'الدرهم الإماراتي','kuwaiti-dinar':'الدينار الكويتي',
    'canadian-dollar':'الدولار الكندي','australian-dollar':'الدولار الأسترالي','qatari-riyal':'الريال القطري',
    'omani-rial':'الريال العماني','bahraini-dinar':'الدينار البحريني','jordanian-dinar':'الدينار الأردني',
    'chinese-yuan':'اليوان الصيني'
  };
  const goldNames = {
    'gold-24k':'ذهب عيار 24','gold-21k':'ذهب عيار 21',
    'gold-18k':'ذهب عيار 18','gold-pound':'الجنيه الذهب'
  };
  const cities = [
    ['Obour','العبور'],['Cairo','القاهرة'],['Giza','الجيزة'],['Alexandria','الإسكندرية'],
    ['Qalyubia','القليوبية'],['Shibin El Kom','المنوفية'],['Tanta','الغربية'],
    ['Damanhur','البحيرة'],['Kafr El Sheikh','كفر الشيخ'],['Mansoura','الدقهلية'],
    ['Damietta','دمياط'],['Port Said','بورسعيد'],['Ismailia','الإسماعيلية'],
    ['Suez','السويس'],['Zagazig','الشرقية'],['Banha','بنها'],
    ['Fayoum','الفيوم'],['Beni Suef','بني سويف'],['Minya','المنيا'],
    ['Assiut','أسيوط'],['Sohag','سوهاج'],['Qena','قنا'],['Luxor','الأقصر'],
    ['Aswan','أسوان'],['Hurghada','البحر الأحمر'],['Marsa Matruh','مطروح'],
    ['El Arish','شمال سيناء'],['Sharm El Sheikh','جنوب سيناء'],['Kharga','الوادي الجديد']
  ];

  let currentService = '';
  let feedMemory = null;
  const prayerMemory = new Map();
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));
  const fmt = value => Number(value).toLocaleString('ar-EG', {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  });
  const formatPrayerTime = value => {
    const match = String(value || '').match(/^(\\d{1,2}):(\\d{2})/);
    if (!match) return String(value || '—');
    const hour = Number(match[1]);
    const minute = match[2];
    const period = hour >= 12 ? 'م' : 'ص';
    const hour12 = hour % 12 || 12;
    return hour12 + ':' + minute + ' ' + period;
  };
  const stamp = value => {
    if (!value) return new Date().toLocaleString('ar-EG');
    return new Date(value).toLocaleString('ar-EG', { dateStyle:'medium', timeStyle:'short' });
  };
  const sourceFooter = (label, time, url) => {
    foot.innerHTML = 'المصدر: <a href="' + url + '" target="_blank" rel="noopener noreferrer">' +
      esc(label) + '</a> · آخر تحديث للبيانات: ' + esc(stamp(time));
  };
  const showError = message => {
    content.innerHTML = '<div class="daily-service-warning">' + esc(message) +
      '<br>تأكد من اتصال الإنترنت ثم اضغط على الخدمة مرة أخرى.</div>';
    foot.textContent = '';
  };

  async function getFeed() {
    if (feedMemory && Date.now() - feedMemory.savedAt < 5 * 60 * 1000) return feedMemory.data;
    const key = 'ahmedEnglishDailyPricesV2';
    try {
      const cached = JSON.parse(localStorage.getItem(key) || 'null');
      if (cached && cached.savedAt && Date.now() - cached.savedAt < 5 * 60 * 1000 && cached.data?.assets) {
        feedMemory = cached;
        return cached.data;
      }
    } catch (_) {}
    const response = await fetch('https://getdaleelak.com/api/v1/feed.json', {
      method:'GET', mode:'cors', cache:'no-store'
    });
    if (!response.ok) throw new Error('تعذر الوصول إلى خدمة الأسعار');
    const data = await response.json();
    if (!Array.isArray(data.assets)) throw new Error('صيغة بيانات الأسعار غير متوقعة');
    feedMemory = { savedAt:Date.now(), data };
    try { localStorage.setItem(key, JSON.stringify(feedMemory)); } catch (_) {}
    return data;
  }

  function renderGold(data) {
    const assets = data.assets.filter(item => item.category === 'metals' && goldNames[item.slug]);
    if (!assets.length) throw new Error('بيانات الذهب غير متاحة حاليًا');
    const order = ['gold-24k','gold-21k','gold-18k','gold-pound'];
    assets.sort((a,b) => order.indexOf(a.slug) - order.indexOf(b.slug));
    content.innerHTML =
      '<div class="daily-service-table-wrap"><table class="daily-service-table"><thead><tr>' +
      '<th>العيار</th><th>سعر البيع</th><th>سعر الشراء</th></tr></thead><tbody>' +
      assets.map(item => {
        const sell = item.directions?.sell?.best?.value;
        const buy = item.directions?.buy?.best?.value;
        return '<tr><td>' + goldNames[item.slug] + '</td><td>' +
          (sell == null ? '—' : fmt(sell) + ' جنيه') + '</td><td>' +
          (buy == null ? '—' : fmt(buy) + ' جنيه') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="daily-service-source">أسعار استرشادية للجرام، ولا تشمل المصنعية أو الدمغة. قد يختلف السعر النهائي من تاجر لآخر.</p>' +
      '<p class="daily-service-source">الأسعار المعروضة من أفضل عروض الجهات التي يرصدها المصدر.</p>';
    const latest = assets.map(x => x.observedAt).filter(Boolean).sort().pop() || data.generatedAt;
    sourceFooter('دليلك – بيانات الذهب', latest, 'https://getdaleelak.com/ar/api');
  }

  function renderCurrencies(data) {
    const assets = data.assets.filter(item => item.category === 'currencies' && currencyNames[item.slug]);
    if (!assets.length) throw new Error('بيانات العملات غير متاحة حاليًا');
    content.innerHTML =
      '<div class="daily-service-table-wrap"><table class="daily-service-table"><thead><tr>' +
      '<th>العملة</th><th>البنك يبيع لك</th><th>البنك يشتري منك</th></tr></thead><tbody>' +
      assets.map(item => {
        const sell = item.directions?.sell?.best;
        const buy = item.directions?.buy?.best;
        return '<tr><td>' + currencyNames[item.slug] + '</td><td>' +
          (sell?.value == null ? '—' : fmt(sell.value)) + '<small>' + esc(sell?.sellerAr || sell?.seller || '') + '</small></td><td>' +
          (buy?.value == null ? '—' : fmt(buy.value)) + '<small>' + esc(buy?.sellerAr || buy?.seller || '') + '</small></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="daily-service-source">جميع الأسعار بالجنيه المصري لكل وحدة من العملة. الأسعار استرشادية وتعكس أفضل عروض الجهات التي يرصدها المصدر، وقد تتغير.</p>';
    const latest = assets.map(x => x.observedAt).filter(Boolean).sort().pop() || data.generatedAt;
    sourceFooter('دليلك – بيانات العملات', latest, 'https://getdaleelak.com/ar/api');
  }

  async function loadPrayer(cityCode, cityLabel) {
    const dateKey = new Date().toLocaleDateString('en-CA');
    const key = cityCode + ':' + dateKey;
    if (prayerMemory.has(key)) return prayerMemory.get(key);
    const url = 'https://api.aladhan.com/v1/timingsByCity?city=' +
      encodeURIComponent(cityCode) + '&country=Egypt&method=5';
    const response = await fetch(url, { method:'GET', mode:'cors', cache:'no-store' });
    if (!response.ok) throw new Error('تعذر تحميل مواقيت الصلاة');
    const result = await response.json();
    if (result.code !== 200 || !result.data?.timings) throw new Error('لم تصل مواقيت الصلاة لهذه المدينة');
    prayerMemory.set(key, result.data);
    return result.data;
  }

  async function renderPrayer(cityCode) {
    const selected = cities.find(city => city[0] === cityCode) || cities[0];
    content.innerHTML = '<p>جارٍ تحميل مواقيت الصلاة لمدينة ' + esc(selected[1]) + '...</p>';
    try {
      const data = await loadPrayer(selected[0], selected[1]);
      const times = [
        ['الفجر',data.timings.Fajr],['الشروق',data.timings.Sunrise],
        ['الظهر',data.timings.Dhuhr],['العصر',data.timings.Asr],
        ['المغرب',data.timings.Maghrib],['العشاء',data.timings.Isha]
      ];
      content.innerHTML =
        '<label for="prayerCitySelect">اختر المدينة أو المحافظة:</label>' +
        '<select class="daily-service-select" id="prayerCitySelect">' +
        cities.map(city => '<option value="' + esc(city[0]) + '"' +
          (city[0] === selected[0] ? ' selected' : '') + '>' + esc(city[1]) + '</option>').join('') +
        '</select><div class="daily-service-grid">' +
        times.map(time => '<div class="daily-service-stat"><strong>' + time[0] +
          '</strong><span>' + esc(formatPrayerTime(time[1])) + '</span></div>').join('') +
        '</div><p class="daily-service-source">التاريخ: ' + esc(data.date?.readable || '') +
        ' · طريقة الحساب: الهيئة المصرية العامة للمساحة.</p>';
      document.getElementById('prayerCitySelect').addEventListener('change', event => {
        renderPrayer(event.target.value);
      });
      sourceFooter('AlAdhan API – طريقة الهيئة المصرية العامة للمساحة',
        data.date?.gregorian?.date ? new Date().toISOString() : null,
        'https://aladhan.com/prayer-times-api');
    } catch (error) {
      showError(error.message || 'تعذر تحميل مواقيت الصلاة الآن');
    }
  }

  function showTraffic() {
    content.innerHTML =
      '<p>خريطة متابعة حركة المرور حول مدينة العبور. قد تختلف تغطية بيانات الزحام حسب المنطقة.</p>' +
      '<iframe class="daily-service-map" title="خريطة حركة المرور حول العبور" loading="lazy" ' +
      'referrerpolicy="no-referrer-when-downgrade" ' +
      'src="https://www.google.com/maps?output=embed&layer=traffic&q=traffic%20near%20Obour%20City%20Egypt"></iframe>';
    foot.textContent = 'الخريطة معروضة داخل المنصة.';
  }

  async function loadService(service) {
    try {
      if (service === 'traffic') return showTraffic();
      if (service === 'prayer') return renderPrayer('Obour');
      content.innerHTML = '<p>جارٍ تحميل أحدث البيانات...</p>';
      const data = await getFeed();
      if (service === 'gold') renderGold(data);
      if (service === 'currency') renderCurrencies(data);
    } catch (error) {
      showError(error.message || 'تعذر تحميل البيانات الآن');
    }
  }

  function openModal(service) {
    if (!services[service]) return;
    currentService = service;
    title.textContent = services[service].title;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    content.innerHTML = '<p>جارٍ تحميل البيانات...</p>';
    foot.textContent = '';
    loadService(service);
  }
  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', event => {
    const tile = event.target.closest('[data-service]');
    if (tile) {
      event.preventDefault();
      openModal(tile.dataset.service);
      return;
    }
    if (event.target.closest('[data-service-close]')) closeModal();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });
})();
