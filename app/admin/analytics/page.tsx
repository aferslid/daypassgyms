import { redirect } from "next/navigation";
import { createHash, createSign } from "node:crypto";
import AdminNav from "@/app/components/AdminNav";
import { getGoogleTraffic } from "@/lib/googleTraffic";
import { isAdminSession } from "@/lib/adminSession";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const number = (n: number) => new Intl.NumberFormat("en-GB").format(n);
const percent = (n: number) => (n * 100).toFixed(2) + "%";
function Metric({label, value}: {label: string; value: string}) {
  return <div className="rounded-xl border border-[#E3E3DD] bg-white p-5"><p className="text-sm font-bold text-[#555]">{label}</p><p className="mt-2 text-3xl font-black tabular-nums">{value}</p></div>;
}
function State({message}: {message: string}) {
  return <p className="rounded-lg border border-[#D6D6D0] bg-white p-4 text-sm text-[#555]">{message}</p>;
}
type SearchRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };
function SearchTable({title, rows}: {title: string; rows: SearchRow[]}) {
  return <div className="overflow-hidden rounded-xl border border-[#E3E3DD] bg-white">
    <h3 className="p-4 text-lg font-bold">{title}</h3>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-[#F3F3F0] text-[#444]"><tr><th className="p-3">Search query / page</th><th className="p-3 text-right">Clicks</th><th className="p-3 text-right">Impressions</th><th className="p-3 text-right">CTR</th><th className="p-3 text-right">Position</th></tr></thead><tbody>
      {rows.map((row, i) => <tr className="border-t border-[#E3E3DD]" key={row.keys?.[0] ?? i}><td className="p-3 break-all">{row.keys?.[0]}</td><td className="p-3 text-right tabular-nums">{number(row.clicks)}</td><td className="p-3 text-right tabular-nums">{number(row.impressions)}</td><td className="p-3 text-right tabular-nums">{percent(row.ctr)}</td><td className="p-3 text-right tabular-nums">{row.position.toFixed(1)}</td></tr>)}
      {!rows.length && <tr><td className="p-4 text-[#555]" colSpan={5}>No data for this period.</td></tr>}
    </tbody></table></div></div>;
}
// Temporary, administrator-only registration of the already-delegated GSC property.
// The normal analytics code keeps its read-only scope; this token is never cached,
// rendered, logged or used for any other property.
async function registerConfiguredSearchProperty(): Promise<string> {
  const site = process.env.GSC_SITE_URL?.trim();
  if (site !== "sc-domain:daypassgyms.com") return "not-configured";
  try {
    const raw = process.env.GOOGLE_TRAFFIC_SERVICE_ACCOUNT_JSON;
    if (!raw) return "not-configured";
    const c = JSON.parse(raw) as { client_email?: string; private_key?: string; private_key_id?: string };
    if (!c.client_email || !c.private_key || createHash("sha256").update(c.client_email).digest("hex") !== "9de3e67a15249f493e7c4e01fa88e1de09d5c23e1648b38d0c374783f7aa4c25") return "not-configured";
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const tokenUrl = "https://oauth2.googleapis.com/token";
    const unsigned = encode({ alg: "RS256", typ: "JWT", ...(c.private_key_id ? { kid: c.private_key_id } : {}) }) + "." + encode({
      iss: c.client_email, scope: "https://www.googleapis.com/auth/webmasters", aud: tokenUrl, iat: now, exp: now + 3600
    });
    const assertion = unsigned + "." + createSign("RSA-SHA256").update(unsigned).end().sign(c.private_key, "base64url");
    const auth = await fetch(tokenUrl, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
      cache: "no-store", signal: AbortSignal.timeout(10_000)
    });
    if (!auth.ok) return "auth-failed-" + auth.status;
    const { access_token } = await auth.json() as { access_token?: string };
    if (!access_token) return "failed";
    const base = "https://www.googleapis.com/webmasters/v3/sites";
    const headers = { Authorization: "Bearer " + access_token };
    // Do not write if the property is already registered, or its absence cannot be confirmed.
    const check = await fetch(base, { headers, cache: "no-store", signal: AbortSignal.timeout(5_000) });
    if (!check.ok) return "registration-failed-" + check.status;
    const existing = await check.json() as { siteEntry?: { siteUrl?: string; permissionLevel?: string }[] };
    if (existing.siteEntry !== undefined && !Array.isArray(existing.siteEntry)) return "failed";
    const registered = existing.siteEntry?.find(item => item.siteUrl === site);
    if (registered) {
      if (registered.permissionLevel === "siteUnverifiedUser") return "registered-unverified";
      if (["siteOwner", "siteFullUser", "siteRestrictedUser"].includes(registered.permissionLevel ?? "")) return "registered-verified";
      return "registered-pending";
    }
    const response = await fetch(base + "/" + encodeURIComponent(site), {
      method: "PUT", headers, cache: "no-store", signal: AbortSignal.timeout(10_000)
    });
    if (!response.ok) return "registration-failed-" + response.status;
    // Confirm whether the property is now visible and has a verified role.
    try {
      const verification = await fetch(base, { headers, cache: "no-store", signal: AbortSignal.timeout(5_000) });
      if (!verification.ok) return "registered-pending";
      const payload = await verification.json() as { siteEntry?: { siteUrl?: string; permissionLevel?: string }[] };
      const entry = payload.siteEntry?.find(item => item.siteUrl === site);
      if (entry?.permissionLevel === "siteUnverifiedUser") return "registered-unverified";
      if (entry && ["siteOwner", "siteFullUser", "siteRestrictedUser"].includes(entry.permissionLevel ?? "")) return "registered-verified";
      return "registered-pending";
    } catch { return "registered-pending"; }
  } catch { return "failed"; }
}

async function registerSearchPropertyAction() {
  "use server";
  if (!await isAdminSession()) redirect("/admin");
  const status = await registerConfiguredSearchProperty();
  redirect("/admin/analytics?gscRegistration=" + encodeURIComponent(status));
}

function registrationMessage(status: string | undefined) {
  if (status === "registered-verified") return "Google confirmed registration and a valid property permission. Refresh after 30 seconds if cached statistics have not appeared yet.";
  if (status === "registered-unverified") return "Google registered the property but still reports the account as unverified. The ownership verification needs to be checked.";
  if (status === "registered-pending") return "Google accepted registration, but access is not yet confirmed. Refresh after 30 seconds.";
  if (status === "not-configured") return "The intended Search Console property or service account is not configured.";
  if (status && /^(auth-failed|registration-failed)-[1-5][0-9]{2}$/.test(status)) return "Google " + (status.startsWith("auth") ? "authentication" : "registration") + " failed (HTTP " + status.slice(-3) + ").";
  if (status === "failed") return "Registration could not be completed. No credentials were exposed.";
  return null;
}

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ gscRegistration?: string | string[] }> }) {
  if (!await isAdminSession()) redirect("/admin");
  const params = await searchParams;
  const registration = typeof params.gscRegistration === "string" ? params.gscRegistration : undefined;
  const { ga, gsc, realtime } = await getGoogleTraffic();
  return <main className="min-h-screen bg-[#F7F7F5] p-6 text-[#111] md:p-10">
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-4xl font-black tracking-tight">Google traffic</h1><p className="mt-2 text-[#555]">Search visibility and measured website visits, separate from outbound clicks.</p></div><AdminNav /></header>
      <section className="space-y-4"><h2 className="text-2xl font-bold">Google Analytics</h2><p className="text-sm text-[#555]">Last 28 completed days; realtime reflects the past 30 minutes. Refresh to update (historical data cached up to 5 minutes).</p>
      {realtime.status === "ready" ? <Metric label="Active users · last 30 minutes" value={number(realtime.data)} /> : <State message={realtime.message} />}
      {ga.status === "ready" ? <>
        <div className="grid gap-3 sm:grid-cols-3"><Metric label="Active users" value={number(ga.data.users)} /><Metric label="Sessions" value={number(ga.data.sessions)} /><Metric label="Page views" value={number(ga.data.views)} /></div>
        <div className="overflow-hidden rounded-xl border border-[#E3E3DD] bg-white"><h3 className="p-4 text-lg font-bold">Most viewed gym profiles</h3><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-[#F3F3F0]"><tr><th className="p-3">Profile path</th><th className="p-3 text-right">Views</th></tr></thead><tbody>{ga.data.pages.map(row => <tr className="border-t border-[#E3E3DD]" key={row.path}><td className="p-3 break-all">{row.path}</td><td className="p-3 text-right tabular-nums">{number(row.views)}</td></tr>)}{!ga.data.pages.length && <tr><td colSpan={2} className="p-4 text-[#555]">No measured profile views.</td></tr>}</tbody></table></div></div>
      </> : <State message={ga.message} />}</section>
      <section className="space-y-4"><h2 className="text-2xl font-bold">Google Search Console</h2><p className="text-sm text-[#555]">Google Search web results; 28 completed days with a 3-day reporting lag.</p>
      {gsc.status === "ready" ? <>
        <p className="text-sm font-bold">{gsc.data.startDate} – {gsc.data.endDate}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Clicks" value={number(gsc.data.total.clicks)} /><Metric label="Impressions" value={number(gsc.data.total.impressions)} /><Metric label="CTR" value={percent(gsc.data.total.ctr)} /><Metric label="Average position" value={gsc.data.total.impressions ? gsc.data.total.position.toFixed(1) : "—"} /></div>
        <SearchTable title="Top search queries" rows={gsc.data.queries} /><SearchTable title="Top search pages" rows={gsc.data.pages} />
      </> : <State message={gsc.message} />}
      {registrationMessage(registration) && <State message={registrationMessage(registration)!} />}
      {gsc.status === "error" && gsc.message.includes("configured property is not listed") && !registration?.startsWith("registered-") && <form action={registerSearchPropertyAction} className="rounded-xl border border-[#E3E3DD] bg-white p-4">
        <p className="mb-3 text-sm text-[#555]">Register the configured domain property for the existing service account. This one-time operation does not change ownership or your Analytics permissions.</p>
        <button type="submit" className="rounded-lg bg-[#28310D] px-4 py-2 text-sm font-bold text-white">Register Search Console property</button>
      </form>}</section>
    </div>
  </main>;
}
