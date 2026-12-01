(() => {
  'use strict';

  const KAABA = { lat: 21.4225, lon: 39.8262 };
  const compass = document.getElementById('qiblaCompass');
  const marker = document.getElementById('qiblaMarker');
  const statusEl = document.getElementById('qiblaStatus');
  const bearingEl = document.getElementById('qiblaBearing');
  const headingEl = document.getElementById('phoneHeading');
  const locationEl = document.getElementById('qiblaLocation');
  const startBtn = document.getElementById('startQibla');

  let qiblaBearing = null;
  let filteredHeading = null;
  let displayedHeading = null;
  let activeOrientationEvent = null;
  let fallbackTimer = null;
  let noReadingTimer = null;
  let lastReadingAt = 0;

  function normalize(angle) {
    return (angle % 360 + 360) % 360;
  }

  function angleDifference(target, current) {
    return ((target - current + 540) % 360) - 180;
  }

  function bearingToKaaba(lat, lon) {
    const rad = Math.PI / 180;
    const phi1 = lat * rad, phi2 = KAABA.lat * rad;
    const deltaLambda = (KAABA.lon - lon) * rad;
    const y = Math.sin(deltaLambda) * Math.cos(phi2);
    const x = Math.cos(phi1) * Math.sin(phi2) -
      Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
    return normalize(Math.atan2(y, x) / rad);
  }

  function renderHeading(rawHeading) {
    if (!Number.isFinite(rawHeading)) return;
    const target = normalize(rawHeading);

    if (filteredHeading === null) {
      filteredHeading = target;
      displayedHeading = target;
      compass.style.transform = 'rotate(' + (-displayedHeading).toFixed(1) + 'deg)';
      headingEl.textContent = Math.round(displayedHeading) + '°';
      lastReadingAt = Date.now();
      statusEl.textContent = 'البوصلة تعمل — لف الهاتف ببطء حتى تصبح علامة الكعبة أمامك.';
      return;
    }

    const difference = angleDifference(target, filteredHeading);
    // Ignore small magnetic-sensor fluctuations, then apply stronger smoothing.
    if (Math.abs(difference) < 1.6) {
      lastReadingAt = Date.now();
      return;
    }

    filteredHeading = normalize(filteredHeading + difference * 0.12);
    const visibleDifference = angleDifference(filteredHeading, displayedHeading);
    // Update the graphic only after a meaningful change to prevent screen shimmer.
    if (Math.abs(visibleDifference) >= 1.0) {
      displayedHeading = filteredHeading;
      compass.style.transform = 'rotate(' + (-displayedHeading).toFixed(1) + 'deg)';
      headingEl.textContent = Math.round(displayedHeading) + '°';
    }

    lastReadingAt = Date.now();
    statusEl.textContent = 'البوصلة تعمل — لف الهاتف ببطء حتى تصبح علامة الكعبة أمامك.';
  }

  function onOrientation(event) {
    let heading = null;

    if (typeof event.webkitCompassHeading === 'number') {
      heading = event.webkitCompassHeading;
    } else if (typeof event.alpha === 'number' &&
      (event.absolute === true || activeOrientationEvent === 'deviceorientation')) {
      const screenAngle = (screen.orientation && typeof screen.orientation.angle === 'number')
        ? screen.orientation.angle : (window.orientation || 0);
      heading = 360 - event.alpha + screenAngle;
    }

    if (heading !== null) renderHeading(heading);
  }

  function removeOrientationListener() {
    if (activeOrientationEvent) {
      window.removeEventListener(activeOrientationEvent, onOrientation, true);
      activeOrientationEvent = null;
    }
    if (fallbackTimer) clearTimeout(fallbackTimer);
    if (noReadingTimer) clearTimeout(noReadingTimer);
    fallbackTimer = null;
    noReadingTimer = null;
  }

  function useOrientationEvent(eventName) {
    if (activeOrientationEvent === eventName) return;
    if (activeOrientationEvent) {
      window.removeEventListener(activeOrientationEvent, onOrientation, true);
    }
    activeOrientationEvent = eventName;
    window.addEventListener(eventName, onOrientation, { capture: true, passive: true });
  }

  function listenToCompass() {
    if (!('DeviceOrientationEvent' in window)) {
      statusEl.textContent = 'هذا الهاتف أو المتصفح لا يدعم حساس البوصلة.';
      return;
    }

    removeOrientationListener();
    filteredHeading = null;
    lastReadingAt = 0;

    // Prefer the absolute heading stream. Use the regular stream only as a fallback,
    // never both at the same time (mixing them can make the compass jump).
    if ('ondeviceorientationabsolute' in window) {
      useOrientationEvent('deviceorientationabsolute');
      fallbackTimer = setTimeout(() => {
        if (!lastReadingAt) {
          useOrientationEvent('deviceorientation');
          statusEl.textContent = 'جارٍ استخدام قراءة اتجاه الهاتف...';
        }
      }, 2200);
    } else {
      useOrientationEvent('deviceorientation');
    }

    noReadingTimer = setTimeout(() => {
      if (!lastReadingAt) {
        statusEl.textContent = 'لم تصل قراءة من حساس البوصلة. تأكد من تفعيل مستشعرات الهاتف واستخدم المتصفح مباشرة.';
      }
    }, 7000);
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
    statusEl.textContent = 'جارٍ طلب إذن الموقع وتشغيل حساس الهاتف...';

    // iOS requires the sensor permission request to begin directly inside the tap.
    let permissionPromise = Promise.resolve('granted');
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' &&
          typeof DeviceOrientationEvent.requestPermission === 'function') {
        permissionPromise = DeviceOrientationEvent.requestPermission();
      }
    } catch (permissionError) {
      permissionPromise = Promise.reject(permissionError);
    }

    try {
      const [position, permission] = await Promise.all([getPosition(), permissionPromise]);
      if (permission !== 'granted') {
        throw new Error('لم يتم السماح باستخدام حساس اتجاه الهاتف.');
      }

      const { latitude, longitude } = position.coords;
      qiblaBearing = bearingToKaaba(latitude, longitude);
      bearingEl.textContent = Math.round(qiblaBearing) + '°';
      locationEl.textContent = 'تم تحديد موقعك بنجاح. اتجاه القبلة محسوب من موقعك الحالي.';
      marker.style.transform = 'rotate(' + qiblaBearing + 'deg) translateY(-103px)';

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