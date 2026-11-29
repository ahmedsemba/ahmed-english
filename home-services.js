(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const fmt = value => Number(value).toLocaleString('ar-EG',{maximumFractionDigits:2});
  const dateTime = () => new Date().toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});
  const priceFeed = 'https://getdaleelak.com/api/v1/feed.json';
  const prayerUrl = () => {
    const d = new Date();
    const date = [String(d.getDate()).padStart(2,'0'),String(d.getMonth()+1).padStart(2,'0'),d.getFullYear()].join('-');
    return 'https://api.aladhan.com/v1/timings/'+date+'?latitude=30.0444&longitude=31.2357&method=5';
  };
  function findAsset(assets, patterns) {
    return assets.find(a => patterns.some(p => p.test(String(a.slug||'')+' '+String(a.id||''))));
  }
  function rate(asset) {
    const value = asset?.directions?.sell?.best?.value ?? asset?.benchmark?.sell ?? asset?.global?.value;
    return Number.isFinite(Number(value)) ? Number(value) : null;
  }
  async function loadPrices() {
    try {
      const response = await fetch(priceFeed,{cache:'no-store'});
      if(!response.ok) throw new Error('prices');
      const data = await response.json();
      const assets = Array.isArray(data.assets) ? data.assets : [];
      const gold21 = findAsset(assets,[/gold-21k/i,/gold.*21k/i,/21k.*gold/i]);
      const gold24 = findAsset(assets,[/gold-24k/i,/gold.*24k/i,/24k.*gold/i]);
      const gold18 = findAsset(assets,[/gold-18k/i,/gold.*18k/i,/18k.*gold/i]);
      const g21=rate(gold21),g24=rate(gold24),g18=rate(gold18);
      $('gold21').textContent='عيار 21: '+(g21===null?'غير متاح':fmt(g21)+' جنيه/جرام');
      $('goldOther').textContent='عيار 24: '+(g24===null?'--':fmt(g24))+' | عيار 18: '+(g18===null?'--':fmt(g18));
      $('goldUpdated').textContent='آخر بيانات المصدر: '+(gold21?.observedAt?new Date(gold21.observedAt).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'}):'وقت التحديث غير متاح');
      const codes=[
        {label:'الدولار الأمريكي',patterns:[/us-dollar/i,/USD-EGP/i]},
        {label:'اليورو',patterns:[/euro/i,/EUR-EGP/i]},
        {label:'الريال السعودي',patterns:[/saudi-riyal/i,/SAR-EGP/i]},
        {label:'الدرهم الإماراتي',patterns:[/uae-dirham/i,/AED-EGP/i]}
      ];
      $('currencyRates').innerHTML=codes.map(item=>{
        const a=findAsset(assets,item.patterns),v=rate(a);
        return item.label+': '+(v===null?'غير متاح':fmt(v)+' جنيه');
      }).join('<br>');
      $('currencyUpdated').textContent='حسب آخر تحديث متاح من مصادر الأسعار';
      $('servicesUpdated').textContent='آخر مراجعة: '+dateTime();
    } catch(error) {
      $('goldUpdated').textContent='تعذر تحميل أسعار الذهب مؤقتًا';
      $('currencyUpdated').textContent='تعذر تحميل أسعار العملات مؤقتًا';
    }
  }
  async function loadPrayerTimes() {
    try {
      const response=await fetch(prayerUrl(),{cache:'no-store'});
      if(!response.ok) throw new Error('prayer');
      const data=await response.json();
      const t=data?.data?.timings;
      if(!t) throw new Error('prayer data');
      const clean=time=>String(time||'--').split(' ')[0];
      $('prayerTimes').innerHTML='الفجر: '+clean(t.Fajr)+' | الظهر: '+clean(t.Dhuhr)+'<br>العصر: '+clean(t.Asr)+' | المغرب: '+clean(t.Maghrib)+'<br>العشاء: '+clean(t.Isha);
      $('prayerUpdated').textContent='مواقيت اليوم – الهيئة المصرية العامة للمساحة';
    } catch(error) {
      $('prayerUpdated').textContent='تعذر تحميل المواقيت مؤقتًا';
    }
  }
  function refreshAll(){loadPrices();loadPrayerTimes();}
  refreshAll();
  // تحديث الأسعار والمواقيت كل ساعة عند بقاء الصفحة مفتوحة.
  setInterval(refreshAll,60*60*1000);
  // عند العودة للصفحة بعد فتحها في الخلفية، اطلب أحدث البيانات.
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAll();});
})();