(() => {
  const grid = document.getElementById("obourGrid");
  const update = document.getElementById("obourUpdate");
  const count = document.getElementById("obourCount");
  const search = document.getElementById("obourSearch");
  const tabs = [...document.querySelectorAll(".obour-tab")];
  let data = null;
  let activeKind = "vegetables";

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[ch]));
  const number = value => Number(value).toLocaleString("ar-EG", {maximumFractionDigits:2});
  const formatDate = value => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || "غير متاح";
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle:"full", timeStyle:"short", timeZone:"Africa/Cairo"
    }).format(date);
  };

  function render() {
    if (!data) return;
    const query = search.value.trim().toLocaleLowerCase("ar");
    const items = (data[activeKind] || []).filter(item =>
      String(item.name || "").toLocaleLowerCase("ar").includes(query)
    );
    count.textContent = `عدد الأصناف المعروضة: ${items.length} من ${(data[activeKind] || []).length}`;
    if (!items.length) {
      grid.innerHTML = '<p class="obour-state">لا توجد أصناف مطابقة لبحثك.</p>';
      return;
    }
    grid.innerHTML = items.map(item => {
      const price = item.max_price == null
        ? `ابتداءً من ${number(item.min_price)} ج`
        : `${number(item.min_price)} – ${number(item.max_price)} ج`;
      const unit = item.unit ? ` / ${escapeHtml(item.unit)}` : "";
      const packageText = item.package ? `العبوة: ${escapeHtml(item.package)}` : "";
      const chart = item.chart_url
        ? `<a class="obour-chart" href="${escapeHtml(item.chart_url)}" target="_blank" rel="noopener noreferrer">عرض منحنى السعر ↗</a>`
        : "";
      return `<article class="obour-item">
        <h2>${escapeHtml(item.name)}</h2>
        <div class="obour-price">${price}</div>
        <div class="obour-unit">جنيه مصري${unit}</div>
        ${packageText ? `<div class="obour-package">${packageText}</div>` : ""}
        ${chart}
      </article>`;
    }).join("");
  }

  tabs.forEach(tab => tab.addEventListener("click", () => {
    activeKind = tab.dataset.kind;
    tabs.forEach(button => {
      const selected = button === tab;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    render();
  }));
  search.addEventListener("input", render);

  fetch("obour-market-prices.json?v=" + Date.now(), {cache:"no-store"})
    .then(response => {
      if (!response.ok) throw new Error("تعذر تحميل ملف الأسعار");
      return response.json();
    })
    .then(json => {
      data = json;
      update.textContent = "آخر تحديث للأسعار: " + formatDate(data.updated_at);
      render();
    })
    .catch(() => {
      update.textContent = "تعذر تحميل آخر الأسعار";
      grid.innerHTML = '<p class="obour-state">لم نتمكن من تحميل الأسعار الآن. يرجى المحاولة لاحقًا.</p>';
    });
})();