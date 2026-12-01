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
      compass.style.transform = 'none';
      marker.style.transform = 'rotate(' + angleDifference(qiblaBearing, displayedHeading).toFixed(1) + 'deg) translateY(-103px)';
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

    filteredHeading = normalize(filteredHeading + difference * 0.28);
    const visibleDifference = angleDifference(filteredHeading, displayedHeading);
    // Update the graphic only after a meaningful change to prevent screen shimmer.
    if (Math.abs(visibleDifference) >= 0.7) {
      displayedHeading = filteredHeading;
      compass.style.transform = 'none';
      marker.style.transform = 'rotate(' + angleDifference(qiblaBearing, displayedHeading).toFixed(1) + 'deg) translateY(-103px)';
      headingEl.textContent = Math.round(displayedHeading) + '°';
    }

    lastReadingAt = Date.now();
    statusEl.textContent = 'البوصلة تعمل — لف الهاتف ببطء حتى تصبح علامة الكعبة أمامك.';
  }

  function onOrientation(event) {
    let heading = null;

    // Some browsers expose a direct magnetic heading (notably WebKit).
    if (typeof event.webkitCompassHeading === 'number' &&
        Number.isFinite(event.webkitCompassHeading)) {
      heading = event.webkitCompassHeading;
    } else {
      // A relative alpha value is NOT north. Accept only absolute readings.
      const isAbsolute = event.absolute === true ||
        activeOrientationEvent === 'deviceorientationabsolute';
      if (!isAbsolute || !Number.isFinite(event.alpha) ||
          !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) {
        return;
      }

      // W3C device-orientation heading calculation. Using beta/gamma as well
      // as alpha compensates for the phone being tilted while it is rotated.
      const rad = Math.PI / 180;
      const alpha = event.alpha * rad;
      const beta = event.beta * rad;
      const gamma = event.gamma * rad;

      const vx = -Math.cos(alpha) * Math.sin(gamma) -
        Math.sin(alpha) * Math.sin(beta) * Math.cos(gamma);
      const vy = -Math.sin(alpha) * Math.sin(gamma) +
        Math.cos(alpha) * Math.sin(beta) * Math.cos(gamma);

      // When the phone is almost perfectly flat, use the standard alpha
      // fallback because the projected vector approaches zero.
      if (Math.hypot(vx, vy) < 0.0001) {
        heading = normalize(360 - event.alpha);
      } else {
        heading = normalize(Math.atan2(vx, vy) / rad);
      }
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
    displayedHeading = null;
    lastReadingAt = 0;

    // Prefer the absolute event. If it is unavailable or silent, try the
    // regular event, but onOrientation will reject non-absolute readings.
    if ('ondeviceorientationabsolute' in window) {
      useOrientationEvent('deviceorientationabsolute');
      fallbackTimer = setTimeout(() => {
        if (!lastReadingAt) {
          useOrientationEvent('deviceorientation');
          statusEl.textContent = 'جارٍ البحث عن قراءة بوصلة دقيقة...';
        }
      }, 2200);
    } else {
      useOrientationEvent('deviceorientation');
    }

    noReadingTimer = setTimeout(() => {
      if (!lastReadingAt) {
        statusEl.textContent = 'المتصفح لم يرسل اتجاهًا جغرافيًا دقيقًا. جرّب فتح الصفحة في Chrome وتأكد من تفعيل خدمات الموقع وحساسات الهاتف.';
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
      compass.style.transform = 'none';
      marker.style.transform = 'rotate(' + qiblaBearing.toFixed(1) + 'deg) translateY(-103px)';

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