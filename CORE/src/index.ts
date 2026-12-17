import { dashboard } from "./ui";

interface Env {
  DB?: D1Database;
  OWNER_EMAILS?: string;
  ENVIRONMENT?: string;
  CF_ACCESS_AUD?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  APP_REGISTRY_JSON?: string;
}
interface AppRecord {
  slug: string; name: string; url: string; provider?: string;
  repository?: string; criticality?: "low" | "medium" | "high" | "critical";
}
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});
const corsHeaders = { "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" };

async function verifiedOwner(request: Request, env: Env): Promise<string | null> {
  const jwt = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!jwt || !env.CF_ACCESS_AUD || !env.CF_ACCESS_TEAM_DOMAIN) return null;
  try {
    const { jwtVerify, createRemoteJWKSet } = await import("jose");
    const issuer = `https://${env.CF_ACCESS_TEAM_DOMAIN}`;
    const jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    const { payload } = await jwtVerify(jwt, jwks, { issuer, audience: env.CF_ACCESS_AUD });
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    const owners = (env.OWNER_EMAILS || "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean);
    return email && owners.includes(email) ? email : null;
  } catch { return null; }
}
function registry(env: Env): AppRecord[] {
  try {
    const parsed = JSON.parse(env.APP_REGISTRY_JSON || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((a: any) => a && typeof a.slug === "string" && typeof a.name === "string" && typeof a.url === "string" && /^https:\/\//i.test(a.url));
  } catch { return []; }
}
async function audit(env: Env, actor: string, action: string, type: string, id: string | null, outcome = "success") {
  if (!env.DB) return;
  await env.DB.prepare("INSERT INTO audit_events (id, actor_email, action, resource_type, resource_id, outcome, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), actor, action, type, id, outcome, new Date().toISOString()).run();
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (url.pathname === "/" || url.pathname === "/index.html") return new Response(dashboard, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...corsHeaders } });
    if (url.pathname === "/healthz") return json({ service: "CALIBREX CORE", status: "ok", environment: env.ENVIRONMENT || "unset", timestamp: new Date().toISOString() });
    const owner = await verifiedOwner(request, env);
    if (!owner) return json({ error: "Access denied. Valid Cloudflare Access owner identity required." }, 401);
    if (request.method !== "GET") return json({ error: "Read-only foundation. Mutating operations are disabled." }, 405);
    if (url.pathname === "/api/overview") {
      const apps = registry(env);
      await audit(env, owner, "view_overview", "fleet", null);
      const recent = env.DB ? await env.DB.prepare("SELECT app_slug, status, http_status, latency_ms, observed_at FROM health_observations ORDER BY observed_at DESC LIMIT 20").all() : { results: [] };
      const events = env.DB ? await env.DB.prepare("SELECT id, action, resource_type, resource_id, outcome, created_at FROM audit_events ORDER BY created_at DESC LIMIT 12").all() : { results: [] };
      return json({
        product: "CALIBREX CORE", environment: env.ENVIRONMENT || "unset",
        mode: "READ ONLY", owner,
        apps: apps.map(a => ({ ...a, status: "NOT MONITORED", status_source: "No synthetic probe connector configured" })),
        counts: { registered_apps: apps.length, monitored_apps: 0, active_integrations: 0, open_incidents: 0 },
        integrations: ["Cloudflare","GitHub","Render","AI providers","Billing","Product tenant APIs"].map(name => ({ name, status: "NOT CONNECTED" })),
        recent_health: recent.results, recent_audit: events.results,
        generated_at: new Date().toISOString()
      });
    }
    if (url.pathname === "/api/apps") return json({ apps: registry(env), mode: "READ ONLY" });
    if (url.pathname === "/api/integrations") return json({ integrations: ["Cloudflare","GitHub","Render","AI providers","Billing","Product tenant APIs"].map(name => ({ name, status: "NOT CONNECTED", last_sync: null })) });
    return json({ error: "Not found" }, 404);
  }
};
