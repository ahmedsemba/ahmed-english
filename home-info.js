(() => {
  const dateNode = document.getElementById('headerLiveDate');
  const clockNode = document.getElementById('headerLiveClock');
  const tempNode = document.getElementById('homeWeatherTemp');
  const iconNode = document.getElementById('homeWeatherIcon');
  const placeNode = document.getElementById('homeWeatherPlace');
  const weatherHost = document.getElementById('headerWeather');
  if (!dateNode || !clockNode || !tempNode || !iconNode || !placeNode) return;

  const conditions = {
    0:['سماء صافية','☀️'],1:['غائم جزئيًا','🌤️'],2:['غائم جزئيًا','⛅'],3:['غائم','☁️'],
    45:['شبورة','🌫️'],48:['شبورة كثيفة','🌫️'],51:['رذاذ خفيف','🌦️'],53:['رذاذ متوسط','🌦️'],
    55:['رذاذ كثيف','🌧️'],61:['أمطار خفيفة','🌦️'],63:['أمطار متوسطة','🌧️'],65:['أمطار غزيرة','🌧️'],
    71:['ثلوج خفيفة','🌨️'],73:['ثلوج متوسطة','🌨️'],75:['ثلوج كثيفة','❄️'],80:['زخات مطر خفيفة','🌦️'],
    81:['زخات مطر متوسطة','🌧️'],82:['زخات مطر قوية','⛈️'],95:['عواصف رعدية','⛈️'],96:['عواصف رعدية وبَرَد','⛈️'],99:['عواصف رعدية قوية','⛈️']
  };

  let visitorPermissionDenied = false;

  function updateDateTime() {
    const now = new Date();
    dateNode.textContent = new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(now);
    clockNode.textContent = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(now);
  }

  function showWeather(data, place) {
    const current = data.current;
    const [label, weatherIcon] = conditions[current.weather_code] || ['حالة الطقس الحالية','🌤️'];
    tempNode.textContent = Math.round(current.temperature_2m) + '°';
    iconNode.textContent = current.is_day ? weatherIcon : (current.weather_code === 0 ? '🌙' : weatherIcon);
    placeNode.textContent = place;
    if (weatherHost) weatherHost.title = label + ' · درجة الحرارة الحالية';
  }

  async function loadWeather(latitude, longitude, place) {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(latitude) +
      '&longitude=' + encodeURIComponent(longitude) +
      '&current=temperature_2m,is_day,weather_code&timezone=auto';
    const response = await fetch(url, {cache:'no-store'});
    if (!response.ok) throw new Error('weather');
    const data = await response.json();
    if (!data.current || typeof data.current.temperature_2m !== 'number') throw new Error('weather-data');
    showWeather(data, place);
  }

  async function useCairoFallback(reason) {
    try {
      await loadWeather(30.0444, 31.2357, reason || 'القاهرة');
    } catch (error) {
      tempNode.textContent = '--°';
      iconNode.textContent = '🌤️';
      placeNode.textContent = 'طقس القاهرة غير متاح';
      if (weatherHost) weatherHost.title = 'تعذر تحميل بيانات الطقس';
    }
  }

  function requestVisitorWeather() {
    if (!navigator.geolocation) {
      useCairoFallback('القاهرة · تحديد الموقع غير متاح');
      return;
    }

    placeNode.textContent = 'بانتظار إذن الموقع…';
    tempNode.textContent = '--°';

    navigator.geolocation.getCurrentPosition(
      position => {
        loadWeather(position.coords.latitude, position.coords.longitude, 'موقعك الحالي')
          .catch(() => useCairoFallback('القاهرة · تعذر تحميل طقس موقعك'));
      },
      error => {
        if (error && error.code === 1) {
          visitorPermissionDenied = true;
          useCairoFallback('القاهرة · الموقع غير مسموح');
        } else {
          useCairoFallback('القاهرة · تعذر تحديد الموقع');
        }
      },
      {enableHighAccuracy:false, timeout:10000, maximumAge:30*60*1000}
    );
  }

  async function initializeWeather() {
    if (!navigator.geolocation) {
      await useCairoFallback('القاهرة · تحديد الموقع غير متاح');
      return;
    }

    // Permissions API is used only to explain an existing choice; it never blocks a prompt.
    if (navigator.permissions && navigator.permissions.query) {
      try {
        const permission = await navigator.permissions.query({name:'geolocation'});
        if (permission.state === 'denied') {
          visitorPermissionDenied = true;
          await useCairoFallback('القاهرة · الموقع غير مسموح');
          return;
        }
      } catch (error) {
        // Continue to getCurrentPosition; the browser will decide whether to show a prompt.
      }
    }
    requestVisitorWeather();
  }

  updateDateTime();
  setInterval(updateDateTime, 1000);
  initializeWeather();

  // بعد رفض إذن الموقع لا نعيد إزعاج الزائر بطلبه؛ نحدّث طقس القاهرة فقط.
  setInterval(() => {
    if (visitorPermissionDenied) useCairoFallback('القاهرة · الموقع غير مسموح');
    else requestVisitorWeather();
  }, 30*60*1000);
})();