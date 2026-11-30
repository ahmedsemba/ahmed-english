(() => {
'use strict';
const phrases=[
'سبحان الله وبحمده',
'اللهم صل وسلم وبارك على سيدنا محمد وآله وصحبه أجمعين',
'أستغفر الله',
'الحمد لله',
'سبحان الله وبحمده سبحان الله العظيم',
'لا حول ولا قوة إلا بالله'
];
const storageKey='ahmedPlatformTasbeehCounts';
const select=document.getElementById('dhikrSelect');
const phrase=document.getElementById('currentDhikr');
const countEl=document.getElementById('tasbeehCount');
const remaining=document.getElementById('remainingCount');
const countBtn=document.getElementById('countBtn');
const resetBtn=document.getElementById('resetBtn');
if(!select||!countEl)return;
let counts={};
try{counts=JSON.parse(localStorage.getItem(storageKey)||'{}')||{};}catch(_){counts={};}
function current(){return Math.min(100000,Math.max(0,Number(counts[select.value])||0));}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(counts));}catch(_){}}
function render(){const n=current();phrase.textContent=phrases[Number(select.value)]||phrases[0];countEl.textContent=n.toLocaleString('en-US');remaining.textContent='متبقي '+(100000-n).toLocaleString('en-US');countBtn.disabled=n>=100000;countBtn.textContent=n>=100000?'اكتمل العد إلى 100,000':'سَبِّحْ  ＋';}
select.addEventListener('change',render);
countBtn.addEventListener('click',()=>{const n=current();if(n<100000){counts[select.value]=n+1;save();render();}});
resetBtn.addEventListener('click',()=>{if(!confirm('هل تريد إعادة عداد هذا الذكر إلى الصفر؟'))return;counts[select.value]=0;save();render();});
render();
})();