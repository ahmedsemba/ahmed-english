(function () {
  'use strict';
  const app = () => document.getElementById('englishCourseApp');
  const placement = [
    {q:'Choose the correct greeting:',o:['Good morning','Good night you','I fine','Thanks you'],a:0},
    {q:'What is the plural of “book”?',o:['bookes','books','bookies','book'],a:1},
    {q:'She ___ a student.',o:['am','are','is','be'],a:2},
    {q:'Yesterday, I ___ to school.',o:['go','goes','went','going'],a:2},
    {q:'There ___ two apples on the table.',o:['is','are','am','be'],a:1},
    {q:'Choose the synonym of “begin”.',o:['finish','start','close','forget'],a:1},
    {q:'If it rains, we ___ at home.',o:['stay','stayed yesterday','staying','stays'],a:0},
    {q:'This is the ___ film I have ever seen.',o:['good','better','best','well'],a:2},
    {q:'By next June, she ___ here for five years.',o:['works','will have worked','worked','is work'],a:1},
    {q:'Which sentence is grammatically correct?',o:['I have lived here since 2020.','I live here since 2020.','I am live here from 2020.','I lived here since 2020.'],a:0}
  ];
  const levels = [
    {id:'A0',name:'التمهيدي – من الصفر',desc:'الحروف والتحيات والكلمات والجمل البسيطة',lessons:[
      {title:'التعارف والتحيات',words:[['Hello','مرحبًا'],['Good morning','صباح الخير'],['Name','اسم'],['Thank you','شكرًا']],dialogue:[['A: Hello!','أ: مرحبًا!'],['B: Hi! What is your name?','ب: أهلًا! ما اسمك؟'],['A: My name is Ali.','أ: اسمي علي.'],['B: Nice to meet you.','ب: سعيد بمقابلتك.']],grammar:'نستخدم I am مع I: I am Ali. ويمكن اختصارها إلى I’m Ali. ونستخدم My name is للتعريف بالاسم.',qs:[['I ___ Ahmed.',['am','is','are'],0],['“Hello” means…',['وداعًا','مرحبًا','من فضلك'],1],['My ___ is Sara.',['name','names','named'],0],['Choose the correct phrase.',['I is happy','I am happy','I are happy'],1],['“Thank you” means…',['شكرًا','صباح الخير','آسف'],0],['___ to meet you.',['Nice','Name','Night'],0]]},
      {title:'الأشياء والأرقام',words:[['One','واحد'],['Two','اثنان'],['Book','كتاب'],['Pen','قلم']],dialogue:[['A: What is this?','أ: ما هذا؟'],['B: It is a book.','ب: إنه كتاب.'],['A: Is it your pen?','أ: هل هذا قلمك؟'],['B: Yes, it is.','ب: نعم.']],grammar:'نستخدم a قبل الاسم المفرد الذي يبدأ بصوت ساكن: a book / a pen. ونستخدم an قبل الصوت المتحرك: an apple.',qs:[['This is ___ pen.',['a','an','are'],0],['“Three” means…',['اثنان','ثلاثة','أربعة'],1],['It is ___ apple.',['a','an','am'],1],['What ___ this?',['are','am','is'],2],['“Book” means…',['قلم','كتاب','حقيبة'],1],['اختر الجمع الصحيح: one book, two…',['book','books','bookes'],1]]}
    ]},
    {id:'A1',name:'المبتدئ',desc:'الجمل اليومية والمضارع والماضي البسيط',lessons:[
      {title:'روتيني اليومي',words:[['Wake up','يستيقظ'],['Breakfast','الإفطار'],['Usually','عادةً'],['Always','دائمًا']],dialogue:[['A: What time do you wake up?','أ: متى تستيقظ؟'],['B: I wake up at seven.','ب: أستيقظ في السابعة.'],['A: Do you have breakfast?','أ: هل تتناول الإفطار؟'],['B: Yes, every day.','ب: نعم، كل يوم.']],grammar:'في المضارع البسيط نضيف s للفعل مع he / she / it: She works. ونستخدم do / does في السؤال.',qs:[['He ___ to school every day.',['go','goes','going'],1],['___ you like tea?',['Do','Does','Are'],0],['She ___ breakfast at 8.',['have','has','having'],1],['“Usually” means…',['أبدًا','عادةً','غدًا'],1],['They ___ football on Fridays.',['plays','play','playing'],1],['Does he ___ English?',['speaks','speak','speaking'],1]]},
      {title:'ماذا فعلت أمس؟',words:[['Yesterday','أمس'],['Visited','زار'],['Watched','شاهد'],['Bought','اشترى']],dialogue:[['A: What did you do yesterday?','أ: ماذا فعلت أمس؟'],['B: I visited my uncle.','ب: زرت عمي.'],['A: Did you enjoy it?','أ: هل استمتعت؟'],['B: Yes, it was great.','ب: نعم، كان رائعًا.']],grammar:'الماضي البسيط: نضيف غالبًا ed للفعل المنتظم (watch → watched). وبعد did نستخدم المصدر: Did you go?',qs:[['Yesterday, I ___ TV.',['watch','watched','watches'],1],['Did you ___ your friend?',['visited','visiting','visit'],2],['“Bought” is the past of…',['buy','bring','build'],0],['We ___ to the park last week.',['go','went','goes'],1],['She didn’t ___ late.',['arrived','arrive','arriving'],1],['“Yesterday” means…',['غدًا','اليوم','أمس'],2]]}
    ]},
    {id:'A2',name:'ما قبل المتوسط',desc:'المقارنة والمستقبل والخبرات',lessons:[
      {title:'المقارنة بين الأشياء',words:[['Cheaper','أرخص'],['Expensive','غالي'],['Than','من (للمقارنة)'],['Crowded','مزدحم']],dialogue:[['A: Is the bus cheaper than a taxi?','أ: هل الحافلة أرخص من التاكسي؟'],['B: Yes, it is much cheaper.','ب: نعم، أرخص بكثير.']],grammar:'للمقارنة مع الصفات القصيرة نضيف er: small → smaller. ومع الصفات الطويلة نستخدم more: more expensive.',qs:[['A car is ___ than a bike.',['fast','faster','fastest'],1],['This bag is more ___ than that one.',['cheap','cheaper','expensive'],2],['“Crowded” means…',['هادئ','مزدحم','فارغ'],1],['My room is ___ than yours.',['big','bigger','biggest'],1],['Use “more” with…',['beautiful','tall','small'],0],['A train is usually ___ than a bus.',['faster','fastest','more fast'],0]]},
      {title:'الخطط المستقبلية',words:[['Tomorrow','غدًا'],['Plan','خطة'],['Perhaps','ربما'],['Travel','يسافر']],dialogue:[['A: What are you going to do tomorrow?','أ: ماذا ستفعل غدًا؟'],['B: I am going to visit my cousin.','ب: سأزور ابن عمي.']],grammar:'نستخدم be going to للخطط: I am going to study. ونستخدم will للتوقع أو القرار السريع.',qs:[['I ___ going to study tonight.',['am','is','are'],0],['She is going to ___ tomorrow.',['travels','travel','traveling'],1],['“Tomorrow” means…',['أمس','غدًا','أحيانًا'],1],['They ___ visit us next week.',['is','are going to','am'],1],['We use “will” for…',['الماضي فقط','التوقعات والقرارات','الجمع فقط'],1],['He ___ going to play.',['are','am','is'],2]]}
    ]},
    {id:'B1',name:'المتوسط',desc:'الأزمنة المركبة والشرط والرأي',lessons:[
      {title:'الخبرات والتجارب',words:[['Experience','خبرة / تجربة'],['Already','بالفعل'],['Yet','حتى الآن'],['Ever','من قبل']],dialogue:[['A: Have you ever visited Luxor?','أ: هل زرت الأقصر من قبل؟'],['B: Yes, I have. I went there last year.','ب: نعم. ذهبت إلى هناك العام الماضي.']],grammar:'المضارع التام: have / has + التصريف الثالث. نستخدمه للخبرات أو الأحداث المرتبطة بالحاضر.',qs:[['I have ___ my homework.',['finish','finished','finishing'],1],['Has she ___ the news?',['hear','heard','hears'],1],['“Ever” is used to ask about…',['الخبرات','الوقت فقط','المستقبل'],0],['They have lived here ___ 2021.',['for','since','ago'],1],['He hasn’t arrived ___.',['already','yet','ever'],1],['She ___ visited Cairo twice.',['have','has','having'],1]]},
      {title:'التعبير عن الرأي',words:[['Opinion','رأي'],['Agree','يوافق'],['Although','على الرغم من'],['However','ومع ذلك']],dialogue:[['A: I think reading is useful.','أ: أعتقد أن القراءة مفيدة.'],['B: I agree because it teaches us new things.','ب: أتفق لأنها تعلمنا أشياء جديدة.']],grammar:'لإبداء الرأي نقول: I think / In my opinion. نستخدم although لربط فكرتين متعارضتين داخل الجملة.',qs:[['In my ___, exercise is important.',['opinion','agree','although'],0],['I agree ___ you.',['to','with','at'],1],['___ it was late, we continued.',['Although','Because of','So'],0],['“However” means…',['لذلك','ومع ذلك','لأن'],1],['I think ___ learning English is useful.',['that','than','then'],0],['Choose the correct phrase.',['I am agree','I agree','I agreeing'],1]]}
    ]},
    {id:'B2',name:'فوق المتوسط',desc:'المبني للمجهول والجمل الموصولة واللغة الدقيقة',lessons:[
      {title:'المبني للمجهول',words:[['Invent','يخترع'],['Discover','يكتشف'],['Was built','بُني'],['By','بواسطة']],dialogue:[['A: Who built this bridge?','أ: من بنى هذا الجسر؟'],['B: It was built in 1990.','ب: بُني عام 1990.']],grammar:'المبني للمجهول يركز على الحدث: المفعول + be + التصريف الثالث. مثال: The bridge was built in 1990.',qs:[['The phone ___ in China.',['makes','is made','made'],1],['English ___ in many countries.',['is spoken','speaks','spoke'],0],['The window was ___ yesterday.',['break','broke','broken'],2],['“Invent” means…',['يخترع','يشرح','يصلح'],0],['The letters ___ sent every day.',['is','are','was'],1],['The cake was made ___ my mother.',['by','for','at'],0]]},
      {title:'الجمل الموصولة',words:[['Who','الذي (للعاقل)'],['Which','الذي (لغير العاقل)'],['Whose','الذي يملك'],['Where','حيث']],dialogue:[['A: Who is the man who called you?','أ: من الرجل الذي اتصل بك؟'],['B: He is the teacher who helped me.','ب: إنه المعلم الذي ساعدني.']],grammar:'نستخدم who للعاقل، which لغير العاقل، whose للملكية، وwhere للمكان.',qs:[['The woman ___ lives here is a doctor.',['which','who','where'],1],['This is the book ___ I bought.',['who','whose','which'],2],['That is the school ___ I studied.',['where','who','whose'],0],['The boy ___ father is a pilot is my friend.',['who','whose','which'],1],['Use “who” for…',['الأماكن','الأشخاص','الأشياء'],1],['The car, ___ is red, is mine.',['which','who','where'],0]]}
    ]},
    {id:'C1',name:'المتقدم',desc:'التعبير المتقدم والدقة والأسلوب الأكاديمي',lessons:[
      {title:'التعبير الدقيق',words:[['Nevertheless','ومع ذلك'],['Consequently','وبالتالي'],['Significant','ملحوظ / مهم'],['Tend to','يميل إلى']],dialogue:[['A: The results were unexpected.','أ: كانت النتائج غير متوقعة.'],['B: Nevertheless, they provide significant evidence.','ب: ومع ذلك، فهي تقدم دليلًا مهمًا.']],grammar:'اربط الأفكار بوضوح: nevertheless للتعارض، consequently للنتيجة، whereas للمقارنة بين فكرتين.',qs:[['The plan was risky; ___, it succeeded.',['nevertheless','because','unless'],0],['The change had a ___ impact.',['significance','significant','significantly'],1],['He was ill; ___, he stayed home.',['consequently','whereas','although'],0],['“Tend to” means…',['يميل إلى','يرفض','ينتهي من'],0],['___ the first option is cheaper, the second is safer.',['Whereas','Consequently','Therefore'],0],['Choose the formal connector for contrast.',['Nevertheless','And then','Like'],0]]},
      {title:'الأسلوب الرسمي',words:[['Furthermore','علاوة على ذلك'],['Require','يتطلب'],['Approach','نهج / طريقة'],['Evidence','دليل']],dialogue:[['A: What is your approach to this issue?','أ: ما نهجك تجاه هذه القضية؟'],['B: I consider the evidence before reaching a conclusion.','ب: أدرس الأدلة قبل الوصول إلى استنتاج.']],grammar:'في الكتابة الرسمية تجنب الاختصارات العامية، واستخدم روابط منطقية مثل furthermore وtherefore، مع جمل واضحة ومترابطة.',qs:[['The project requires further ___.',['investigate','investigation','investigating'],1],['___, the data supports our conclusion.',['Furthermore','Despite','Unless'],0],['We need reliable ___.',['evidence','evident','evidently'],0],['“Approach” can mean…',['طريقة','نتيجة','خطأ'],0],['Choose the most formal phrase.',['Kids need help','Children require support','Kids gotta get help'],1],['The evidence ___ the claim.',['supports','supporting','support'],0]]}
    ]}
  ];
  let student=null, progress=null, currentQuestions=[];
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const save=async()=>{ if(student&&progress&&window.englishCourseStore) await window.englishCourseStore.save(student.id,progress); };
  const shuffle=a=>{const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;};
  function render(){
    const root=app(); if(!root||!progress)return;
    root.setAttribute('dir','ltr'); root.style.direction='ltr'; root.style.textAlign='left';
    if(!progress.placementCompleted){renderPlacement();return;}
    const li=levels.findIndex(x=>x.id===progress.level);
    const level=levels[Math.max(0,li)];
    const completed=(progress.completedLessons||[]).length;
    const total=levels.reduce((n,l)=>n+l.lessons.length,0);
    root.innerHTML='<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>مستواك الحالي: '+esc(level.name)+' ('+level.id+')</b><div style="font-size:12px;color:var(--text-muted)">'+esc(level.desc)+'</div></div><b style="color:var(--accent-teal-light)">'+completed+' / '+total+' درس</b></div><div style="height:9px;background:var(--bg-body);border-radius:20px;margin:12px 0;overflow:hidden"><div style="height:100%;width:'+(completed/total*100)+'%;background:var(--accent-teal);border-radius:20px"></div></div><div id="courseLevels" style="display:flex;gap:6px;flex-wrap:wrap;margin:12px 0"></div><div id="courseLesson"></div>';
    const nav=document.getElementById('courseLevels');
    levels.forEach((l,i)=>{
      const unlocked=i<=li;
      const b=document.createElement('button'); b.type='button'; b.textContent=(unlocked?'🔓 ':'🔒 ')+l.id;
      b.disabled=!unlocked;b.style.cssText='padding:7px 10px;border-radius:9px;border:1px solid var(--border-color);background:'+(l.id===level.id?'var(--accent-teal)':'var(--bg-surface-alt)')+';color:var(--text-main);font-weight:800';
      b.onclick=()=>{progress.level=l.id;progress.lessonIndex=0;save().then(render);};nav.appendChild(b);
    });
    renderLesson();
  }
  function renderPlacement(){
    const root=app();
    root.setAttribute('dir','ltr'); root.style.direction='ltr'; root.style.textAlign='left';
    root.innerHTML='<div style="background:var(--bg-surface-alt);padding:14px;border-radius:12px"><h4 style="margin:0 0 6px">🎯 اختبار تحديد المستوى</h4><p style="font-size:13px;color:var(--text-muted)">10 أسئلة قصيرة في الكلمات والقواعد. اختر إجابة واحدة لكل سؤال. النتيجة تحدد نقطة البداية، ويمكنك تطوير مستواك بالتدريب.</p><div id="placementQuestions"></div><button id="placementSubmit" type="button" style="width:100%;margin-top:12px">اعتماد الإجابات ومعرفة مستواي</button><div id="placementResult" aria-live="polite"></div></div>';
    const box=document.getElementById('placementQuestions');
    placement.forEach((q,i)=>{
      const field=document.createElement('fieldset');field.dir='ltr';field.style.cssText='border:1px solid var(--border-color);border-radius:10px;margin:10px 0;padding:12px;text-align:left;direction:ltr';
      field.innerHTML='<legend dir="ltr" style="font-weight:800;text-align:left;padding:0 5px">'+(i+1)+'. '+esc(q.q)+'</legend>'+q.o.map((o,j)=>'<label dir="ltr" style="display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:9px;width:100%;box-sizing:border-box;padding:8px 6px;margin:2px 0;text-align:left;direction:ltr;cursor:pointer"><input type="radio" name="place'+i+'" value="'+j+'" style="display:inline-block;position:static;float:none;flex:0 0 auto;width:17px;height:17px;margin:0;vertical-align:middle"><span style="display:inline-block;direction:ltr;text-align:left;line-height:1.5">'+esc(o)+'</span></label>').join('');
      box.appendChild(field);
    });
    document.getElementById('placementSubmit').onclick=async()=>{
      let score=0,answered=0;
      placement.forEach((q,i)=>{const v=root.querySelector('input[name="place'+i+'"]:checked');if(v){answered++;if(Number(v.value)===q.a)score++;}});
      if(answered!==10){document.getElementById('placementResult').innerHTML='<p style="color:#f59e0b">أجب عن الأسئلة العشرة أولًا. المتبقي: '+(10-answered)+'</p>';return;}
      const index=score<=2?0:score<=4?1:score<=6?2:score<=8?3:score===9?4:5;
      progress={...(progress||{}),placementCompleted:true,placementScore:score,level:levels[index].id,lessonIndex:0,completedLessons:[],placementDate:new Date().toISOString()};
      await save();
      document.getElementById('placementResult').innerHTML='<p style="color:var(--accent-teal-light);font-weight:800">نتيجتك '+score+'/10 — مستواك المبدئي: '+esc(levels[index].name)+'. جاري فتح أول درس...</p>';
      setTimeout(render,650);
    };
  }
  function renderLesson(){
    const box=document.getElementById('courseLesson'); if(!box)return;
    box.setAttribute('dir','ltr'); box.style.direction='ltr'; box.style.textAlign='left';
    const li=levels.findIndex(x=>x.id===progress.level), level=levels[li];
    const idx=Math.min(progress.lessonIndex||0,level.lessons.length-1), lesson=level.lessons[idx];
    const key=level.id+'-'+idx;
    if((progress.completedLessons||[]).includes(key)){
      box.innerHTML='<p style="color:var(--accent-teal-light);font-weight:800">✅ أكملت هذا الدرس.</p><button id="nextCourseLesson" type="button">الدرس التالي ←</button>';
      document.getElementById('nextCourseLesson').onclick=nextLesson;return;
    }
    const day=new Date(); const seed=day.getFullYear()*400+day.getMonth()*32+day.getDate()+idx*7+li*13;
    const qs=lesson.qs.slice().sort((a,b)=>((a[0].length*seed)%17)-((b[0].length*seed)%17)).slice(0,4);
    currentQuestions=qs;
    box.innerHTML='<div style="padding:13px;border:1px solid var(--border-color);border-radius:12px;margin-top:12px"><div style="font-size:11px;color:var(--accent-teal-light);font-weight:900">LESSON '+(idx+1)+' / '+level.id+'</div><h3 style="margin:5px 0 12px">'+esc(lesson.title)+'</h3><h4>📘 كلمات اليوم</h4><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:7px">'+lesson.words.map(w=>'<div dir="ltr" style="padding:9px;border-radius:9px;background:var(--bg-surface-alt);text-align:left"><b dir="ltr" style="display:block;text-align:left">'+esc(w[0])+'</b><div dir="rtl" style="font-size:13px;color:var(--text-muted);text-align:right">'+esc(w[1])+'</div><button type="button" class="courseSpeak" data-word="'+esc(w[0])+'" style="padding:3px 8px;margin-top:5px">🔊 استمع</button></div>').join('')+'</div><h4>💬 محادثة</h4><div style="background:var(--bg-surface-alt);padding:10px;border-radius:9px">'+lesson.dialogue.map(line=>'<p style="margin:6px 0;text-align:left;direction:ltr"><span dir="ltr">'+esc(line[0])+'</span><br><small dir="rtl" style="display:block;text-align:right;color:var(--text-muted)">'+esc(line[1])+'</small></p>').join('')+'</div><h4>🧩 قاعدة اليوم</h4><p dir="rtl" style="direction:rtl;text-align:right;line-height:1.9;background:var(--bg-surface-alt);padding:10px;border-radius:9px">'+esc(lesson.grammar)+'</p><h4>✍️ اختبر نفسك</h4><p style="font-size:12px;color:var(--text-muted)">الأسئلة تتغير في ترتيبها يوميًا. تحتاج إلى 3 إجابات صحيحة من 4 لاجتياز الدرس.</p><div id="coursePractice"></div><button id="courseCheck" type="button" style="width:100%;margin-top:12px">صحّح إجاباتي</button><div id="courseFeedback" aria-live="polite"></div></div>';
    box.querySelectorAll('.courseSpeak').forEach(btn=>btn.onclick=()=>{if('speechSynthesis'in window){const u=new SpeechSynthesisUtterance(btn.dataset.word);u.lang='en-US';u.rate=.82;speechSynthesis.cancel();speechSynthesis.speak(u);}});
    const practice=document.getElementById('coursePractice');
    qs.forEach((q,i)=>{const f=document.createElement('fieldset');f.style.cssText='border:1px solid var(--border-color);border-radius:9px;margin:9px 0;padding:9px';f.innerHTML='<legend><b>'+(i+1)+'. '+esc(q[0])+'</b></legend>'+q[1].map((o,j)=>'<label style="display:block;padding:5px"><input type="radio" name="cq'+i+'" value="'+j+'"> '+esc(o)+'</label>').join('');practice.appendChild(f);});
    document.getElementById('courseCheck').onclick=async()=>{
      let score=0,answered=0;qs.forEach((q,i)=>{const v=box.querySelector('input[name="cq'+i+'"]:checked');if(v){answered++;if(Number(v.value)===q[2])score++;}});
      const fb=document.getElementById('courseFeedback');
      if(answered!==4){fb.innerHTML='<p style="color:#f59e0b">أجب عن الأسئلة الأربعة أولًا.</p>';return;}
      if(score>=3){
        progress.completedLessons=progress.completedLessons||[];if(!progress.completedLessons.includes(key))progress.completedLessons.push(key);
        progress.lastScore=score;progress.lessonIndex=idx;
        await save();
        fb.innerHTML='<p style="color:var(--accent-teal-light);font-weight:900">ممتاز! '+score+'/4 — اجتزت الدرس بنجاح 🎉</p><button id="courseNext" type="button">متابعة الكورس ←</button>';
        document.getElementById('courseNext').onclick=nextLesson;
      }else{
        progress.lastScore=score;await save();
        fb.innerHTML='<p style="color:#f59e0b;font-weight:800">نتيجتك '+score+'/4. تحتاج إلى 3 إجابات صحيحة. راجع الشرح وحاول مرة أخرى.</p><button id="courseRetry" type="button">إعادة المحاولة</button>';
        document.getElementById('courseRetry').onclick=renderLesson;
      }
    };
  }
  async function nextLesson(){
    const li=levels.findIndex(x=>x.id===progress.level),level=levels[li],idx=progress.lessonIndex||0;
    if(idx+1<level.lessons.length){progress.lessonIndex=idx+1;await save();render();return;}
    if(li+1<levels.length){progress.level=levels[li+1].id;progress.lessonIndex=0;await save();render();return;}
    const box=document.getElementById('courseLesson');if(box)box.innerHTML='<h3>🏆 أكملت جميع مستويات الكورس!</h3><p>أحسنت. لقد أنهيت المسار التعليمي كاملًا.</p>';
  }
  window.initEnglishCourse=async function(current){
    student=current;const root=app();if(!root)return;
    root.innerHTML='<p style="text-align:center;color:var(--text-muted)">جاري تحميل تقدمك...</p>';
    try{
      progress=await window.englishCourseStore.load(student.id);
      if(!progress)progress={placementCompleted:false,completedLessons:[],lessonIndex:0};
      render();
    }catch(e){
      root.innerHTML='<p style="color:#f59e0b">تعذر تحميل أو حفظ تقدم الكورس. تأكد من اتصال الإنترنت، ثم حدّث الصفحة. ('+esc(e.message||'')+')</p>';
    }
  };
})();