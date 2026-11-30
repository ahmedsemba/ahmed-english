(() => {
'use strict';
const select=document.getElementById('governorateSelect');
const result=document.getElementById('weatherResult');
if(!select||!result)return;
const places=[
['القاهرة',30.0444,31.2357],['الجيزة',30.0131,31.2089],['الإسكندرية',31.2001,29.9187],
['القليوبية',30.4667,31.1833],['الدقهلية',31.0409,31.3785],['الشرقية',30.5877,31.5020],
['الغربية',30.7865,31.0004],['المنوفية',30.5526,31.0100],['كفر الشيخ',31.1107,30.9388],
['البحيرة',31.0341,30.4682],['دمياط',31.4175,31.8144],['بورسعيد',31.2653,32.3019],
['الإسماعيلية',30.5965,32.2715],['السويس',29.9668,32.5498],['شمال سيناء',31.1310,33.7984],
['جنوب سيناء',28.2417,33.6222],['بني سويف',29.0661,31.0994],['الفيوم',29.3084,30.8428],
['المنيا',28.1099,30.7503],['أسيوط',27.1783,31.1859],['سوهاج',26.5569,31.6948],
['قنا',26.1551,32.7160],['الأقصر',25.6872,32.6396],['أسوان',24.0889,32.8998],
['البحر الأحمر',27.2579,33.8116],['الوادي الجديد',25.4390,30.5586],['مطروح',31.3543,27.2373]
];
const descriptions={
0:['صحو','☀️'],1:['غائم غالبًا','🌤️'],2:['غائم جزئيًا','⛅'],3:['غائم','☁️'],
45:['شبورة','🌫️'],48:['شبورة كثيفة','🌫️'],51:['رذاذ خفيف','🌦️'],53:['رذاذ','🌦️'],55:['رذاذ كثيف','🌧️'],
56:['رذاذ متجمد','🌧️'],57:['رذاذ متجمد كثيف','🌧️'],61:['أمطار خفيفة','🌦️'],63:['أمطار','🌧️'],65:['أمطار غزيرة','🌧️'],
66:['مطر متجمد خفيف','🌧️'],67:['مطر متجمد كثيف','🌧️'],71:['ثلوج خفيفة','🌨️'],73:['ثلوج','🌨️'],75:['ثلوج كثيفة','❄️'],
77:['حبيبات ثلجية','🌨️'],80:['زخات مطر خفيفة','🌦️'],81:['زخات مطر','🌧️'],82:['زخات مطر غزيرة','⛈️'],
85:['زخات ثلج خفيفة','🌨️'],86:['زخات ثلج كثيفة','❄️'],95:['عاصفة رعدية','⛈️'],96:['عاصفة رعدية مع برد','⛈️'],99:['عاصفة رعدية قوية','⛈️']
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const weatherInfo=code=>descriptions[Number(code)]||['حالة جوية متغيرة','🌤️'];
const num=value=>Number.isFinite(Number(value))?Math.round(Number(value)):'--';
const dayName=value=>new Date(value+'T12:00:00').toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'short'});
const timeLabel=value=>value?String(value).slice(11,16):'--';
let activeIndex=-1;
places.forEach((p,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=p[0];select.appendChild(option);});
async function loadWeather(index){
 const place=places[index];if(!place)return;
 activeIndex=index;
 localStorage.setItem('weatherGovernorate',String(index));
 result.innerHTML='<div class="weather-loading">⏳ جارٍ تحميل حالة الطقس في '+esc(place[0])+'...</div>';
 try{
  const params=new URLSearchParams({
   latitude:String(place[1]),longitude:String(place[2]),timezone:'Africa/Cairo',
   current:'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
   daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
   forecast_days:'3',temperature_unit:'celsius',wind_speed_unit:'kmh'
  });
  const response=await fetch('https://api.open-meteo.com/v1/forecast?'+params.toString(),{cache:'no-store'});
  if(!response.ok)throw new Error('Weather API '+response.status);
  const data=await response.json();
  if(activeIndex!==index)return;
  const current=data.current||{},daily=data.daily||{};
  const info=weatherInfo(current.weather_code);
  const days=(daily.time||[]).map((date,i)=>{
   const d=weatherInfo(daily.weather_code?.[i]);
   return '<article class="weather-day"><div class="weather-day-name">'+esc(dayName(date))+'</div><div class="weather-day-icon">'+d[1]+'</div><div class="weather-day-desc">'+esc(d[0])+'</div><div class="weather-day-temps">'+num(daily.temperature_2m_max?.[i])+'° / '+num(daily.temperature_2m_min?.[i])+'°</div><div class="weather-day-rain">احتمال المطر: '+num(daily.precipitation_probability_max?.[i])+'%</div></article>';
  }).join('');
  const updated=new Date().toLocaleString('ar-EG',{timeZone:'Africa/Cairo'});
  result.innerHTML='<section class="weather-current"><div class="weather-current-top"><strong class="weather-place">📍 '+esc(place[0])+'</strong><span class="weather-updated">آخر تحديث: '+esc(updated)+'</span></div><div class="weather-main-reading"><span class="weather-icon" aria-hidden="true">'+info[1]+'</span><strong class="weather-temperature">'+num(current.temperature_2m)+'°</strong></div><div class="weather-description">'+esc(info[0])+'</div><div class="weather-stats"><div class="weather-stat"><span>الإحساس الفعلي</span><strong>'+num(current.apparent_temperature)+'°</strong></div><div class="weather-stat"><span>الرطوبة</span><strong>'+num(current.relative_humidity_2m)+'%</strong></div><div class="weather-stat"><span>سرعة الرياح</span><strong>'+num(current.wind_speed_10m)+' كم/س</strong></div><div class="weather-stat"><span>كمية المطر الآن</span><strong>'+num(current.precipitation)+' مم</strong></div><div class="weather-stat"><span>الشروق</span><strong>'+esc(timeLabel(daily.sunrise?.[0]))+'</strong></div><div class="weather-stat"><span>الغروب</span><strong>'+esc(timeLabel(daily.sunset?.[0]))+'</strong></div></div></section><h2 class="weather-forecast-title">توقعات الأيام الثلاثة القادمة</h2><div class="weather-days">'+days+'</div><div class="weather-actions"><button type="button" class="weather-refresh" id="weatherRefresh">↻ تحديث الطقس</button></div>';
  document.getElementById('weatherRefresh')?.addEventListener('click',()=>loadWeather(index));
 }catch(error){
  if(activeIndex===index)result.innerHTML='<div class="weather-error">تعذر تحميل بيانات الطقس حاليًا. تأكد من الاتصال بالإنترنت ثم حاول مرة أخرى.</div>';
 }
}
select.addEventListener('change',()=>{const index=Number(select.value);if(select.value!=='')loadWeather(index);else result.innerHTML='<div class="weather-empty">اختر المحافظة لعرض حالة الطقس.</div>';});
setInterval(()=>{if(activeIndex>=0)loadWeather(activeIndex);},30*60*1000);
const saved=localStorage.getItem('weatherGovernorate');
if(saved!==null&&places[Number(saved)]){
 select.value=saved;
 loadWeather(Number(saved));
}
})();
