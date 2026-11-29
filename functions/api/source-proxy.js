const SOURCES = {
  gold: "https://golden-circle.net/ar/prices",
  currency: "https://www.banquemisr.com/ar-EG/CAPITAL-MARKETS/Exchange-Rates-and-Currencies",
  prayer: "https://www.esa.gov.eg/praytimes.aspx"
};

export async function onRequest(context) {
  const requestUrl = new URL(context.request.url);
  const source = requestUrl.searchParams.get("source");
  if (!Object.prototype.hasOwnProperty.call(SOURCES, source)) {
    return new Response(JSON.stringify({ error: "مصدر غير معروف" }), {
      status: 400, headers: { "content-type": "application/json; charset=utf-8" }
    });
  }
  try {
    const upstream = await fetch(SOURCES[source], {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AhmedEnglishPlatform/1.0)",
        "Accept": "text/html,application/xhtml+xml"
      },
      cf: { cacheTtl: 300, cacheEverything: true }
    });
    if (!upstream.ok) throw new Error("تعذر الوصول إلى المصدر");
    const html = await upstream.text();
    return new Response(html, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=300",
        "access-control-allow-origin": "*",
        "x-content-source": source
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "تعذر جلب البيانات من المصدر حاليًا" }), {
      status: 502,
      headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" }
    });
  }
}
