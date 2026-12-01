(()=>{
const btn=document.getElementById('musicToggle');
const range=document.getElementById('musicVolume');
const out=document.getElementById('musicVolumeValue');
const status=document.getElementById('musicStatus');
const mood=document.getElementById('musicMood');
const desc=document.getElementById('musicDescription');
const moods=[
{name:'بيانو هادئ',desc:'نغمات هادئة ومتدرجة تساعد على التركيز.'},
{name:'أجواء تأمل',desc:'طبقات صوتية ناعمة ومريحة.'},
{name:'تركيز عميق',desc:'خلفية موسيقية هادئة للعمل والمذاكرة.'},
{name:'صباح هادئ',desc:'أجواء صوتية بسيطة لبداية يوم منظم.'},
{name:'استرخاء مسائي',desc:'نغمات دافئة وهادئة.'},
{name:'موجات تركيز',desc:'أصوات محيطية ناعمة بدون إيقاع مزعج.'},
{name:'هدوء الطبيعة',desc:'خلفية صوتية هادئة للمذاكرة.'}
];
const now=new Date();
const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
const today=moods[((day%7)+7)%7];
mood.textContent=today.name;
desc.textContent=today.desc;
let ctx=null, master=null, oscillators=[], lfo=null, playing=false;
function setStatus(message){status.textContent=message}
function cleanup(){
 if(ctx){
  try{oscillators.forEach(o=>{try{o.stop()}catch(e){};try{o.disconnect()}catch(e){}})}catch(e){}
  try{lfo?.stop()}catch(e){}
  try{ctx.close()}catch(e){}
 }
 ctx=null;master=null;oscillators=[];lfo=null;playing=false;
 btn.textContent='▶ تشغيل الموسيقى';
}
async function start(){
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC){setStatus('المتصفح لا يدعم تشغيل الصوت. جرّب Chrome أو Edge.');return}
 try{
  ctx=new AC();
  await ctx.resume();
  if(ctx.state!=='running')throw Error('audio suspended');
  master=ctx.createGain();
  master.gain.setValueAtTime(0,ctx.currentTime);
  master.gain.linearRampToValueAtTime(Number(range.value)/100*.55,ctx.currentTime+1.2);
  master.connect(ctx.destination);
  const scales=[
   [174.61,220,261.63],[196,246.94,293.66],[164.81,207.65,246.94],
   [185,233.08,277.18],[174.61,207.65,261.63],[196,220,293.66],[164.81,196,246.94]
  ];
  const notes=scales[((day%7)+7)%7];
  notes.forEach((hz,i)=>{
   const osc=ctx.createOscillator();
   const voice=ctx.createGain();
   const filter=ctx.createBiquadFilter();
   osc.type='sine';
   osc.frequency.value=hz;
   osc.detune.value=(i-1)*3;
   filter.type='lowpass';filter.frequency.value=850;
   voice.gain.value=[.24,.17,.12][i];
   osc.connect(filter);filter.connect(voice);voice.connect(master);
   osc.start();oscillators.push(osc,voice,filter);
  });
  lfo=ctx.createOscillator();
  const lfoGain=ctx.createGain();
  lfo.frequency.value=.08;lfoGain.gain.value=18;
  lfo.connect(lfoGain);lfoGain.connect(master.gain);lfo.start();
  oscillators.push(lfoGain);
  playing=true;
  btn.textContent='Ⅱ إيقاف الموسيقى';
  setStatus('الموسيقى تعمل الآن. يمكنك تعديل مستوى الصوت.');
 }catch(error){
  cleanup();
  setStatus('تعذر بدء الصوت. اضغط تشغيل مرة أخرى وتأكد أن صوت الجهاز ليس مكتومًا.');
 }
}
function stop(){
 if(ctx&&master){
  try{master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(0,ctx.currentTime,.08)}catch(e){}
 }
 cleanup();
 setStatus('تم إيقاف الموسيقى.');
}
btn.addEventListener('click',()=>playing?stop():start());
range.addEventListener('input',()=>{
 out.textContent=range.value+'%';
 if(master&&ctx)master.gain.setTargetAtTime(Number(range.value)/100*.55,ctx.currentTime,.04);
});
window.addEventListener('pagehide',cleanup);
})();