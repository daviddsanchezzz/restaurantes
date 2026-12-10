import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Resuelve enlaces de Google Maps (incluidos los cortos) y devuelve nombre y coordenadas.
// Solo sigue redirecciones hacia dominios de Google Maps (evita SSRF).

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function isAllowed(u: URL): boolean {
  if (u.protocol !== "https:") return false;
  const h = u.hostname.toLowerCase();
  if (h === "maps.app.goo.gl") return true;
  if (h === "goo.gl") return u.pathname.startsWith("/maps");
  if (/^maps\.google\.[a-z.]+$/.test(h)) return true;
  if (/^(www\.)?google\.[a-z.]+$/.test(h)) return u.pathname.startsWith("/maps");
  return false;
}

function parse(url: URL) {
  const full = decodeURIComponent(url.href);
  let name: string | null = null;
  const place = url.pathname.match(/\/maps\/place\/([^/@]+)/);
  if (place) name = decodeURIComponent(place[1]).replace(/\+/g, " ").trim() || null;

  let lat: number | null = null;
  let lng: number | null = null;
  const m =
    full.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) ??
    full.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ??
    full.match(/[?&](?:q|ll|query|destination)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (m) {
    lat = Number(m[1]);
    lng = Number(m[2]);
    if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) lat = lng = null;
  }
  if (!name) {
    const q = url.searchParams.get("q") ?? url.searchParams.get("query");
    if (q && !/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(q)) name = q.trim() || null;
  }
  return { name, lat, lng };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  let raw: unknown;
  try {
    raw = (await req.json())?.url;
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  if (typeof raw !== "string" || raw.length > 600) return json({ error: "invalid_url" }, 400);

  let current: URL;
  try {
    current = new URL(raw.trim());
  } catch {
    return json({ error: "invalid_url" }, 400);
  }
  if (!isAllowed(current)) return json({ error: "unsupported_host" }, 400);

  try {
    for (let i = 0; i < 6; i++) {
      const res = await fetch(current.href, {
        redirect: "manual",
        signal: AbortSignal.timeout(6000),
        headers: { "User-Agent": "Mozilla/5.0 (compatible; MesaBot/1.0)", "Accept-Language": "es" },
      });
      const loc = res.headers.get("location");
      await res.body?.cancel();
      if (res.status < 300 || res.status >= 400 || !loc) break;
      let next = new URL(loc, current);
      // Página de consentimiento de Google: el destino real viene en ?continue=
      if (next.hostname === "consent.google.com") {
        const cont = next.searchParams.get("continue");
        if (!cont) break;
        try { next = new URL(cont); } catch { break; }
      }
      if (!isAllowed(next)) break;
      current = next;
    }
  } catch {
    // si falla la red, devolvemos lo que podamos sacar del enlace original
  }

  return json({ url: current.href, ...parse(current) });
});
