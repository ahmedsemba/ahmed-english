(() => {
  const body = document.body;
  const kind = body.dataset.market;
  const config = {
    poultry: {file:"poultry-market-prices.json",title:"بورصة الدواجن اليوم",source:"https://www.elmorshdledwagn.com/prices/l2"},
    fish: {file:"fish-market-prices.json",title:"بورصة الأسماك اليوم",source:"https://www.vet-pen.com/fish_market"}
  }[kind];
  if (!config) return;
  const table = document.getElementById("animalRows");
  const update = document.getElementById("animalUpdate");
  const summary = document.getElementById("animalSummary");
  const count = document.getElementById("animalCount");
  const search = document.getElementById("animalSearch");
  const warning = document.getElementById("animalWarning");
  let data = null;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const n = value => Number(value).toLocaleString("ar-EG",{maximumFractionDigits:2});
  const date = value => {
    if (!value) return "غير متاح";
    const d = new Date(value + (String(value).length===10 ? "T12:00:00" : ""));
    return Number.isNaN(d.getTime()) ? value : new Intl.DateTimeFormat("ar-EG",{dateStyle:"long",timeZone:"Africa/Cairo"}).format(d);
  };
  function render(){
    if(!data) return;
    const q=search.value.trim().toLocaleLowerCase("ar");
    const items=(data.items||[]).filter(x=>String(x.name||"").toLocaleLowerCase("ar").includes(q));
    count.textContent="عدد الأصناف المعروضة: "+items.length+" من "+(data.items||[]).length;
    if(!items.length){table.innerHTML='<tr><td colspan="4" class="animal-state">لا توجد أصناف مطابقة لبحثك.</td></tr>';return;}
    table.innerHTML=items.map(item=>{
      let low="—",high="—",single="—";
      if(item.price!=null) single=n(item.price)+" جنيه";
      else if(item.min_price!=null || item.max_price!=null){
        low=item.min_price==null?"—":n(item.min_price);
        high=item.max_price==null?"—":n(item.max_price);
      }
      const range=(low==="—"&&high==="—")?"—":(low+" – "+high+" جنيه");
      const price=kind==="poultry" ? (single!=="—"?single:range) : range;
      const note=item.note?'<div class="animal-small-note">'+esc(item.note)+'</div>':"";
      const indicator=item.indicator?esc(item.indicator):"";
      return '<tr><td>'+esc(item.name)+'</td><td><span class="animal-price">'+price+'</span>'+note+'</td><td>'+indicator+'</td><td>'+(item.price_date?date(item.price_date):(kind==="poultry"?date(data.data_date):"—"))+'</td></tr>';
    }).join("");
  }
  fetch(config.file+"?v="+Date.now(),{cache:"no-store"})
    .then(r=>{if(!r.ok)throw new Error("load failed");return r.json();})
    .then(json=>{
      data=json;
      update.textContent="فحص المصدر: "+date(data.checked_date)+" | تاريخ الأسعار: "+date(data.data_date);
      summary.textContent=kind==="poultry"
        ?"الأسعار كما نشرها مصدر بورصة الدواجن، وتشمل سعر السوق أو نطاق أعلى وأقل سعر حسب الصنف."
        :"الأسعار كما وردت في جدول بورصة الأسماك. تاريخ كل صنف موضح في الجدول عند توفره.";
      if(kind==="fish" && data.data_date && data.data_date < new Date().toISOString().slice(0,10)){
        warning.classList.add("is-visible");
        warning.textContent="تنبيه: آخر تاريخ مسجل لبيانات الأسعار في واجهة المصدر هو "+date(data.data_date)+"، رغم أن الصفحة تعرض تاريخ اليوم. نعرض تاريخ البيانات كما ورد في السجل دون تغييره.";
      }
      render();
    })
    .catch(()=>{
      update.textContent="تعذر تحميل الأسعار";
      table.innerHTML='<tr><td colspan="4" class="animal-state">لم نتمكن من تحميل الأسعار الآن. يرجى المحاولة لاحقًا.</td></tr>';
    });
  search.addEventListener("input",render);
})();