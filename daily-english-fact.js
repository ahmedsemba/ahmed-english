(() => {
  'use strict';
  const facts = [
    {en:'Borrow means to take something for a short time and give it back.',ar:'Borrow تعني يستعير شيئًا لفترة ثم يعيده.'},
    {en:'Advice is an uncountable noun. Say: a piece of advice.',ar:'كلمة Advice غير معدودة؛ نقول: a piece of advice.'},
    {en:'We say “good at” before a skill: She is good at English.',ar:'نستخدم good at قبل المهارة: هي جيدة في اللغة الإنجليزية.'},
    {en:'The past of “teach” is “taught”.',ar:'الماضي من Teach هو Taught.'},
    {en:'“Although” means “despite the fact that” and joins two ideas.',ar:'Although تعني بالرغم من، وتربط بين فكرتين.'},
    {en:'Use “an” before a vowel sound: an hour.',ar:'نستخدم an قبل صوت متحرك: an hour.'},
    {en:'“People” is plural, so use “are”: People are friendly.',ar:'People جمع، لذلك نستخدم معها are.'},
    {en:'The opposite of “increase” is “decrease”.',ar:'عكس Increase هو Decrease.'},
    {en:'Use “since” with a starting point: since Monday.',ar:'نستخدم Since مع نقطة بداية زمنية: منذ يوم الاثنين.'},
    {en:'“Much” is usually used with uncountable nouns.',ar:'Much تستخدم غالبًا مع الأسماء غير المعدودة.'},
    {en:'The comparative of “good” is “better”, not “gooder”.',ar:'مقارنة Good هي Better وليست Gooder.'},
    {en:'“Quiet” means هادئ, while “quite” means إلى حدٍ ما.',ar:'Quiet تعني هادئ، أما Quite فتعني إلى حد ما.'},
    {en:'Use “for” with a period of time: for two years.',ar:'نستخدم For مع مدة زمنية: لمدة عامين.'},
    {en:'The plural of “child” is “children”.',ar:'جمع Child هو Children.'},
    {en:'“Look after” means to take care of someone.',ar:'Look after تعني يعتني بشخص.'},
    {en:'We say “listen to music”, not “listen music”.',ar:'الصحيح Listen to music وليس Listen music.'},
    {en:'“Must” is followed by the infinitive without “to”.',ar:'يأتي بعد Must الفعل في المصدر دون To.'},
    {en:'The opposite of “early” is “late”.',ar:'عكس Early هو Late.'},
    {en:'“News” looks plural but takes a singular verb: The news is good.',ar:'News رغم شكلها، تعامل كمفرد: The news is good.'},
    {en:'Use “ How often” to ask about frequency.',ar:'نستخدم How often للسؤال عن عدد مرات حدوث شيء.'},
    {en:'“Could” is the past form of “can” and can make polite requests.',ar:'Could ماضي Can، وتستخدم أيضًا في الطلب المهذب.'},
    {en:'A person who writes books is an author.',ar:'الشخص الذي يكتب الكتب يسمى Author.'},
    {en:'“There is” is used with singular nouns; “There are” with plural nouns.',ar:'There is للمفرد وThere are للجمع.'},
    {en:'The past of “buy” is “bought”.',ar:'الماضي من Buy هو Bought.'},
    {en:'“During” is followed by a noun: during the lesson.',ar:'يأتي بعد During اسم: during the lesson.'},
    {en:'“Because” gives a reason; “so” gives a result.',ar:'Because تذكر السبب، وSo تذكر النتيجة.'},
    {en:'Use “fewer” with countable nouns and “less” with uncountable nouns.',ar:'Fewer مع المعدود وLess مع غير المعدود.'},
    {en:'“Between” is commonly used for two; “among” for a group.',ar:'Between غالبًا لاثنين، وAmong لمجموعة.'},
    {en:'The adjective from “danger” is “dangerous”.',ar:'الصفة من Danger هي Dangerous.'},
    {en:'“Would like” is a polite way to say “want”.',ar:'Would like طريقة مهذبة للتعبير عن الرغبة.'}
  ];
  const node=document.getElementById('dailyEnglishFactText');
  if(!node)return;
  const arabicNode=document.getElementById('dailyEnglishFactArabic');
  const dateNode=document.getElementById('dailyEnglishFactDate');
  const now=new Date();
  const start=new Date(now.getFullYear(),0,0);
  const day=Math.floor((now-start)/86400000);
  const factIndex=(day-1)%facts.length;
  const fact=facts[factIndex];
  const example=[["Can I borrow your pen, please?","هل يمكنني استعارة قلمك من فضلك؟"],["The teacher gave us a piece of advice.","أعطانا المعلم نصيحة."],["My sister is good at drawing.","أختي ماهرة في الرسم."],["My father taught me to swim.","علّمني أبي السباحة."],["Although it was cold, we went out.","بالرغم من أن الجو كان باردًا، خرجنا."],["I waited for an hour.","انتظرت لمدة ساعة."],["People are waiting outside.","الناس ينتظرون في الخارج."],["Prices increase every year.","تزداد الأسعار كل عام."],["I have lived here since 2020.","أعيش هنا منذ عام 2020."],["How much water do you drink?","كمية الماء التي تشربها؟"],["This book is better than that one.","هذا الكتاب أفضل من ذاك."],["The room is quiet.","الغرفة هادئة."],["We studied for two hours.","ذاكرنا لمدة ساعتين."],["The children are playing in the garden.","الأطفال يلعبون في الحديقة."],["I look after my little brother.","أعتني بأخي الصغير."],["I listen to music every evening.","أستمع إلى الموسيقى كل مساء."],["You must do your homework.","يجب أن تؤدي واجبك."],["Don't be late for school.","لا تتأخر عن المدرسة."],["The news is interesting today.","الأخبار مثيرة للاهتمام اليوم."],["How often do you play football?","كم مرة تلعب كرة القدم؟"],["Could you open the window, please?","هل يمكنك فتح النافذة من فضلك؟"],["My uncle is an author.","عمي مؤلف."],["There are three books on the desk.","هناك ثلاثة كتب على المكتب."],["She bought a new bag yesterday.","اشترت حقيبة جديدة أمس."],["We talked during the lesson.","تحدثنا أثناء الحصة."],["I stayed home because it was raining.","بقيت في المنزل لأن المطر كان يهطل."],["There are fewer cars on this street.","هناك سيارات أقل في هذا الشارع."],["The secret is between you and me.","السر بيني وبينك."],["This is a dangerous road.","هذا طريق خطير."],["I would like a glass of water.","أود كوبًا من الماء."]][factIndex];
  node.textContent=fact.en;
  if(arabicNode)arabicNode.textContent=fact.ar;
  const exampleNode=document.getElementById('dailyEnglishFactExample');
  const exampleArabicNode=document.getElementById('dailyEnglishFactExampleArabic');
  if(exampleNode)exampleNode.textContent=example[0];
  if(exampleArabicNode)exampleArabicNode.textContent=example[1];
  if(dateNode)dateNode.textContent=now.toLocaleDateString('ar-EG',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
})();