(() => {
  const tempNode=document.getElementById('homeWeatherTemp');
  const iconNode=document.getElementById('homeWeatherIcon');
  if(!tempNode||!iconNode)return;
  const conditions={0:['سماء صافية','☀️'],1:['غائم جزئيًا','🌤️'],2:['غائم جزئيًا','⛅'],3:['غائم','☁️'],45:['شبورة','🌫️'],48:['شبورة كثيفة','🌫️'],51:['رذاذ خفيف','🌦️'],53:['رذاذ متوسط','🌦️'],55:['رذاذ كثيف','🌧️'],61:['أمطار خفيفة','🌦️'],63:['أمطار متوسطة','🌧️'],65:['أمطار غزيرة','🌧️'],71:['ثلوج خفيفة','🌨️'],73:['ثلوج متوسطة','🌨️'],75:['ثلوج كثيفة','❄️'],80:['زخات مطر خفيفة','🌦️'],81:['زخات مطر متوسطة','🌧️'],82:['زخات مطر قوية','⛈️'],95:['عواصف رعدية','⛈️'],96:['عواصف رعدية وبَرَد','⛈️'],99:['عواصف رعدية قوية','⛈️']};
  async function updateWeather(){
    try{
      const url='https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current=temperature_2m,is_day,weather_code&timezone=Africa%2FCairo';
      const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw new Error('weather');
      const data=await response.json(),c=data.current,[label,icon]=conditions[c.weather_code]||['حالة الطقس الحالية','🌤️'];
      tempNode.textContent=Math.round(c.temperature_2m)+'°';
      iconNode.textContent=c.is_day?icon:(c.weather_code===0?'🌙':icon);
      const host=iconNode.parentElement;if(host)host.title='طقس القاهرة: '+label;
    }catch(e){tempNode.textContent='--°';iconNode.textContent='🌤️';}
  }
  updateWeather();setInterval(updateWeather,30*60*1000);
})();