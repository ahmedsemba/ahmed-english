(() => {
  const KAABA = { lat: 21.4225, lon: 39.8262 };
  const compass = document.getElementById('qiblaCompass');
  const marker = document.getElementById('qiblaMarker');
  const statusEl = document.getElementById('qiblaStatus');
  const bearingEl = document.getElementById('qiblaBearing');
  const headingEl = document.getElementById('phoneHeading');
  const locationEl = document.getElementById('qiblaLocation');
  const startBtn = document.getElementById('startQibla');
  let qiblaBearing = null;
  let lastHeading = null;

  function bearingToKaaba(lat, lon) {
    const rad = Math.PI / 180;
    const phi1 = lat * rad, phi2 = KAABA.lat * rad;
    const deltaLambda = (KAABA.lon - lon) * rad;
    const y = Math.sin(deltaLambda) * Math.cos(phi2);
    const x = Math.cos(phi1) * Math.sin(phi2) -
      Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
    return (Math.atan2(y, x) / rad + 360) % 360;
  }

  function updateHeading(heading) {
    if (!Number.isFinite(heading)) return;
    lastHeading = (heading + 360) % 360;
    compass.style.transform = 'rotate(' + (-lastHeading) + 'deg)';
    marker.style.transform = 'rotate(' + qiblaBearing + 'deg) translateY(-103px)';
    headingEl.textContent = Math.round(lastHeading) + '°';
    statusEl.textContent = 'البوصلة تعمل — لف الهاتف ببطء حتى تصبح علامة الكعبة أمامك.';
  }

  function onOrientation(event) {
    let heading = null;
    if (typeof event.webkitCompassHeading === 'number') {
      heading = event.webkitCompassHeading;
    } else if (typeof event.alpha === 'number' && (event.absolute || event.alpha !== null)) {
      heading = 360 - event.alpha;
      const screenAngle = (screen.orientation && typeof screen.orientation.angle === 'number')
        ? screen.orientation.angle : (window.orientation || 0);
      heading = (heading + screenAngle + 360) % 360;
    }
    if (heading !== null) updateHeading(heading);
  }

  function listenToCompass() {
    if (!('DeviceOrientationEvent' in window)) {
      statusEl.textContent = 'هذا الهاتف أو المتصفح لا يدعم حساس البوصلة.';
      return;
    }
    window.addEventListener('deviceorientationabsolute', onOrientation, true);
    window.addEventListener('deviceorientation', onOrientation, true);
    statusEl.textContent = 'جارٍ انتظار قراءة البوصلة... حرّك الهاتف ببطء.';
    setTimeout(() => {
      if (lastHeading === null) {
        statusEl.textContent = 'لم تصل قراءة من حساس البوصلة. تأكد من تفعيل مستشعرات الهاتف واستخدم المتصفح مباشرة.';
      }
    }, 5000);
  }

  function getPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('المتصفح لا يدعم تحديد الموقع.'));
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true, timeout: 15000, maximumAge: 60000
      });
    });
  }

  startBtn.addEventListener('click', async () => {
    startBtn.disabled = true;
    statusEl.textContent = 'جارٍ طلب إذن الموقع...';
    try {
      const position = await getPosition();
      const { latitude, longitude } = position.coords;
      qiblaBearing = bearingToKaaba(latitude, longitude);
      bearingEl.textContent = Math.round(qiblaBearing) + '°';
      locationEl.textContent = 'تم تحديد موقعك بنجاح. اتجاه القبلة محسوب من موقعك الحالي.';
      marker.style.transform = 'rotate(' + qiblaBearing + 'deg) translateY(-103px)';
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission !== 'granted') throw new Error('لم يتم السماح باستخدام حساس اتجاه الهاتف.');
      }
      listenToCompass();
      startBtn.textContent = '🔄 إعادة تفعيل البوصلة';
    } catch (error) {
      let message = error.message || 'تعذر تحديد الموقع أو تشغيل البوصلة.';
      if (error.code === 1) message = 'لم يتم السماح بالموقع. فعّل إذن الموقع للمتصفح ثم حاول مرة أخرى.';
      if (error.code === 2) message = 'تعذر تحديد موقعك. تأكد من تشغيل خدمة الموقع.';
      if (error.code === 3) message = 'استغرق تحديد الموقع وقتًا طويلًا. حاول مرة أخرى.';
      statusEl.textContent = message;
    } finally {
      startBtn.disabled = false;
    }
  });
})();