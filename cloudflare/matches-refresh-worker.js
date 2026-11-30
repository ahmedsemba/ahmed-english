/**
 * Manual refresh endpoint for Ahmed English match center.
 *
 * Deploy as a SEPARATE Cloudflare Worker. Do not replace voice-worker.js.
 * Required Worker secret: GITHUB_TOKEN (fine-grained PAT with Actions: Read and write).
 */
const ALLOWED_ORIGIN = "https://ahmedsemba.github.io";
const OWNER = "ahmedsemba";
const REPO = "ahmed-english";
const WORKFLOW = "update-matches.yml";
const BRANCH = "main";

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) return new Response("Forbidden", { status: 403 });

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(origin) });
    }
    if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405, origin);
    if (!env.GITHUB_TOKEN) return json({ ok: false, error: "Worker secret GITHUB_TOKEN is missing" }, 500, origin);

    try {
      const response = await fetch(
        `https://api.github.com/repos/${OWNER}/${REPO}/actions/workflows/${WORKFLOW}/dispatches`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "AhmedEnglish-Matches-Refresh",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ref: BRANCH }),
        }
      );
      if (response.status !== 204) {
        const detail = await response.text();
        return json({ ok: false, error: "GitHub rejected the workflow dispatch", detail: detail.slice(0, 300) }, 502, origin);
      }
      return json({ ok: true, queued: true, message: "Match update workflow queued" }, 202, origin);
    } catch (error) {
      return json({ ok: false, error: "Could not contact GitHub" }, 502, origin);
    }
  },
};
