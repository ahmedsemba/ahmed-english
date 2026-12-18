// Cloudflare Pages Function: proxy place autocomplete requests to Photon.
// Keeping the upstream request server-side avoids browser CORS/network restrictions.
export async function onRequest(context) {
  const requestUrl = new URL(context.request.url);
  if (context.request.method !== "GET") {
    return new Response(JSON.stringify({ error: "طريقة الطلب غير مدعومة" }), {
      status: 405,
      headers: { "content-type": "application/json; charset=utf-8", "allow": "GET" }
    });
  }

  const query = (requestUrl.searchParams.get("q") || "").trim();
  if (query.length < 3 || query.length > 120) {
    return new Response(JSON.stringify({ features: [] }), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  }

  const latValue = Number(requestUrl.searchParams.get("lat") || "30.23");
  const lonValue = Number(requestUrl.searchParams.get("lon") || "31.47");
  const lat = Number.isFinite(latValue) && latValue >= -90 && latValue <= 90 ? latValue : 30.23;
  const lon = Number.isFinite(lonValue) && lonValue >= -180 && lonValue <= 180 ? lonValue : 31.47;

  const upstreamUrl = new URL("https://photon.komoot.io/api/");
  upstreamUrl.searchParams.set("q", query);
  upstreamUrl.searchParams.set("lat", String(lat));
  upstreamUrl.searchParams.set("lon", String(lon));
  upstreamUrl.searchParams.set("limit", "8");
  upstreamUrl.searchParams.set("lang", "ar");

  try {
    const upstream = await fetch(upstreamUrl.toString(), {
      headers: {
        "Accept": "application/json",
        "User-Agent": "AhmedEnglishPlatform/1.0 (place search)"
      },
      cf: { cacheTtl: 45, cacheEverything: true }
    });
    if (!upstream.ok) throw new Error("Photon returned " + upstream.status);
    const data = await upstream.json();
    if (!data || !Array.isArray(data.features)) throw new Error("Invalid place-search response");

    return new Response(JSON.stringify({ features: data.features }), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=30",
        "access-control-allow-origin": "*",
        "x-content-source": "Photon / OpenStreetMap"
      }
    });
  } catch (_) {
    return new Response(JSON.stringify({ error: "تعذر الوصول إلى خدمة اقتراحات الأماكن الآن" }), {
      status: 502,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "access-control-allow-origin": "*"
      }
    });
  }
}
