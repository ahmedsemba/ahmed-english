(() => {
  'use strict';
  const modal = document.getElementById('daily-service-modal');
  const title = document.getElementById('dailyServiceTitle');
  const content = document.getElementById('dailyServiceContent');
  const foot = document.getElementById('dailyServiceFoot');
  if (!modal || !content) return;

  const sources = {
    gold: { title: 'أسعار الذهب في مصر', url: 'https://golden-circle.net/ar/prices', label: 'Golden Circle' },
    currency: { title: 'أسعار العملات', url: 'https://www.cbe.org.eg/ar/economic-research/statistics/exchange-rates', label: 'البنك المركزي المصري' },
    prayer: { title: 'مواقيت الصلاة في مصر', url: 'https://www.esa.gov.eg/praytimes.aspx', label: 'الهيئة المصرية العامة للمساحة' },
    traffic: { title: 'حركة المرور', label: 'خرائط Google' }
  };
  let activeService = '';
  let prayerHtml = '';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const number = value => Number(String(value).replace(/,/g,''));
  const timeNow = () => new Date().toLocaleString('ar-EG', { dateStyle:'medium', timeStyle:'short' });
  const proxy = async source => {
    const response = await fetch('./api/source-proxy?source=' + encodeURIComponent(source), { cache:'no-store' });
    if (!response.ok) throw new Error('تعذر الاتصال بالمصدر');
    return response.text();
  };
  function openModal(service) {
    const info = sources[service];
    if (!info) return;
    activeService = service;
    title.textContent = info.title;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    content.innerHTML = '<p>جارٍ تحميل أحدث البيانات من المصدر...</p>';
    foot.textContent = '';
    loadService(service);
  }
  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
  }
  async function loadService(service) {
    try {
      if (service === 'traffic') return showTraffic();
      const html = await proxy(service);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      if (service === 'gold') renderGold(doc);
      if (service === 'currency') renderCurrency(doc);
      if (service === 'prayer') { prayerHtml = html; renderPrayer(doc, 'العبور'); }
    } catch (error) {
      content.innerHTML = '<div class="daily-service-warning">تعذر تحميل البيانات الآن. تأكد من فتح النسخة المنشورة على Cloudflare Pages، ثم حاول مرة أخرى بعد قليل.</div>';
      foot.textContent = 'لم يتم عرض بيانات قديمة حتى لا تظهر أسعار أو مواعيد غير دقيقة.';
    }
  }
  function sourceFooter(source, updated) {
    const info = sources[source];
    foot.innerHTML = 'المصدر: <a href="' + info.url + '" target="_blank" rel="noopener noreferrer">' + esc(info.label) + '</a> · آخر تحقق: ' + esc(updated || timeNow());
  }
  function getPageText(doc) { return (doc.body?.innerText || doc.body?.textContent || '').replace(/\u00a0/g,' '); }
  function renderGold(doc) {
    const text = getPageText(doc);
    const findGrade = grade => {
      const index = text.indexOf('جرام عيار ' + grade);
      if (index < 0) return null;
      const chunk = text.slice(index, index + 500);
      const values = (chunk.match(/[0-9][0-9,]*(?:\.[0-9]+)?/g) || []).map(number).filter(n => Number.isFinite(n) && n >= 100);
      return values.length >= 2 ? { buy:values[0], sell:values[1] } : null;
    };
    const grades = [24,21,18,14].map(g => ({grade:g,values:findGrade(g)}));
    if (!grades.some(x => x.values)) throw new Error('لم يتم التعرف على جدول الذهب');
    const fmt = n => n.toLocaleString('ar-EG',{minimumFractionDigits:2,maximumFractionDigits:2});
    content.innerHTML = '<div class="daily-service-grid">' + grades.map(x => '<div class="daily-service-stat"><strong>جرام عيار ' + x.grade + '</strong><span>' + (x.values ? fmt(x.values.buy) + ' جنيه' : 'غير متاح') + '</span><small>شراء</small><span>' + (x.values ? fmt(x.values.sell) + ' جنيه' : '—') + '</span><small>بيع</small></div>').join('') + '</div><p class="daily-service-source">الأسعار للجرام الخام ولا تشمل المصنعية أو الدمغة.</p>';
    const stamp = text.match(/آخر تحديث[:：\s]*([^\n]+)/);
    sourceFooter('gold', stamp?.[1]?.trim() || timeNow());
  }
  function renderCurrency(doc) {
    const rows = [...doc.querySelectorAll('#generic-table table tbody tr')].map(row => [...row.querySelectorAll('td')].map(cell => cell.innerText.trim()).filter((v,i) => i===0 || v !== ''));
    const usable = rows.filter(row => row.length >= 5 && row.slice(1,5).some(v => /[0-9]/.test(v)));
    if (!usable.length) throw new Error('تعذر قراءة جدول بنك مصر');
    const wanted = ['دولار أمريكي','يورو','جنيه إسترليني','درهم الإمارات العربية','دينار كويتي','ريال سعودي','فرنك سويسري','اليوان الصيني','دينار أردني','ريال عماني','ريال قطري','دولار كندي','دولار استرالي','دينار بحريني','ين ياباني'];
    const selected = usable.filter(row => wanted.some(name => row[0].replace(/\\s/g,'').includes(name.replace(/\\s/g,''))));
    const shown = selected.length ? selected : usable;
    content.innerHTML = '<div style="overflow-x:auto"><table class="daily-service-table"><thead><tr><th>العملة</th><th>شراء نقدي</th><th>بيع نقدي</th><th>شراء تحويل</th><th>بيع تحويل</th></tr></thead><tbody>' + shown.map(row => '<tr>' + [row[0],...row.slice(1,5)].map(cell => '<td>' + esc(cell || '—') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div><p class="daily-service-source">الأسعار بالجنيه المصري. أسعار التحويل قد تختلف عن أسعار البنكنوت.</p>';
    const stamp = getPageText(doc).match(/\\d{2}-\\d{2}-\\d{4}\\s+\\d{2}:\\d{2}:\\d{2}/);
    sourceFooter('currency', stamp?.[0] || timeNow());
  }
  function renderPrayer(doc, selectedCity) {
    const select = [...doc.querySelectorAll('select')].find(el => [...el.options].some(o => /القاهرة|العبور/.test(o.textContent)));
    const options = select ? [...select.options].filter(o => o.value && o.textContent.trim()).map(o => ({value:o.value,label:o.textContent.trim()})) : [];
    const rows = [...doc.querySelectorAll('table tr')].map(row => [...row.querySelectorAll('th,td')].map(cell => cell.textContent.trim()).filter(Boolean)).filter(cells => cells.length >= 8);
    const row = rows.find(cells => cells[0].replace(/\s/g,'').includes(selectedCity.replace(/\s/g,'')));
    const choices = options.length ? options : [...new Set(rows.map(r => r[0]))].map(city => ({value:city,label:city}));
    const safeOptions = choices.map(o => '<option value="' + esc(o.label) + '"' + (o.label === selectedCity ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('');
    let table = '<div class="daily-service-warning">لم أجد مواقيت هذه المدينة في جدول الهيئة لهذا اليوم. جرّب مدينة أخرى من القائمة.</div>';
    if (row) {
      const labels = ['الفجر','الشروق','الظهر','العصر','المغرب','العشاء'];
      const times = row.slice(3,9);
      table = '<div class="daily-service-grid">' + labels.map((label,i) => '<div class="daily-service-stat"><strong>' + label + '</strong><span>' + esc(times[i] || '—') + '</span></div>').join('') + '</div>';
    }
    content.innerHTML = '<label for="prayerCitySelect">اختر المدينة أو المحافظة:</label><select class="daily-service-select" id="prayerCitySelect">' + safeOptions + '</select>' + table;
    document.getElementById('prayerCitySelect').addEventListener('change', event => {
      const city = event.target.value;
      const current = new DOMParser().parseFromString(prayerHtml,'text/html');
      renderPrayer(current, city);
    });
    sourceFooter('prayer', timeNow() + ' · المواقيت حسب جدول الهيئة المنشور');
  }
  function showTraffic() {
    content.innerHTML = '<p>خريطة متابعة حركة المرور حول مدينة العبور. قد تختلف تغطية بيانات الزحام حسب المنطقة وتوفرها لدى خرائط Google.</p><iframe class="daily-service-map" title="خريطة حركة المرور حول العبور" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?output=embed&layer=traffic&q=traffic%20near%20Obour%20City%20Egypt"></iframe>';
    foot.innerHTML = 'المصدر: <a href="https://www.google.com/maps/search/traffic+near+Obour+City+Egypt" target="_blank" rel="noopener noreferrer">Google Maps</a>';
  }
  document.addEventListener('click', event => {
    const tile = event.target.closest('[data-service]');
    if (tile) { event.preventDefault(); openModal(tile.dataset.service); return; }
    if (event.target.closest('[data-service-close]')) closeModal();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });
  window.addEventListener('hashchange', () => { if (modal.classList.contains('is-open')) closeModal(); });
})();
