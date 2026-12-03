(() => {
  const dateNode = document.getElementById('headerLiveDate');
  const clockNode = document.getElementById('headerLiveClock');
  const tempNode = document.getElementById('homeWeatherTemp');
  const iconNode = document.getElementById('homeWeatherIcon');
  const placeNode = document.getElementById('homeWeatherPlace');
  if (!dateNode || !clockNode || !tempNode || !iconNode || !placeNode) return;
  const conditions = {
    0:['سماء صافية','☀️'],1:['غائم جزئيًا','🌤️'],2:['غائم جزئيًا','⛅'],3:['غائم','☁️'],
    45:['شبورة','🌫️'],48:['شبورة كثيفة','🌫️'],51:['رذاذ خفيف','🌦️'],53:['رذاذ متوسط','🌦️'],
    55:['رذاذ كثيف','🌧️'],61:['أمطار خفيفة','🌦️'],63:['أمطار متوسطة','🌧️'],65:['أمطار غزيرة','🌧️'],
    71:['ثلوج خفيفة','🌨️'],73:['ثلوج متوسطة','🌨️'],75:['ثلوج كثيفة','❄️'],80:['زخات مطر خفيفة','🌦️'],
    81:['زخات مطر متوسطة','🌧️'],82:['زخات مطر قوية','⛈️'],95:['عواصف رعدية','⛈️'],96:['عواصف رعدية وبَرَد','⛈️'],99:['عواصف رعدية قوية','⛈️']
  };
  function updateDateTime() {
    const now = new Date();
    dateNode.textContent = new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(now);
    clockNode.textContent = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(now);
  }
  function showWeather(data, place) {
    const c=data.current, [label,weatherIcon]=conditions[c.weather_code]||['حالة الطقس الحالية','🌤️'];
    tempNode.textContent=Math.round(c.temperature_2m)+'°';
    iconNode.textContent=c.is_day?weatherIcon:(c.weather_code===0?'🌙':weatherIcon);
    placeNode.textContent=place;
    const host=document.getElementById('headerWeather');
    if(host) host.title=label+' · درجة الحرارة الحالية';
  }
  async function loadWeather(latitude,longitude,place) {
    const url='https://api.open-meteo.com/v1/forecast?latitude='+encodeURIComponent(latitude)+'&longitude='+encodeURIComponent(longitude)+'&current=temperature_2m,is_day,weather_code&timezone=auto';
    const response=await fetch(url,{cache:'no-store'});
    if(!response.ok) throw new Error('weather');
    showWeather(await response.json(),place);
  }
  async function useCairoFallback() {
    try { await loadWeather(30.0444,31.2357,'القاهرة'); }
    catch(error) { tempNode.textContent='--°'; iconNode.textContent='🌤️'; placeNode.textContent='الطقس غير متاح'; }
  }
  function requestVisitorWeather() {
    if(!navigator.geolocation) { useCairoFallback(); return; }
    navigator.geolocation.getCurrentPosition(
      p=>loadWeather(p.coords.latitude,p.coords.longitude,'موقعك الحالي').catch(useCairoFallback),
      useCairoFallback,
      {enableHighAccuracy:false,timeout:8000,maximumAge:30*60*1000}
    );
  }
  updateDateTime();
  setInterval(updateDateTime,1000);
  requestVisitorWeather();
  setInterval(requestVisitorWeather,30*60*1000);
})();