(() => {
  'use strict';
  const status = document.getElementById('nearbyStatus');
  const results = document.getElementById('nearbyResults');
  const button = document.getElementById('locateBtn');
  let map = null;
  let markers = [];
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const distanceKm = (aLat,aLon,bLat,bLon) => {
    const rad = n => n * Math.PI / 180;
    const dLat = rad(bLat-aLat), dLon = rad(bLon-aLon);
    const a = Math.sin(dLat/2)**2 + Math.cos(rad(aLat))*Math.cos(rad(bLat))*Math.sin(dLon/2)**2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
  };
  function setStatus(message){ status.textContent = message; }
  function tryShowMap(lat,lon,places){
    if (!window.L) return;
    try {
      if (!map) {
        map = L.map('nearbyMap').setView([lat,lon],14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
      } else { map.setView([lat,lon],14); }
      markers.forEach(marker => map.removeLayer(marker)); markers = [];
      markers.push(L.marker([lat,lon]).addTo(map).bindPopup('موقعك الحالي'));
      places.forEach(place => {
        const marker = L.marker([place.lat,place.lon]).addTo(map).bindPopup('<strong>'+escapeHtml(place.name)+'</strong><br>'+escapeHtml(place.type));
        markers.push(marker);
      });
      if (places.length) {
        const group = L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.15), {maxZoom:15});
      }
      setTimeout(()=>map.invalidateSize(),150);
    } catch (error) {
      console.warn('Map could not be displayed:', error);
    }
  }
  function labelFor(tags){
    const value = tags.healthcare || tags.amenity || '';
    if (value === 'hospital' || tags.amenity === 'hospital' || tags.building === 'hospital') return 'مستشفى';
    if (value === 'clinic' || value === 'health_post' || value === 'health_centre') return 'عيادة';
    if (value === 'doctors' || value === 'doctor' || tags.amenity === 'doctors') return 'مركز أطباء';
    if (value === 'dentist' || tags.amenity === 'dentist') return 'عيادة أسنان';
    if (value === 'pharmacy' || tags.amenity === 'pharmacy') return 'صيدلية';
    if (value === 'laboratory') return 'معمل تحاليل';
    return 'منشأة صحية';
  }
  async function fetchPlaces(lat,lon){
    const around = '(around:10000,'+lat+','+lon+')';
    const query = '[out:json][timeout:35];('+
      'nwr["amenity"~"hospital|clinic|doctors|dentist|health_post|pharmacy"]'+around+';'+
      'nwr["healthcare"~"hospital|clinic|doctor|dentist|centre|health_centre|urgent_care|rehabilitation|dialysis|laboratory"]'+around+';'+
      'nwr["building"="hospital"]'+around+';'+
      ');out center tags;';
    const endpoints = [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
      'https://overpass.private.coffee/api/interpreter'
    ];
    let lastError;
    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:'data='+encodeURIComponent(query)});
        if (!response.ok) throw new Error('HTTP '+response.status);
        const data = await response.json();
        const seen = new Set();
        return (data.elements || []).map(item => {
          const pLat = item.lat ?? item.center?.lat, pLon = item.lon ?? item.center?.lon;
          if (typeof pLat !== 'number' || typeof pLon !== 'number') return null;
          const tags = item.tags || {};
          const type = labelFor(tags);
          const name = tags['name:ar'] || tags.name || tags.operator || type;
          const key = String(name).trim().toLowerCase()+'|'+pLat.toFixed(4)+'|'+pLon.toFixed(4);
          if (seen.has(key)) return null;
          seen.add(key);
          const priority = type === 'مستشفى' ? 0 : (type === 'عيادة' ? 1 : (type === 'مركز أطباء' ? 2 : 3));
          return {lat:pLat,lon:pLon,tags,name,type,priority,distance:distanceKm(lat,lon,pLat,pLon)};
        }).filter(Boolean).sort((a,b)=>a.priority-b.priority || a.distance-b.distance).slice(0,100);
      } catch (error) { lastError = error; }
    }
    throw lastError || new Error('تعذر الاتصال بخدمة البحث.');
  }
  function renderPlaces(places,lat,lon){
    if (!places.length) {
      const nearbySearch = 'https://www.google.com/maps/search/hospitals+and+clinics/@'+lat+','+lon+',14z';
      results.innerHTML = '<div class="nearby-empty">لم نعثر على منشآت صحية مسجلة في نطاق 10 كم. قد تكون بيانات المنطقة غير مكتملة.<br><a href="'+nearbySearch+'" target="_blank" rel="noopener noreferrer">بحث عن مستشفيات وعيادات قريبة على خرائط Google</a></div>';
      setStatus('لم تظهر نتائج مسجلة بالقرب منك. يمكنك تجربة البحث العام على خرائط Google.');
      return;
    }
    const groups = ['مستشفى','عيادة','مركز أطباء','عيادة أسنان','معمل تحاليل','صيدلية','منشأة صحية'];
    const cards = place => {
      const address = [place.tags['addr:street'],place.tags['addr:suburb'],place.tags['addr:city']].filter(Boolean).join('، ');
      const directions = 'https://www.google.com/maps/dir/?api=1&destination='+place.lat+','+place.lon;
      const phone = place.tags['contact:phone'] || place.tags.phone || '';
      const website = place.tags['contact:website'] || place.tags.website || '';
      const hours = place.tags.opening_hours || '';
      return '<article class="nearby-place"><h3>'+escapeHtml(place.name)+'</h3><p>'+escapeHtml(place.type)+(address?' · '+escapeHtml(address):'')+'</p><span class="nearby-distance">على بُعد '+place.distance.toFixed(1)+' كم تقريبًا</span>'+
        (phone?'<p>هاتف: '+escapeHtml(phone)+'</p>':'')+
        (hours?'<p>مواعيد العمل المسجلة: '+escapeHtml(hours)+'</p>':'')+
        (website?'<p><a href="'+escapeHtml(website)+'" target="_blank" rel="noopener noreferrer">الموقع الإلكتروني</a></p>':'')+
        '<br><a href="'+directions+'" target="_blank" rel="noopener noreferrer">الاتجاهات إلى هذا المكان ←</a></article>';
    };
    results.innerHTML = groups.map(group => {
      const items = places.filter(place=>place.type===group);
      return items.length ? '<h3 style="font-size:14px;margin:12px 2px 6px">'+escapeHtml(group)+' ('+items.length+')</h3>'+items.map(cards).join('') : '';
    }).join('');
    setStatus('تم العثور على '+places.length+' منشأة صحية مسجلة ضمن نطاق 10 كم. المستشفيات تظهر أولًا، ثم باقي الأماكن، مع ترتيب كل مجموعة حسب الأقرب.');
  }
  async function searchNearby(lat,lon){
    setStatus('تم تحديد موقعك. جارٍ البحث عن العيادات والمستشفيات القريبة...');
    try {
      const places = await fetchPlaces(lat,lon);
      renderPlaces(places,lat,lon);
      tryShowMap(lat,lon,places);
    } catch(error) {
      const nearbySearch = 'https://www.google.com/maps/search/hospitals+and+clinics/@'+lat+','+lon+',14z';
      results.innerHTML = '<div class="nearby-empty">تعذر تحميل القائمة من مصدر البيانات حاليًا. أعد المحاولة بعد قليل، أو استخدم البحث البديل.<br><a href="'+nearbySearch+'" target="_blank" rel="noopener noreferrer">بحث عن مستشفيات وعيادات قريبة على خرائط Google</a></div>';
      setStatus('خدمة بيانات العيادات غير متاحة مؤقتًا. لم يتم تحويلك تلقائيًا إلى خرائط Google.');
      console.error(error);
    }
  }
  let locating = false;
  function resetLocateButton(label='📍 إعادة محاولة تحديد موقعي'){
    locating = false;
    button.disabled = false;
    button.textContent = label;
  }
  async function locate(){
    if (locating) return;
    if (!window.isSecureContext) {
      setStatus('تحديد الموقع يحتاج فتح المنصة من رابط HTTPS الآمن.');
      return;
    }
    if (!navigator.geolocation) {
      setStatus('المتصفح لا يدعم تحديد الموقع. افتح المنصة من متصفح حديث.');
      return;
    }
    locating = true;
    button.disabled = true;
    button.textContent = 'جارٍ تحديد الموقع...';
    setStatus('جارٍ طلب موقعك من الجهاز. وافق على إذن الموقع إذا ظهرت رسالة المتصفح.');
    let requestFinished = false;
    const watchdog = window.setTimeout(() => {
      if (requestFinished) return;
      requestFinished = true;
      setStatus('لم يستجب الجهاز لطلب الموقع خلال 30 ثانية. تأكد من تشغيل خدمة الموقع في الهاتف، ثم أعد المحاولة.');
      resetLocateButton();
    },30000);
    try {
      if (navigator.permissions?.query) {
        const permission = await navigator.permissions.query({name:'geolocation'});
        if (requestFinished) return;
        if (permission.state === 'denied') {
          requestFinished = true;
          window.clearTimeout(watchdog);
          setStatus('إذن الموقع مرفوض لهذا الموقع. من إعدادات المتصفح افتح أذونات الموقع واسمح بها، ثم أعد المحاولة.');
          resetLocateButton();
          return;
        }
      }
    } catch (error) {
      // Some browsers do not support querying geolocation permission; continue with the direct request.
    }
    if (requestFinished) return;
    navigator.geolocation.getCurrentPosition(async position => {
      if (requestFinished) return;
      requestFinished = true;
      window.clearTimeout(watchdog);
      try {
        await searchNearby(position.coords.latitude,position.coords.longitude);
      } finally {
        resetLocateButton('📍 تحديث موقعي والبحث مرة أخرى');
      }
    }, error => {
      if (requestFinished) return;
      requestFinished = true;
      window.clearTimeout(watchdog);
      const messages = {
        1:'لم تسمح بالوصول إلى موقعك. اسمح للموقع باستخدام الموقع من أذونات المتصفح ثم أعد المحاولة.',
        2:'الجهاز لم يستطع تحديد الموقع. شغّل خدمة الموقع في الهاتف وتأكد من اتصال الإنترنت.',
        3:'انتهت مهلة تحديد الموقع. أعد المحاولة، أو تأكد من تشغيل خدمة الموقع في الهاتف.'
      };
      setStatus(messages[error.code] || 'تعذر تحديد الموقع. تحقق من إذن الموقع وإعدادات الهاتف ثم أعد المحاولة.');
      resetLocateButton();
    }, {enableHighAccuracy:false,timeout:20000,maximumAge:120000});
  }
  button.addEventListener('click',locate);
})();