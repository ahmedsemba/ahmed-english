(()=>{
const btn=document.getElementById('musicToggle');
const range=document.getElementById('musicVolume');
const out=document.getElementById('musicVolumeValue');
const status=document.getElementById('musicStatus');
const mood=document.getElementById('musicMood');
const desc=document.getElementById('musicDescription');

const styles=[
 {name:'هدوء كلاسيكي',desc:'خلفية موسيقية ناعمة ودافئة بأجواء هادئة.',chords:[[130.81,164.81,196,246.94],[110,146.83,174.61,220],[123.47,155.56,185,233.08],[98,130.81,164.81,196]]},
 {name:'استرخاء وراحة',desc:'نغمات هادئة متصلة تتغير ببطء وبدون إيقاع.',chords:[[146.83,174.61,220,261.63],[110,138.59,174.61,207.65],[130.81,164.81,196,246.94],[116.54,146.83,174.61,220]]},
 {name:'أجواء فندقية',desc:'موسيقى خلفية ناعمة بطابع راقٍ ومريح.',chords:[[138.59,174.61,207.65,261.63],[123.47,155.56,185,233.08],[110,146.83,174.61,220],[130.81,164.81,196,246.94]]},
 {name:'تركيز هادئ',desc:'خلفية صوتية ناعمة للمذاكرة والعمل.',chords:[[164.81,196,246.94,293.66],[146.83,185,220,261.63],[130.81,164.81,196,246.94],[146.83,174.61,220,261.63]]},
 {name:'صباح مريح',desc:'أجواء موسيقية هادئة ومشرقة.',chords:[[146.83,185,220,277.18],[130.81,164.81,196,246.94],[123.47,155.56,185,233.08],[138.59,174.61,207.65,261.63]]},
 {name:'هدوء المساء',desc:'طبقات موسيقية دافئة وهادئة جدًا.',chords:[[110,138.59,164.81,207.65],[98,130.81,155.56,196],[110,146.83,174.61,220],[103.83,130.81,155.56,196]]},
 {name:'استراحة ذهنية',desc:'نغمات ممتدة وناعمة تساعد على الاسترخاء.',chords:[[130.81,155.56,196,233.08],[116.54,146.83,174.61,220],[123.47,155.56,185,233.08],[110,138.59,164.81,207.65]]}
];
const now=new Date();
const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
const style=styles[((day%styles.length)+styles.length)%styles.length];
mood.textContent=style.name;
desc.textContent=style.desc;

let ctx=null,master=null,playing=false,sequenceTimer=null,activeVoices=[];
function setStatus(t){status.textContent=t}
function makeChord(frequencies,when){
 const bus=ctx.createGain();
 const filter=ctx.createBiquadFilter();
 filter.type='lowpass';
 filter.frequency.setValueAtTime(620,when);
 filter.Q.value=.35;
 bus.gain.setValueAtTime(0,when);
 bus.gain.linearRampToValueAtTime(.20,when+4.5);
 bus.connect(filter);
 filter.connect(master);
 const voices=[];
 frequencies.forEach((hz,i)=>{
  const osc=ctx.createOscillator();
  const gain=ctx.createGain();
  osc.type='sine';
  osc.frequency.setValueAtTime(hz,when);
  gain.gain.value=[.22,.17,.13,.09][i];
  osc.connect(gain);
  gain.connect(bus);
  osc.start(when);
  voices.push(osc,gain);
 });
 return {bus,voices};
}
function fadeOutChord(chord,when){
 try{
  chord.bus.gain.cancelScheduledValues(when);
  chord.bus.gain.setValueAtTime(chord.bus.gain.value,when);
  chord.bus.gain.linearRampToValueAtTime(0,when+5);
  chord.voices.forEach(node=>{
   if(node instanceof OscillatorNode)node.stop(when+5.2);
  });
  setTimeout(()=>{try{chord.bus.disconnect()}catch(e){};chord.voices.forEach(n=>{try{n.disconnect()}catch(e){}})},5600);
 }catch(e){}
}
function cleanup(){
 if(sequenceTimer){clearInterval(sequenceTimer);sequenceTimer=null}
 if(ctx){try{ctx.close()}catch(e){}}
 ctx=null;master=null;activeVoices=[];playing=false;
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
  master.gain.linearRampToValueAtTime(Number(range.value)/100*.20,ctx.currentTime+5);
  master.connect(ctx.destination);
  let index=0;
  let current=makeChord(style.chords[index],ctx.currentTime+.05);
  activeVoices=[current];
  sequenceTimer=setInterval(()=>{
   if(!ctx||!playing)return;
   const nextIndex=(index+1)%style.chords.length;
   const next=makeChord(style.chords[nextIndex],ctx.currentTime+.05);
   fadeOutChord(current,ctx.currentTime);
   current=next;index=nextIndex;
  },12000);
  playing=true;
  btn.textContent='Ⅱ إيقاف الموسيقى';
  setStatus('الموسيقى الهادئة تعمل الآن.');
 }catch(e){
  cleanup();
  setStatus('تعذر بدء الصوت. اضغط تشغيل مرة أخرى.');
 }
}
function stop(){
 if(ctx&&master){
  try{master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(0,ctx.currentTime,.25)}catch(e){}
 }
 cleanup();
 setStatus('تم إيقاف الموسيقى.');
}
btn.addEventListener('click',()=>playing?stop():start());
range.addEventListener('input',()=>{
 out.textContent=range.value+'%';
 if(master&&ctx)master.gain.setTargetAtTime(Number(range.value)/100*.20,ctx.currentTime,.3);
});
window.addEventListener('pagehide',cleanup);
})();