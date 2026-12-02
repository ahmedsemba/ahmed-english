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
  function ensureMap(lat,lon){
    if (!window.L) throw new Error('تعذر تحميل الخريطة. تحقق من اتصال الإنترنت ثم أعد المحاولة.');
    if (!map) {
      map = L.map('nearbyMap').setView([lat,lon],14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
    } else { map.setView([lat,lon],14); }
    markers.forEach(marker => map.removeLayer(marker)); markers = [];
    markers.push(L.marker([lat,lon]).addTo(map).bindPopup('موقعك الحالي'));
  }
  function labelFor(tags){
    const value = tags.amenity || tags.healthcare || '';
    if (value === 'hospital') return 'مستشفى';
    if (value === 'clinic' || value === 'health_post') return 'عيادة';
    if (value === 'doctors') return 'مركز أطباء';
    if (value === 'dentist') return 'عيادة أسنان';
    if (value === 'pharmacy') return 'صيدلية';
    return 'منشأة صحية';
  }
  async function searchNearby(lat,lon){
    setStatus('تم تحديد موقعك. جارٍ البحث عن المستشفيات والعيادات في نطاق 5 كم...');
    ensureMap(lat,lon);
    const query = '[out:json][timeout:25];(node["amenity"~"hospital|clinic|doctors|dentist"](around:5000,'+lat+','+lon+');way["amenity"~"hospital|clinic|doctors|dentist"](around:5000,'+lat+','+lon+');relation["amenity"~"hospital|clinic|doctors|dentist"](around:5000,'+lat+','+lon+');node["healthcare"~"hospital|clinic|doctor"](around:5000,'+lat+','+lon+');way["healthcare"~"hospital|clinic|doctor"](around:5000,'+lat+','+lon+'););out center tags;';
    const response = await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:'data='+encodeURIComponent(query)});
    if (!response.ok) throw new Error('خدمة البحث عن الأماكن غير متاحة مؤقتًا. يمكنك استخدام خرائط Google للبحث بالقرب منك.');
    const data = await response.json();
    const places = (data.elements || []).map(item => {
      const pLat = item.lat ?? item.center?.lat, pLon = item.lon ?? item.center?.lon;
      if (typeof pLat !== 'number' || typeof pLon !== 'number') return null;
      const tags = item.tags || {};
      return {lat:pLat,lon:pLon,tags,name:tags.name || tags['name:ar'] || labelFor(tags),type:labelFor(tags),distance:distanceKm(lat,lon,pLat,pLon)};
    }).filter(Boolean).sort((a,b)=>a.distance-b.distance).slice(0,40);
    if (!places.length) {
      results.innerHTML = '<div class="nearby-empty">لم نعثر على منشآت مسجلة في نطاق 5 كم. جرّب البحث على خرائط Google.</div>';
      setStatus('لم تظهر نتائج مسجلة بالقرب منك.');
      return;
    }
    places.forEach(place => {
      const marker = L.marker([place.lat,place.lon]).addTo(map).bindPopup('<strong>'+escapeHtml(place.name)+'</strong><br>'+escapeHtml(place.type));
      markers.push(marker);
    });
    results.innerHTML = places.map(place => {
      const address = [place.tags['addr:street'],place.tags['addr:suburb'],place.tags['addr:city']].filter(Boolean).join('، ');
      const directions = 'https://www.google.com/maps/dir/?api=1&destination='+place.lat+','+place.lon;
      return '<article class="nearby-place"><h3>'+escapeHtml(place.name)+'</h3><p>'+escapeHtml(place.type)+(address?' · '+escapeHtml(address):'')+'</p><span class="nearby-distance">على بُعد '+place.distance.toFixed(1)+' كم تقريبًا</span><br><a href="'+directions+'" target="_blank" rel="noopener noreferrer">الاتجاهات على خرائط Google ←</a></article>';
    }).join('');
    setStatus('تم العثور على '+places.length+' منشأة صحية مسجلة ضمن نطاق 5 كم. النتائج مرتبة من الأقرب.');
    setTimeout(()=>map.invalidateSize(),100);
  }
  function locate(){
    if (!navigator.geolocation) { setStatus('متصفحك لا يدعم تحديد الموقع.'); return; }
    button.disabled = true; button.textContent = 'جارٍ تحديد الموقع...';
    navigator.geolocation.getCurrentPosition(async position => {
      try { await searchNearby(position.coords.latitude,position.coords.longitude); }
      catch(error){ setStatus(error.message || 'تعذر تحميل الأماكن القريبة.'); }
      finally { button.disabled = false; button.textContent = '📍 تحديث موقعي والبحث مرة أخرى'; }
    }, error => {
      const messages = {1:'لم تسمح بالوصول إلى موقعك. فعّل إذن الموقع لهذا الموقع ثم أعد المحاولة.',2:'تعذر تحديد موقعك حاليًا. تحقق من إعدادات الموقع في جهازك.',3:'استغرق تحديد الموقع وقتًا طويلًا. أعد المحاولة.'};
      setStatus(messages[error.code] || 'تعذر تحديد الموقع.');
      button.disabled = false; button.textContent = '📍 إعادة محاولة تحديد موقعي';
    }, {enableHighAccuracy:true,timeout:15000,maximumAge:60000});
  }
  button.addEventListener('click',locate);
})();