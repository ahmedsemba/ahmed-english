(function(){
'use strict';
const root=()=>document.getElementById('englishCourseApp');
const data=window.EnglishCourseData;
let student=null,progress=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save=async()=>{if(student&&progress)await window.englishCourseStore.save(student.id,progress)};
const levels=()=>data.levels;
const done=id=>(progress.completedLessons||[]).includes(id);\nconst finalPassed=id=>(progress.completedLessons||[]).some(x=>String(x).startsWith('F:'+id+':'));
const lessonId=(l,i)=>'L:'+l+':'+i;
const vocabId=(l,i)=>'V:'+l+':'+i;
const dailyId=(l,i)=>'D:'+l+':'+i;
const finalId=l=>'F:'+l;
const levelIndex=id=>levels().findIndex(x=>x.id===id);
const shuffle=a=>{const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;};
const allVocab=l=>l.lessons.flatMap((x,i)=>x.words.map((w,j)=>({word:w[0],meaning:w[1],lesson:i})));
function optionsForWord(word,l){const pool=shuffle(allVocab(l).filter(x=>x.word!==word.word));return shuffle([word.meaning,...pool.slice(0,2).map(x=>x.meaning)]);}
function makeVocabQuestions(lesson,l){
 const words=shuffle(lesson.words.map(w=>({word:w[0],meaning:w[1]})));
 while(words.length<5)words.push(words[words.length%lesson.words.length]);
 return words.slice(0,5).map(w=>{const opts=optionsForWord(w,l);return {prompt:'What does “'+w.word+'” mean?',options:opts,answer:opts.indexOf(w.meaning),kind:'vocab',word:w.word}});
}
function makeGrammarQuestions(lesson,l,count){
 const rules=shuffle(l.lessons.filter(x=>x.grammar!==lesson.grammar).map(x=>x.grammar));
 const correct=lesson.grammar;
 return Array.from({length:count},(_,i)=>{
   const opts=shuffle([correct,rules[i%rules.length],rules[(i+3)%rules.length]||rules[0]]);
   return {prompt:['Choose the explanation that matches today’s grammar point.','Which rule should you use in this lesson?','Select the correct grammar reminder.','Which statement describes the target structure?','Choose the most accurate grammar rule.'][i%5],options:opts,answer:opts.indexOf(correct),kind:'grammar'};
 });
}
function questionsForLesson(lesson,l){return [...makeVocabQuestions(lesson,l),...makeGrammarQuestions(lesson,l,5)];}
function levelProgress(l){return l.lessons.filter((_,i)=>done(lessonId(l.id,i))).length;}
function render(){
 const el=root();if(!el||!progress)return;
 el.dir='ltr';el.style.direction='ltr';el.style.textAlign='left';
 if(!progress.placementCompleted){renderPlacement();return;}
 const li=Math.max(0,levelIndex(progress.level));const level=levels()[li];
 const completed=levels().reduce((n,l)=>n+levelProgress(l),0),total=180;
 el.innerHTML='<div class="ec-head"><div><b>مستواك الحالي: '+esc(level.name)+' ('+level.id+')</b><p>'+esc(level.desc)+'</p></div><strong>'+completed+' / '+total+' درس</strong></div><div class="ec-progress"><span style="width:'+completed/total*100+'%"></span></div><div class="ec-levels" id="ecLevels"></div><div id="ecLesson"></div>';
 const nav=document.getElementById('ecLevels');
 levels().forEach((l,i)=>{const unlocked=i===0||done(finalId(levels()[i-1].id));const b=document.createElement('button');b.textContent=(unlocked?'🔓 ':'🔒 ')+l.id;b.disabled=!unlocked;b.className=l.id===level.id?'active':'';b.onclick=()=>{progress.level=l.id;progress.lessonIndex=0;save().then(render)};nav.appendChild(b)});
 renderLesson(level);
}
function renderPlacement(){
 const el=root();el.innerHTML='<section class="ec-card"><h3>🎯 اختبار تحديد المستوى</h3><p>10 أسئلة لتحديد نقطة البداية. أجب عن الأسئلة كلها.</p><div id="ecPlaceQs"></div><button id="ecPlaceSubmit" class="ec-primary">اعتماد الإجابات</button><p id="ecPlaceResult" aria-live="polite"></p></section>';
 const qs=[
 ['Choose the correct greeting.',['Good morning','I fine','Thanks you'],0],['Plural of “book” is…',['bookes','books','book'],1],['She ___ a student.',['am','are','is'],2],['Yesterday I ___ to school.',['go','goes','went'],2],['There ___ two apples.',['is','are','am'],1],['Synonym of “begin” is…',['finish','start','forget'],1],['If it rains, we ___ home.',['stay','stayed','staying'],0],['This is the ___ film.',['good','better','best'],2],['By June, she ___ here for five years.',['works','will have worked','worked'],1],['Choose the correct sentence.',['I have lived here since 2020.','I live here since 2020.','I am live here.'],0]
 ].map(x=>({prompt:x[0],options:x[1],answer:x[2]}));
 renderQuestions(document.getElementById('ecPlaceQs'),qs,'place');
 document.getElementById('ecPlaceSubmit').onclick=async()=>{const score=scoreAnswers(qs,'place');if(score===null)return;const idx=score<=2?0:score<=4?1:score<=6?2:score<=8?3:score===9?4:5;progress={...(progress||{}),placementCompleted:true,placementScore:score,level:levels()[idx].id,lessonIndex:0,completedLessons:progress?.completedLessons||[],placementDate:new Date().toISOString()};await save();render()};
}
function renderQuestions(box,qs,prefix){
 box.innerHTML=qs.map((q,i)=>'<fieldset class="ec-question"><legend>'+(i+1)+'. '+esc(q.prompt)+'</legend>'+q.options.map((o,j)=>'<label><input type="radio" name="'+prefix+i+'" value="'+j+'"><span>'+esc(o)+'</span></label>').join('')+'</fieldset>').join('');
}
function scoreAnswers(qs,prefix){
 const el=root();let score=0,missing=0;
 qs.forEach((q,i)=>{const v=el.querySelector('input[name="'+prefix+i+'"]:checked');if(!v)missing++;else if(Number(v.value)===q.answer)score++});
 if(missing){const msg=el.querySelector('[data-feedback]');if(msg)msg.textContent='أجب عن كل الأسئلة أولًا. المتبقي: '+missing;return null}
 return score;
}
function renderLesson(l){
 const box=document.getElementById('ecLesson');const idx=Math.min(progress.lessonIndex||0,29);const lesson=l.lessons[idx];
 const completed=levelProgress(l);
 let html='<div class="ec-card"><div class="ec-meta">LESSON '+(idx+1)+' / 30 · '+l.id+'</div><h2>'+esc(lesson.title)+'</h2><h3>📘 كلمات اليوم</h3><div class="ec-words">'+lesson.words.map(w=>'<div class="ec-word"><b dir="ltr">'+esc(w[0])+'</b><span dir="rtl">'+esc(w[1])+'</span><button type="button" data-speak="'+esc(w[0])+'">🔊 استمع</button></div>').join('')+'</div><h4>اختبر كلماتك – 5 أسئلة</h4><div id="ecVocabQs"></div><button id="ecVocabCheck" class="ec-secondary">تصحيح اختبار الكلمات</button><p id="ecVocabFeedback" data-feedback aria-live="polite"></p><h3>💬 محادثة اليوم</h3><div class="ec-dialogue">'+lesson.dialogue.map(x=>'<p><b dir="ltr">'+esc(x[0])+'</b><small dir="rtl">'+esc(x[1])+'</small></p>').join('')+'</div><h3>🧩 قاعدة اليوم</h3><p class="ec-grammar" dir="rtl">'+esc(lesson.grammar)+'</p><h3>✍️ شرح وتطبيق</h3><p class="ec-note" dir="rtl">اقرأ القاعدة مرتين، ثم لاحظ المثال عند تطبيقها في المحادثة. حاول تكوين جملتين من عندك باستخدام التركيب، ثم انتقل إلى اختبار اليوم.</p>';
 if(done(lessonId(l.id,idx))){html+='<p class="ec-success">✅ اجتزت اختبار هذا الدرس.</p>'}else{html+='<a class="ec-test-link" href="english-course-test.html?mode=daily&level='+l.id+'&lesson='+idx+'">ابدأ اختبار اليوم (10 أسئلة) ←</a>'}
 html+='<div class="ec-lesson-nav"><button id="ecPrev" '+(idx===0?'disabled':'')+'>الدرس السابق</button><span>إنجاز المستوى: '+completed+'/30</span><button id="ecNext" '+(!done(lessonId(l.id,idx+1))&&idx<29?'disabled':'')+'>الدرس التالي</button></div>';
 if(completed===30){html+='<div class="ec-final"><h3>🎓 أنهيت دروس المستوى الثلاثين!</h3><p>أصبح الاختبار النهائي متاحًا. النجاح من 24/30 (80%).</p><a class="ec-test-link" href="english-course-test.html?mode=final&level='+l.id+'">ابدأ الاختبار النهائي للمستوى ←</a></div>'}
 box.innerHTML=html+'</div>';
 box.querySelectorAll('[data-speak]').forEach(b=>b.onclick=()=>{if('speechSynthesis'in window){const u=new SpeechSynthesisUtterance(b.dataset.speak);u.lang='en-US';u.rate=.82;speechSynthesis.cancel();speechSynthesis.speak(u)}});
 const vqs=makeVocabQuestions(lesson,l);renderQuestions(document.getElementById('ecVocabQs'),vqs,'vocab');
 document.getElementById('ecVocabCheck').onclick=()=>{const s=scoreAnswers(vqs,'vocab');if(s===null)return;document.getElementById('ecVocabFeedback').textContent='نتيجتك '+s+'/5 '+(s>=4?'ممتاز!':'راجع الكلمات وحاول مرة أخرى.');if(s>=4&&!done(vocabId(l.id,idx))){progress.completedLessons.push(vocabId(l.id,idx));save()}};
 document.getElementById('ecPrev').onclick=()=>{progress.lessonIndex=Math.max(0,idx-1);save().then(render)};
 document.getElementById('ecNext').onclick=()=>{if(idx<29&&done(lessonId(l.id,idx+1))){progress.lessonIndex=idx+1;save().then(render)}else if(idx<29&&done(lessonId(l.id,idx))){progress.lessonIndex=idx+1;save().then(render)}};
}
function testMode(){
 const p=new URLSearchParams(location.search);return {mode:p.get('mode'),level:p.get('level'),lesson:Number(p.get('lesson')||0)};
}
function renderTest(){
 const el=root(),p=testMode(),li=levelIndex(p.level);
 if(li<0){el.innerHTML='<p>بيانات الاختبار غير صحيحة.</p>';return}
 const l=levels()[li];let qs=[],heading='';
 if(p.mode==='daily'){
   if(p.lesson<0||p.lesson>29){el.innerHTML='<p>رقم الدرس غير صحيح.</p>';return}
   if(!done(lessonId(l.id,p.lesson))&&p.lesson>(progress.lessonIndex||0)){el.innerHTML='<p>أكمل الدروس بالترتيب أولًا.</p>';return}
   const lesson=l.lessons[p.lesson];qs=questionsForLesson(lesson,l);heading='اختبار اليوم: '+lesson.title;
 }else if(p.mode==='final'){
   if(levelProgress(l)!==30){el.innerHTML='<p>يجب اجتياز الدروس الثلاثين أولًا.</p><a href="english-course.html">العودة للكورس</a>';return}
   const pool=l.lessons.flatMap((lesson,i)=>questionsForLesson(lesson,l).map(q=>({...q,lessonIndex:i})));
   qs=shuffle(pool).slice(0,30);heading='الاختبار النهائي – '+l.name;
 }else{el.innerHTML='<p>نوع الاختبار غير صحيح.</p>';return}
 el.innerHTML='<div class="ec-card"><a href="english-course.html">← العودة إلى الكورس</a><div class="ec-meta">'+(p.mode==='daily'?'DAILY TEST':'LEVEL FINAL EXAM')+'</div><h2>'+esc(heading)+'</h2><p>'+(p.mode==='daily'?'10 أسئلة متنوعة. النجاح من 8/10.':'30 سؤالًا من جميع دروس المستوى. النجاح من 24/30 (80%).')+'</p><div id="ecTestQs"></div><button id="ecTestSubmit" class="ec-primary">إنهاء الاختبار وإظهار النتيجة</button><p id="ecTestFeedback" data-feedback aria-live="polite"></p><div id="ecTestResult"></div></div>';
 renderQuestions(document.getElementById('ecTestQs'),qs,'test');
 document.getElementById('ecTestSubmit').onclick=async()=>{
  const score=scoreAnswers(qs,'test');if(score===null)return;
  const pass=score>=(p.mode==='daily'?8:24);const result=document.getElementById('ecTestResult');
  if(p.mode==='daily'){
   progress.lastScore=score;
   if(pass){if(!done(lessonId(l.id,p.lesson)))progress.completedLessons.push(lessonId(l.id,p.lesson));progress.completedLessons=progress.completedLessons.filter(x=>!x.startsWith('D:'+l.id+':'+p.lesson+':'));progress.completedLessons.push(dailyId(l.id,p.lesson)+':'+score);progress.lessonIndex=Math.min(29,p.lesson+1);await save();result.innerHTML='<p class="ec-success">🎉 نتيجتك '+score+'/10 – اجتزت الدرس بنجاح!</p><a class="ec-test-link" href="english-course.html">العودة للكورس والانتقال للدرس التالي ←</a>'}
   else{await save();result.innerHTML='<p class="ec-fail">نتيجتك '+score+'/10. لم تصل إلى 80%. راجع الكلمات والقاعدة والمحادثة ثم أعد المحاولة.</p><button id="ecRetry" class="ec-secondary">إعادة الاختبار</button> <a href="english-course.html">مراجعة الدرس</a>';document.getElementById('ecRetry').onclick=()=>location.reload()}
  }else{
   progress.lastScore=score;
   if(pass){if(!finalPassed(l.id))progress.completedLessons.push(finalId(l.id)+':'+score);if(li<5){progress.level=levels()[li+1].id;progress.lessonIndex=0}await save();result.innerHTML='<p class="ec-success">🏆 نتيجتك '+score+'/30 – اجتزت المستوى بنجاح!</p><a class="ec-test-link" href="english-course.html">الانتقال إلى المستوى التالي ←</a>'}
   else{await save();result.innerHTML='<p class="ec-fail">نتيجتك '+score+'/30. تحتاج إلى 24 إجابة صحيحة على الأقل. راجع الدروس ثم أعد الاختبار.</p><button id="ecRetry" class="ec-secondary">إعادة الاختبار</button> <a href="english-course.html">مراجعة المستوى</a>';document.getElementById('ecRetry').onclick=()=>location.reload()}
  }
  document.getElementById('ecTestSubmit').disabled=true;
 };
}
window.initEnglishCourse=async function(current){
 student=current;const el=root();if(!el)return;
 el.innerHTML='<p>جارٍ تحميل تقدمك...</p>';
 try{progress=await window.englishCourseStore.load(student.id);if(!progress)progress={placementCompleted:false,completedLessons:[],lessonIndex:0};progress.completedLessons=Array.isArray(progress.completedLessons)?progress.completedLessons:[];if(testMode().mode){renderTest()}else{render()}}
 catch(e){el.innerHTML='<p class="ec-fail">تعذر تحميل التقدم. ('+esc(e.message||'')+')</p>'}
};
})();