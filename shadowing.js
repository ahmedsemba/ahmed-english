(() => {
'use strict';
const challenges = [
{g:'primary',level:'A1',title:'At the School Gate',intro:'Two friends meet before the school day.',lines:['Good morning, Adam! Are you ready for school?','Yes, I am. I have my books and my lunch.','Great! Let us go inside together.']},
{g:'primary',level:'A1',title:'The Lost Pencil',intro:'A student asks a classmate for help.',lines:['Excuse me, can I borrow your pencil?','Of course. Here you are.','Thank you. I will give it back after class.']},
{g:'primary',level:'A1',title:'A Sunny Afternoon',intro:'A brother and sister make a simple plan.',lines:['It is a beautiful day. Shall we go to the park?','That sounds great. I will bring my football.','And I will bring some water.']},
{g:'primary',level:'A1',title:'At the Bookshop',intro:'A child chooses a new book.',lines:['Can you help me find a story about animals?','Of course. This book is very popular.','Thank you. I think I will enjoy it.']},
{g:'primary',level:'A2',title:'The School Project',intro:'Friends prepare a class project.',lines:['Have you finished the pictures for our project?','Yes, and I have written the titles too.','Perfect. Let us put everything together.']},
{g:'primary',level:'A2',title:'A Kind Neighbour',intro:'A child offers help to a neighbour.',lines:['Good afternoon, Mrs Green. Do you need any help?','That is very kind of you. Please carry this bag.','No problem. I am happy to help.']},
{g:'primary',level:'A2',title:'Planning the Weekend',intro:'Two friends discuss their weekend.',lines:['What are you going to do this weekend?','I am going to visit my grandparents.','Have a lovely time. Tell them I said hello.']},
{g:'primary',level:'A2',title:'The Healthy Lunch',intro:'Classmates talk about food choices.',lines:['Your lunch looks delicious. What is in your sandwich?','Cheese, tomatoes, and fresh lettuce.','That sounds healthy. I will try it tomorrow.']},
{g:'prep',level:'A2',title:'The New Student',intro:'A student welcomes a new classmate.',lines:['Hi, I do not think we have met before. I am Salma.','Nice to meet you, Salma. I am Lina. I joined this class today.','Welcome! I can show you around during the break.']},
{g:'prep',level:'A2',title:'A Small Problem',intro:'Friends solve a problem before a lesson.',lines:['I cannot open the presentation on my tablet.','Try sending the file to your email first.','Good idea. That should solve the problem.']},
{g:'prep',level:'B1',title:'The Science Fair',intro:'Students discuss their science fair idea.',lines:['We need an idea that is useful and easy to explain.','What about a model that shows how solar energy works?','Excellent. We can prepare a short demonstration for visitors.']},
{g:'prep',level:'B1',title:'Learning from Mistakes',intro:'A teacher encourages a student.',lines:['I made several mistakes in my speaking activity.','Mistakes are a normal part of learning a language.','You are right. I will practise and try again tomorrow.']},
{g:'prep',level:'B1',title:'A Busy Day',intro:'Two friends organise their afternoon.',lines:['I have homework, football practice, and a reading task today.','You could make a simple timetable and start with the shortest task.','That is a good plan. It will help me use my time wisely.']},
{g:'prep',level:'B1',title:'Protecting the Environment',intro:'Classmates plan a school campaign.',lines:['Our school should use less plastic every day.','We could put recycling boxes near the classrooms.','Let us ask our teachers to help us organise the campaign.']},
{g:'prep',level:'B1',title:'The Helpful App',intro:'Friends discuss a useful learning tool.',lines:['I found an app that helps me organise new English words.','Does it remind you to review them regularly?','Yes, and that makes remembering vocabulary much easier.']},
{g:'prep',level:'B1',title:'A Memorable Visit',intro:'A student describes a museum visit.',lines:['The museum visit was more interesting than I expected.','Which part did you enjoy the most?','I loved the interactive displays because I could learn by trying things myself.']}
];
const $=id=>document.getElementById(id);
const grade=$('shadowGrade'), result=$('shadowResult'), status=$('shadowStatus'), record=$('shadowRecord');
let current,recognition=null,isRecording=false;
const dayNumber=()=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return Math.floor(Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day))/86400000);};
function selectChallenge(){
 const list=challenges.filter(x=>x.g===grade.value), item=list[dayNumber()%list.length]; current=item;
 $('shadowDate').textContent='تحدّي يوم '+new Intl.DateTimeFormat('ar-EG',{dateStyle:'full',timeZone:'Africa/Cairo'}).format(new Date());
 $('shadowTitle').textContent=item.title;$('shadowLevel').textContent=item.level;$('shadowIntro').textContent=item.intro;
 $('shadowLines').replaceChildren(...item.lines.map(line=>{const p=document.createElement('div');p.className='shadowing-line';p.textContent=line;return p;}));
 result.hidden=true;status.textContent='اضغط على زر التسجيل بعد الاستماع.';
}
function speak(){
 if(!('speechSynthesis'in window)){status.textContent='تشغيل الصوت غير مدعوم في هذا المتصفح.';return;}
 speechSynthesis.cancel();let i=0;
 const next=()=>{if(i>=current.lines.length)return;const u=new SpeechSynthesisUtterance(current.lines[i++]);u.lang='en-US';u.rate=.82;u.onend=()=>setTimeout(next,350);speechSynthesis.speak(u);};next();
}
function norm(s){return s.toLowerCase().replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim().split(' ').filter(Boolean);}
function score(expected,heard){
 const a=norm(expected),b=norm(heard),dp=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
 for(let i=0;i<=a.length;i++)dp[i][0]=i;for(let j=0;j<=b.length;j++)dp[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
 return Math.max(0,Math.round((1-dp[a.length][b.length]/Math.max(a.length,b.length,1))*100));
}
function startRecognition(){
 if(isRecording && recognition){recognition.stop();return;}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){status.textContent='المتصفح لا يدعم التعرف على الكلام. جرّب Google Chrome على الهاتف.';return;}
 if(!navigator.mediaDevices && !location.protocol.includes('https')){status.textContent='يلزم فتح الصفحة عبر اتصال آمن HTTPS.';return;}
 window.speechSynthesis?.cancel();recognition=new SR();recognition.lang='en-US';recognition.continuous=true;recognition.interimResults=true;
 let heard='';
 recognition.onstart=()=>{isRecording=true;record.disabled=false;record.textContent='⏹ إيقاف التسجيل وإنهاء التقييم';status.textContent='تحدث الآن وقلّد الحوار بالترتيب.';};
 recognition.onresult=e=>{heard='';for(let i=0;i<e.results.length;i++)heard+=e.results[i][0].transcript+' ';};
 recognition.onerror=e=>{status.textContent=e.error==='not-allowed'?'لم يتم السماح باستخدام الميكروفون. اسمح للمتصفح باستخدامه ثم حاول مرة أخرى.':'تعذر التقاط الصوت: '+e.error;};
 recognition.onend=()=>{
 isRecording=false;record.disabled=false;record.textContent='🎙️ أعد المحاولة';
 if(!heard.trim()){status.textContent='لم نلتقط كلامًا واضحًا. حاول في مكان هادئ وتأكد من الميكروفون.';return;}
 const expected=current.lines.join(' '),pct=score(expected,heard);
 result.hidden=false;result.replaceChildren();
 const heading=document.createElement('h3');heading.textContent='نتيجة المحاولة التقريبية';
 const value=document.createElement('div');value.className='shadowing-score';value.textContent=pct+'%';
 const detail=document.createElement('p');detail.textContent=pct>=85?'ممتاز! استمر في التدريب.':pct>=60?'محاولة جيدة. أعد الاستماع وركّز على الكلمات المختلفة.':'لا بأس، استمع مرة أخرى وجرّب ببطء.';
 const heardTitle=document.createElement('strong');heardTitle.textContent='الكلام الذي التقطه المتصفح:';
 const transcript=document.createElement('p');transcript.className='shadowing-heard';transcript.textContent=heard;
 result.append(heading,value,detail,heardTitle,transcript);status.textContent='انتهت المحاولة. يمكنك إعادة التسجيل.';
 };
 try{recognition.start();}catch(e){isRecording=false;record.disabled=false;record.textContent='🎙️ ابدأ التسجيل والتقييم';status.textContent='تعذر بدء التسجيل. انتظر لحظة ثم حاول مرة أخرى.';}
}
grade.addEventListener('change',selectChallenge);$('shadowPlay').addEventListener('click',speak);$('shadowStop').addEventListener('click',()=>speechSynthesis?.cancel());record.addEventListener('click',startRecognition);
selectChallenge();
})();