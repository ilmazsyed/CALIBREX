interface D1Result<T=Record<string,unknown>> { results:T[]; success?:boolean; meta?:Record<string,unknown>; }
interface D1PreparedStatement {
 bind(...values:unknown[]):D1PreparedStatement;
 all<T=Record<string,unknown>>():Promise<D1Result<T>>;
 first<T=Record<string,unknown>>(columnName?:string):Promise<T|null>;
 run<T=Record<string,unknown>>():Promise<D1Result<T>>;
}
interface D1Database { prepare(query:string):D1PreparedStatement; }
interface ScheduledController { cron:string; scheduledTime:number; }
interface ExecutionContext { waitUntil(promise:Promise<unknown>):void; passThroughOnException():void; }
import { dashboard } from "./ui";
import { createSession, readSession, verifyPassword, verifyTotp } from "./auth";
import { createSession, readSession, verifyPassword, verifyTotp } from "./auth";

interface Env {
  DB?: D1Database; OWNER_EMAILS?: string; ENVIRONMENT?: string; CORE_OWNER_PASSWORD_HASH?: string; CORE_TOTP_SECRET?: string; CORE_SESSION_SECRET?: string;
  APP_REGISTRY_JSON?: string; CF_ACCOUNT_ID?: string; CF_API_TOKEN?: string; GITHUB_TOKEN?: string;
}
interface AppRecord { slug:string; name:string; url:string; provider?:string; repository?:string; criticality?:string; deployment_status?:string; external_service_id?:string; deployment_type?:string; deployment_plan?:string; deployment_region?:string; health_check_path?:string; deployment_branch?:string; last_deploy_status?:string; last_deploy_at?:string; last_deploy_id?:string; }
const providers=["Cloudflare","GitHub","Render","AI providers","Billing","Product tenant APIs"];
async function cloudflareWorkers(env:Env){if(!env.CF_ACCOUNT_ID||!env.CF_API_TOKEN)return {connected:false,reason:"Cloudflare analytics credentials not configured",workers:[]};const end=new Date(),start=new Date(end.getTime()-24*60*60*1000);const query="query CoreWorkers($accountTag: string!, $start: Time!, $end: Time!) { viewer { accounts(filter: { accountTag: $accountTag }) { workersInvocationsAdaptive(limit: 100, filter: { datetime_geq: $start, datetime_leq: $end }) { dimensions { scriptName } sum { requests errors } quantiles { cpuTimeP50 cpuTimeP99 } } } } }";try{const res=await fetch("https://api.cloudflare.com/client/v4/graphql",{method:"POST",headers:{"authorization":"Bearer "+env.CF_API_TOKEN,"content-type":"application/json"},body:JSON.stringify({query,variables:{accountTag:env.CF_ACCOUNT_ID,start:start.toISOString(),end:end.toISOString()}}),signal:AbortSignal.timeout(12000)});if(!res.ok)return {connected:false,reason:"Cloudflare API returned HTTP "+res.status,workers:[]};const payload:any=await res.json();if(payload.errors?.length)return {connected:false,reason:"Cloudflare analytics query unavailable for this account or token scope",workers:[]};const rows=payload.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive||[];return {connected:true,period:"24h",workers:rows.map((x:any)=>({script:x.dimensions?.scriptName,requests:x.sum?.requests??0,errors:x.sum?.errors??0,cpu_p50:x.quantiles?.cpuTimeP50??null,cpu_p99:x.quantiles?.cpuTimeP99??null}))};}catch{return {connected:false,reason:"Cloudflare analytics request failed or timed out",workers:[]};}}
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
const headers={"x-content-type-options":"nosniff","referrer-policy":"no-referrer","content-security-policy":"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"};
const iso=()=>new Date().toISOString();
async function verifiedOwner(req:Request,env:Env):Promise<string|null>{
 if(!env.SESSION_SECRET||!env.OWNER_EMAILS)return null;
 const allowed=(env.OWNER_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean)[0]||"";
 return readSession(req.headers.get("Cookie"),env.SESSION_SECRET,allowed);
}
function configuredApps(env:Env):AppRecord[]{try{const a=JSON.parse(env.APP_REGISTRY_JSON||"[]");return Array.isArray(a)?a.filter(x=>x&&/^[a-z0-9-]{2,60}$/.test(x.slug)&&typeof x.name==="string"&&safeUrl(x.url)):[];}catch{return[];}}
function safeUrl(raw:string):boolean{try{const u=new URL(raw);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hostname.includes(":")&&!/^\\d{1,3}(?:\\.\\d{1,3}){3}$/.test(u.hostname)&&!/^(localhost|.*\.localhost|.*\.local|127\.|10\.|192\.168\.|169\.254\.|0\.)/i.test(u.hostname)&&!/^172\.(1[6-9]|2[0-9]|3[01])\./.test(u.hostname);}catch{return false;}}
async function getApps(env:Env):Promise<AppRecord[]>{if(env.DB){const r=await env.DB.prepare("SELECT slug,name,url,provider,repository,criticality,deployment_status,external_service_id,deployment_type,deployment_plan,deployment_region,health_check_path,deployment_branch,last_deploy_status,last_deploy_at,last_deploy_id FROM app_registry WHERE enabled=1 ORDER BY name").all<AppRecord>();if(r.results.length)return r.results;}return configuredApps(env);}
async function audit(env:Env,actor:string,action:string,type:string,id:string|null,outcome="success"){if(env.DB)await env.DB.prepare("INSERT INTO audit_events(id,actor_email,action,resource_type,resource_id,outcome,created_at) VALUES(?,?,?,?,?,?,?)").bind(crypto.randomUUID(),actor,action,type,id,outcome,iso()).run();}
async function body(req:Request){try{return await req.json() as Record<string,unknown>}catch{return null}}
function validText(v:unknown,max=160):v is string{return typeof v==="string"&&v.trim().length>0&&v.length<=max;}
async function githubWorkflows(env:Env,apps:AppRecord[]){if(!env.GITHUB_TOKEN)return {connected:false,reason:"GitHub read token not configured",repositories:[]};const repos=apps.map(a=>({slug:a.slug,repo:a.repository})).filter(x=>typeof x.repo==="string"&&/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/.test(x.repo!));const out=[];for(const item of repos){const parts=new URL(item.repo!).pathname.split("/").filter(Boolean);if(parts.length!==2)continue;try{const r=await fetch(`https://api.github.com/repos/${parts[0]}/${parts[1]}/actions/runs?per_page=1`,{headers:{authorization:"Bearer "+env.GITHUB_TOKEN,accept:"application/vnd.github+json","x-github-api-version":"2022-11-28"},signal:AbortSignal.timeout(10000)});if(!r.ok){out.push({slug:item.slug,status:"UNAVAILABLE",reason:"GitHub API HTTP "+r.status});continue;}const data:any=await r.json();const run=data.workflow_runs?.[0];out.push({slug:item.slug,status:run?.status||"NO RUNS",conclusion:run?.conclusion||null,branch:run?.head_branch||null,created_at:run?.created_at||null,url:run?.html_url||null});}catch{out.push({slug:item.slug,status:"ERROR",reason:"GitHub request failed"});}}return {connected:true,repositories:out};}
async function probeApps(env:Env){if(!env.DB)return;await env.DB.prepare("DELETE FROM health_observations WHERE observed_at < datetime('now', '-90 days')").run();const apps=await getApps(env);for(const app of apps){if(app.deployment_status==="suspended")continue;const start=Date.now();let status="down",httpStatus:number|null=null;const target=new URL(app.health_check_path||"/",app.url).toString();try{const response=await fetch(target,{method:"GET",redirect:"manual",signal:AbortSignal.timeout(8000),headers:{"user-agent":"Calibrex-Core-Monitor/1.0"}});httpStatus=response.status;status=response.status>=200&&response.status<400&&(Date.now()-start)<5000?"up":"degraded";}catch{status="down";}const now=iso();await env.DB.prepare("INSERT INTO health_observations(id,app_slug,status,http_status,latency_ms,observed_at,source) VALUES(?,?,?,?,?,?,?)").bind(crypto.randomUUID(),app.slug,status,httpStatus,Date.now()-start,now,"CORE scheduled HTTPS probe").run();const last=await env.DB.prepare("SELECT status FROM health_observations WHERE app_slug=? ORDER BY observed_at DESC LIMIT 2").bind(app.slug).all<{status:string}>();const bad=last.results.length===2&&last.results.every(x=>x.status!=="up");const open=await env.DB.prepare("SELECT id FROM incidents WHERE app_slug=? AND status='open' AND summary LIKE 'CORE monitor:%' LIMIT 1").bind(app.slug).first<{id:string}>();if(bad&&!open){const severity=app.criticality==="critical"||app.criticality==="high"?"high":"medium";await env.DB.prepare("INSERT INTO incidents(id,title,severity,status,app_slug,summary,created_at) VALUES(?,?,?,'open',?,?,?)").bind(crypto.randomUUID(),`Availability alert: ${app.name}`,severity,app.slug,`CORE monitor: two consecutive non-healthy public HTTPS probes. Latest status: ${status}; HTTP: ${httpStatus??"no response"}; latency: ${Date.now()-start}ms. Investigate provider and application health.`,now).run();}if(status==="up"&&open){await env.DB.prepare("UPDATE incidents SET status='resolved',resolved_at=? WHERE id=?").bind(now,open.id).run();}}}
async function list(env:Env,sql:string){if(!env.DB)return[];const r=await env.DB.prepare(sql).all();return r.results;}
export default {
 async fetch(req:Request,env:Env):Promise<Response>{
  const u=new URL(req.url);
  if(u.pathname==="/healthz")return json({service:"CALIBREX CORE",status:"ok",environment:env.ENVIRONMENT||"unset",timestamp:iso()});
  if(u.pathname==="/api/auth/login"&&req.method==="POST"){
   if(req.headers.get("Origin")!==u.origin)return json({error:"Invalid request origin."},403);
   if(!env.DB||!env.CORE_OWNER_PASSWORD_HASH||!env.CORE_TOTP_SECRET||!env.CORE_SESSION_SECRET||!env.OWNER_EMAILS)return json({error:"Owner authentication is not configured."},503);
   const recent=await env.DB.prepare("SELECT COUNT(*) AS n FROM auth_attempts WHERE attempted_at>strftime('%Y-%m-%dT%H:%M:%fZ','now','-15 minutes') AND success=0").first<{n:number}>();
   if((recent?.n||0)>=8)return json({error:"Too many login attempts. Try again in 15 minutes."},429);
   const b=await body(req);const email=typeof b?.email==="string"?b.email.trim().toLowerCase():"";const password=typeof b?.password==="string"?b.password:"";const code=typeof b?.code==="string"?b.code:"";
   const allowed=(env.OWNER_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
   const emailOk=allowed.includes(email);const passOk=await verifyPassword(password,env.CORE_OWNER_PASSWORD_HASH);const step=await verifyTotp(code,env.CORE_TOTP_SECRET);
   if(!emailOk||!passOk||step<0){await env.DB.prepare("INSERT INTO auth_attempts(attempted_at,success) VALUES(?,0)").bind(iso()).run();return json({error:"Invalid owner credentials or authenticator code."},401);}
   const used=await env.DB.prepare("UPDATE auth_state SET last_totp_step=? WHERE id='owner' AND last_totp_step<?").bind(step,step).run();
   if(Number((used.meta as any)?.changes||0)!==1){await env.DB.prepare("INSERT INTO auth_attempts(attempted_at,success) VALUES(?,0)").bind(iso()).run();return json({error:"Authenticator code already used. Wait for the next code."},401);}
   await env.DB.prepare("INSERT INTO auth_attempts(attempted_at,success) VALUES(?,1)").bind(iso()).run();await audit(env,email,"owner_login","session",null);
   const token=await createSession(email,env.CORE_SESSION_SECRET);
   return new Response(JSON.stringify({ok:true,email}),{headers:{"content-type":"application/json","cache-control":"no-store","set-cookie":"core_session="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800"}});
  }
  if(u.pathname==="/api/auth/logout"&&req.method==="POST"){
   if(req.headers.get("Origin")!==u.origin)return json({error:"Invalid request origin."},403);
   return new Response(JSON.stringify({ok:true}),{headers:{"content-type":"application/json","cache-control":"no-store","set-cookie":"core_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"}});
  }
  if(u.pathname==="/api/auth/login"&&req.method==="POST"){
   const origin=req.headers.get("Origin");if(!origin||origin!==u.origin)return json({error:"Same-origin login required."},403);
   if(!env.DB||!env.OWNER_EMAILS||!env.OWNER_PASSWORD_HASH||!env.OWNER_TOTP_SECRET||!env.SESSION_SECRET)return json({error:"Owner authentication is not configured."},503);
   const b=await body(req);if(!b||!validText(b.email,254)||!validText(b.password,256)||!validText(b.code,6))return json({error:"Email, password and six-digit authenticator code are required."},400);
   const email=String(b.email).trim().toLowerCase(),allowed=(env.OWNER_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
   const recent=await env.DB.prepare("SELECT COUNT(*) AS n FROM auth_attempts WHERE attempted_at > datetime('now','-15 minutes')").first<{n:number}>();
   if(Number(recent?.n||0)>=10)return json({error:"Too many sign-in attempts. Try again in 15 minutes."},429);
   const passwordOk=email===allowed[0]&&await verifyPassword(String(b.password),env.OWNER_PASSWORD_HASH);
   const step=passwordOk?await verifyTotp(String(b.code),env.OWNER_TOTP_SECRET):-1;
   const previous=await env.DB.prepare("SELECT last_totp_step FROM auth_state WHERE id='owner'").first<{last_totp_step:number}>();
   const success=passwordOk&&step>Number(previous?.last_totp_step||0);
   await env.DB.prepare("INSERT INTO auth_attempts(attempted_at,success) VALUES(?,?)").bind(iso(),success?1:0).run();
   if(!success)return json({error:"Invalid owner credentials or authenticator code."},401);
   await env.DB.prepare("UPDATE auth_state SET last_totp_step=? WHERE id='owner'").bind(step).run();
   const token=await createSession(email,env.SESSION_SECRET);
   await audit(env,email,"owner_login","session",null);
   return new Response(JSON.stringify({ok:true,email}),{status:200,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","set-cookie":"core_session="+token+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800"}});
  }
  if(u.pathname==="/api/auth/logout"&&req.method==="POST"){
   const origin=req.headers.get("Origin");if(!origin||origin!==u.origin)return json({error:"Same-origin logout required."},403);
   return new Response(JSON.stringify({ok:true}),{status:200,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","set-cookie":"core_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"}});
  }
  const owner=await verifiedOwner(req,env);if(!owner)return json({error:"Owner access required."},401);
  if(u.pathname==="/"||u.pathname==="/index.html")return new Response(dashboard,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store",...headers}});
  if(!env.DB)return json({error:"CORE database is not configured. Bind a dedicated D1 database and apply migrations."},503);
  if(req.method==="POST"||req.method==="PUT"||req.method==="DELETE"){
   const origin=req.headers.get("Origin");if(origin&&origin!==u.origin)return json({error:"Cross-origin request blocked."},403);
   if(req.method!=="POST")return json({error:"Only explicit create operations are enabled in this release."},405);
   const b=await body(req);if(!b)return json({error:"Invalid JSON body."},400);
   try{
    if(u.pathname==="/api/apps"){
     if(!validText(b.slug,60)||!/^[a-z0-9-]+$/.test(b.slug)||!validText(b.name)||!validText(b.url,500)||!safeUrl(b.url)||(b.health_check_path!==undefined&&(!validText(b.health_check_path,200)||!b.health_check_path.startsWith("/")||b.health_check_path.startsWith("//"))))return json({error:"Provide a slug, name, public HTTPS URL and optional relative health path."},400);
     await env.DB.prepare("INSERT INTO app_registry(slug,name,url,provider,repository,criticality,enabled,created_at,health_check_path) VALUES(?,?,?,?,?,?,1,?,?)").bind(b.slug,b.name,b.url,validText(b.provider)?b.provider:null,validText(b.repository,500)?b.repository:null,["low","medium","high","critical"].includes(String(b.criticality))?b.criticality:"medium",iso(),validText(b.health_check_path,200)?b.health_check_path:null).run();
     await audit(env,owner,"register_app","app",String(b.slug));return json({ok:true,slug:b.slug},201);
    }
    if(u.pathname==="/api/organisations"){
     if(!validText(b.name))return json({error:"Organisation name required."},400);const id=crypto.randomUUID();
     await env.DB.prepare("INSERT INTO organisations(id,name,external_ref,status,created_at) VALUES(?,?,?,'active',?)").bind(id,b.name,validText(b.external_ref)?b.external_ref:null,iso()).run();await audit(env,owner,"create_organisation","organisation",id);return json({ok:true,id},201);
    }
    if(u.pathname==="/api/customers"){
     if(!validText(b.name)||!validText(b.organisation_id,80))return json({error:"Customer name and organisation_id required."},400);const id=crypto.randomUUID();
     await env.DB.prepare("INSERT INTO customers(id,organisation_id,name,email,status,created_at) VALUES(?,?,?,?,'active',?)").bind(id,b.organisation_id,b.name,validText(b.email,254)?b.email:null,iso()).run();await audit(env,owner,"create_customer","customer",id);return json({ok:true,id},201);
    }
    if(u.pathname==="/api/members"){
     if(!validText(b.organisation_id,80)||!validText(b.app_slug,60)||!validText(b.email,254))return json({error:"Organisation, app and member email required."},400);const id=crypto.randomUUID();
     await env.DB.prepare("INSERT INTO memberships(id,organisation_id,app_slug,customer_id,email,role,status,created_at) VALUES(?,?,?,?,?,?,'active',?)").bind(id,b.organisation_id,b.app_slug,validText(b.customer_id,80)?b.customer_id:null,b.email,validText(b.role,40)?b.role:"member",iso()).run();await audit(env,owner,"add_member","membership",id);return json({ok:true,id},201);
    }
    if(u.pathname==="/api/costs"){
     if(!validText(b.provider)||!validText(b.category)||typeof b.amount!=="number"||!Number.isFinite(b.amount)||b.amount<0||!validText(b.period_start,40)||!validText(b.period_end,40))return json({error:"Provider, category, non-negative amount and period required."},400);const id=crypto.randomUUID();
     await env.DB.prepare("INSERT INTO cost_entries(id,provider,category,app_slug,organisation_id,amount,currency,period_start,period_end,source,is_estimate,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,b.provider,b.category,validText(b.app_slug,60)?b.app_slug:null,validText(b.organisation_id,80)?b.organisation_id:null,b.amount,validText(b.currency,3)?b.currency:"INR",b.period_start,b.period_end,validText(b.source)?b.source:"manual owner entry",b.is_estimate===false?0:1,iso()).run();await audit(env,owner,"record_cost","cost_entry",id);return json({ok:true,id},201);
    }
    if(u.pathname==="/api/incidents"){
     if(!validText(b.title)||!["low","medium","high","critical"].includes(String(b.severity)))return json({error:"Incident title and severity required."},400);const id=crypto.randomUUID();
     await env.DB.prepare("INSERT INTO incidents(id,title,severity,status,app_slug,summary,created_at) VALUES(?,?,?,'open',?,?,?)").bind(id,b.title,b.severity,validText(b.app_slug,60)?b.app_slug:null,validText(b.summary,2000)?b.summary:null,iso()).run();await audit(env,owner,"create_incident","incident",id);return json({ok:true,id},201);
    }
   }catch(e){return json({error:"Operation failed. Check duplicate identifiers, related records and database migration state."},400);}
   return json({error:"Route not found."},404);
  }
  if(req.method!=="GET")return json({error:"Method not allowed."},405);
  if(u.pathname==="/api/overview"){
   await audit(env,owner,"view_overview","fleet",null);
   const [apps,health,organisations,customers,members,costs,incidents,events,cf]=await Promise.all([
    getApps(env),list(env,"SELECT app_slug,status,http_status,latency_ms,observed_at FROM health_observations ORDER BY observed_at DESC LIMIT 50"),
    list(env,"SELECT id,name,status,created_at FROM organisations ORDER BY created_at DESC"),
    list(env,"SELECT id,organisation_id,name,email,status,created_at FROM customers ORDER BY created_at DESC LIMIT 200"),
    list(env,"SELECT id,organisation_id,app_slug,customer_id,email,role,status,created_at FROM memberships ORDER BY created_at DESC LIMIT 300"),
    list(env,"SELECT id,provider,category,app_slug,organisation_id,amount,currency,period_start,period_end,source,is_estimate FROM cost_entries ORDER BY period_start DESC LIMIT 200"),
    list(env,"SELECT id,title,severity,status,app_slug,summary,created_at,resolved_at FROM incidents ORDER BY created_at DESC LIMIT 100"),
    list(env,"SELECT id,actor_email,action,resource_type,resource_id,outcome,created_at FROM audit_events ORDER BY created_at DESC LIMIT 15"),
    cloudflareWorkers(env)
   ]);
   const gh=await githubWorkflows(env,apps);
   const latest=new Map<string,any>();for(const h of health as any[])if(!latest.has(h.app_slug))latest.set(h.app_slug,h);
   const mapped=apps.map(a=>({...a,health:latest.get(a.slug)||null}));
   return json({product:"CALIBREX CORE",environment:env.ENVIRONMENT||"unset",mode:"OWNER CONTROL · AUDITED",owner,apps:mapped,organisations,customers,members,costs,incidents,recent_audit:events,integrations:providers.map(name=>({name,status:name==="Cloudflare"?(cf.connected?"CONNECTED":"NOT CONNECTED"):name==="GitHub"?(gh.connected?"CONNECTED":"NOT CONNECTED"):"NOT CONNECTED",last_sync:null})),cloudflare_workers:cf,github_workflows:gh,counts:{registered_apps:apps.length,monitored_apps:latest.size,organisations:organisations.length,customers:customers.length,members:members.length,open_incidents:(incidents as any[]).filter(x=>x.status==="open").length},generated_at:iso()});
  }
  if(u.pathname==="/api/apps")return json({apps:await getApps(env)});
  if(u.pathname==="/api/health")return json({observations:await list(env,"SELECT app_slug,status,http_status,latency_ms,observed_at,source FROM health_observations ORDER BY observed_at DESC LIMIT 500")});
  if(u.pathname==="/api/organisations")return json({organisations:await list(env,"SELECT * FROM organisations ORDER BY created_at DESC")});
  if(u.pathname==="/api/customers")return json({customers:await list(env,"SELECT * FROM customers ORDER BY created_at DESC")});
  if(u.pathname==="/api/members")return json({members:await list(env,"SELECT * FROM memberships ORDER BY created_at DESC")});
  if(u.pathname==="/api/costs")return json({costs:await list(env,"SELECT * FROM cost_entries ORDER BY period_start DESC")});
  if(u.pathname==="/api/incidents")return json({incidents:await list(env,"SELECT * FROM incidents ORDER BY created_at DESC")});
  if(u.pathname==="/api/github/workflows"){const apps=await getApps(env);const data=await githubWorkflows(env,apps);await audit(env,owner,"view_github_workflows","github",null);return json(data);}
  if(u.pathname==="/api/cloudflare/workers"){const data=await cloudflareWorkers(env);await audit(env,owner,"view_cloudflare_workers","cloudflare_account",env.CF_ACCOUNT_ID||null);return json(data);}
  if(u.pathname==="/api/integrations"){const [cf,gh]=await Promise.all([cloudflareWorkers(env),githubWorkflows(env,await getApps(env))]);return json({integrations:providers.map(name=>({name,status:name==="Cloudflare"?(cf.connected?"CONNECTED":"NOT CONNECTED"):name==="GitHub"?(gh.connected?"CONNECTED":"NOT CONNECTED"):"NOT CONNECTED",last_sync:null})),cloudflare:cf,github:gh});}
  return json({error:"Not found."},404);
 },
 async scheduled(_event:ScheduledController,env:Env,ctx:ExecutionContext){ctx.waitUntil(probeApps(env));}
};
