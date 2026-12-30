import "server-only";
import { createSign } from "node:crypto";
import { partnerReportRequests, combinePartnerReports, type PartnerGAReport, type PartnerRange } from "@/lib/partnerTraffic";

type MetricRow = { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] };
type GAReport = { rows?: MetricRow[] };
type SearchRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };
type SearchReport = { rows?: SearchRow[] };
type Token = { access_token: string; expires_in: number };
type Credentials = { client_email: string; private_key: string; private_key_id?: string };
type Result<T> = { status: "ready"; data: T } | { status: "unconfigured" | "error"; message: string };

const tokenUrl = "https://oauth2.googleapis.com/token";
const scopes = "https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly";
let tokenCache: { token: string; expires: number } | undefined;
let tokenPromise: Promise<string> | undefined;

function encode(value: object) { return Buffer.from(JSON.stringify(value)).toString("base64url"); }
function credentials(): Credentials | null {
  const raw = process.env.GOOGLE_TRAFFIC_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Credentials;
    if (!parsed.client_email || !parsed.private_key) throw new Error();
    return parsed;
  } catch { throw new Error("Service account JSON is invalid."); }
}
async function getToken(c: Credentials): Promise<string> {
  if (tokenCache && tokenCache.expires > Date.now() + 60_000) return tokenCache.token;
  if (tokenPromise) return tokenPromise;
  tokenPromise = (async () => {
    const now = Math.floor(Date.now() / 1000);
    const header = encode({ alg: "RS256", typ: "JWT", ...(c.private_key_id ? { kid: c.private_key_id } : {}) });
    const claim = encode({ iss: c.client_email, scope: scopes, aud: tokenUrl, iat: now, exp: now + 3600 });
    const unsigned = header + "." + claim;
    const signature = createSign("RSA-SHA256").update(unsigned).end().sign(c.private_key, "base64url");
    const response = await fetch(tokenUrl, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: unsigned + "." + signature }), cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error("Google authentication failed (HTTP " + response.status + ").");
    const body = await response.json() as Token;
    if (!body.access_token || !Number.isFinite(body.expires_in)) throw new Error("Google authentication failed.");
    tokenCache = { token: body.access_token, expires: Date.now() + body.expires_in * 1000 };
    return body.access_token;
  })();
  try { return await tokenPromise; } finally { tokenPromise = undefined; }
}
async function post<T>(url: string, body: object, creds: Credentials): Promise<T> {
  const token = await getToken(creds);
  const response = await fetch(url, { method: "POST", headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    // Classify Google's response without exposing raw messages, tokens or property data.
    type ApiError = { error?: { status?: string; message?: string; errors?: { reason?: string }[]; details?: { reason?: string }[] } };
    const payload = await response.json().catch(() => null) as ApiError | null;
    const error = payload?.error;
    const reasons = [error?.status, ...(Array.isArray(error?.errors) ? error.errors.map(item => item?.reason) : []), ...(Array.isArray(error?.details) ? error.details.map(item => item?.reason) : [])];
    let detail = "Check permissions and API activation.";
    if (reasons.some(reason => reason === "SERVICE_DISABLED" || reason === "accessNotConfigured")) {
      detail = "The Google API is disabled or not configured in the service account's Cloud project.";
    } else if (reasons.some(reason => reason === "ACCESS_TOKEN_SCOPE_INSUFFICIENT" || reason === "insufficientPermissions")) {
      detail = "The access token is missing the required permission scope.";
    } else if (reasons.includes("accountUnverified")) {
      detail = "Google reports that the requesting account has not been verified.";
    } else if (reasons.includes("accountDisabled")) {
      detail = "Google reports that the requesting account is disabled.";
    } else if (response.status === 403 && /sufficient permission for (site|property)|does not have access to (the )?(site|property)/i.test(error?.message ?? "")) {
      detail = "The service account does not yet have access to the configured property. Check its permissions and allow time for propagation.";
    } else if (response.status === 403 && reasons.some(reason => reason === "forbidden" || reason === "PERMISSION_DENIED")) {
      detail = "Google denied access. Verify the service account's permissions on the configured property.";
    }
    throw new Error("Google API request failed (HTTP " + response.status + "). " + detail);
  }
  return await response.json() as T;
}
// Only used after a Search Console 403. This diagnostic is read-only and
// runs in the authenticated admin dashboard; it never exposes tokens or keys.
async function diagnoseSearchConsoleAccess(site: string, c: Credentials): Promise<string> {
  const account = /^[a-z0-9._-]+@[a-z0-9.-]+\.gserviceaccount\.com$/i.test(c.client_email)
    ? c.client_email : "unrecognized service account";
  let result: string;
  try {
    const token = await getToken(c);
    const response = await fetch("https://www.googleapis.com/webmasters/v3/sites", {
      headers: { Authorization: "Bearer " + token }, cache: "no-store",
      signal: AbortSignal.timeout(5_000)
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => null) as { error?: { status?: string; errors?: { reason?: string }[]; details?: { reason?: string }[] } } | null;
      const reasons = [payload?.error?.status, ...(Array.isArray(payload?.error?.errors) ? payload.error.errors.map(item => item?.reason) : []), ...(Array.isArray(payload?.error?.details) ? payload.error.details.map(item => item?.reason) : [])];
      const knownReasons = ["SERVICE_DISABLED", "accessNotConfigured", "ACCESS_TOKEN_SCOPE_INSUFFICIENT", "insufficientPermissions", "PERMISSION_DENIED", "forbidden", "accountUnverified", "accountDisabled"];
      const codes = reasons.filter((reason): reason is string => typeof reason === "string" && knownReasons.includes(reason));
      result = "Sites.list also failed (HTTP " + response.status + (codes.length ? "; " + [...new Set(codes)].join(", ") : "") + ").";
    } else {
      const payload = await response.json() as { siteEntry?: { siteUrl?: string; permissionLevel?: string }[] };
      const entries = Array.isArray(payload.siteEntry) ? payload.siteEntry : [];
      const match = entries.find(entry => entry.siteUrl === site);
      if (match) {
        const roles = ["siteOwner", "siteFullUser", "siteRestrictedUser", "siteUnverifiedUser"];
        result = "Sites.list found the configured property with permission: " + (roles.includes(match.permissionLevel ?? "") ? match.permissionLevel : "unknown") + ".";
      } else {
        const domain = site.startsWith("sc-domain:") ? site.slice("sc-domain:".length) : "";
        const prefix = domain && entries.some(entry => entry.permissionLevel !== "siteUnverifiedUser" && ["https://" + domain + "/", "https://www." + domain + "/"].includes(entry.siteUrl ?? ""));
        result = "Sites.list succeeded, but the configured property is not listed for this account." + (prefix ? " A matching URL-prefix property is accessible instead." : "");
      }
    }
  } catch {
    result = "Sites.list diagnostic could not be completed.";
  }
  return result + " Service account: " + account + ".";
}
function metric(row: MetricRow | undefined, i: number) {
  const value = Number(row?.metricValues?.[i]?.value ?? 0);
  return Number.isFinite(value) ? value : 0;
}
function dayAgo(days: number) { return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10); }
const metrics = ["activeUsers", "sessions", "screenPageViews"].map(name => ({name}));
async function safely<T>(configured: boolean, run: (c: Credentials) => Promise<T>): Promise<Result<T>> {
  if (!configured || !process.env.GOOGLE_TRAFFIC_SERVICE_ACCOUNT_JSON) return { status: "unconfigured", message: "Add the Google service account and property settings in Vercel." };
  try {
    const c = credentials();
    if (!c) return { status: "unconfigured", message: "Google service account missing." };
    return { status: "ready", data: await run(c) };
  } catch (e) {
    // Only known, sanitized API errors are displayed; never log or render credentials.
    const message = e instanceof Error && /^(Google authentication failed|Google API request failed|Service account JSON is invalid)/.test(e.message) ? e.message : "Google request could not be completed. Verify the credentials and try again.";
    return { status: "error", message };
  }
}
let historicalCache: { expires: number; value: Awaited<ReturnType<typeof historicalReports>> } | undefined;

async function historicalReports(days: number) {
  const property = process.env.GA4_PROPERTY_ID?.trim();
  const site = process.env.GSC_SITE_URL?.trim();
  // GA4 uses the property's timezone; Search Console uses its own reporting timezone.
  const gaRange = { startDate: days + "daysAgo", endDate: "yesterday" };
  const gscRange = { startDate: dayAgo(days + 2), endDate: dayAgo(3), type: "web", dataState: "final" };
  const [ga, gsc] = await Promise.all([
    safely(Boolean(property && /^\d+$/.test(property)), async c => {
      const url = "https://analyticsdata.googleapis.com/v1beta/properties/" + property + ":runReport";
      const [totals, pages] = await Promise.all([
        post<GAReport>(url, { dateRanges: [gaRange], metrics }, c),
        post<GAReport>(url, { dateRanges: [gaRange], dimensions: [{ name: "pagePath" }], metrics: [{ name: "screenPageViews" }], dimensionFilter: { filter: { fieldName: "pagePath", stringFilter: { matchType: "BEGINS_WITH", value: "/gym/" } } }, orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }], limit: "15" }, c)
      ]);
      return { users: metric(totals.rows?.[0], 0), sessions: metric(totals.rows?.[0], 1), views: metric(totals.rows?.[0], 2), pages: (pages.rows ?? []).map(row => ({ path: row.dimensionValues?.[0]?.value ?? "", views: metric(row, 0) })) };
    }),
    safely(Boolean(site), async c => {
      const url = "https://www.googleapis.com/webmasters/v3/sites/" + encodeURIComponent(site!) + "/searchAnalytics/query";
      try {
        const [total, queries, pages] = await Promise.all([
          post<SearchReport>(url, { ...gscRange, rowLimit: 1 }, c),
          post<SearchReport>(url, { ...gscRange, dimensions: ["query"], rowLimit: 15 }, c),
          post<SearchReport>(url, { ...gscRange, dimensions: ["page"], rowLimit: 15 }, c)
        ]);
        return { startDate: gscRange.startDate, endDate: gscRange.endDate, total: total.rows?.[0] ?? { clicks: 0, impressions: 0, ctr: 0, position: 0 }, queries: queries.rows ?? [], pages: pages.rows ?? [] };
      } catch (error) {
        if (error instanceof Error && error.message.startsWith("Google API request failed (HTTP 403)")) {
          const diagnosis = await diagnoseSearchConsoleAccess(site!, c);
          throw new Error(error.message + " " + diagnosis);
        }
        throw error;
      }
    })
  ]);
  return { ga, gsc };
}

let realtimeCache: { expires: number; data: Result<number> } | undefined;
export async function getGoogleTraffic() {
  if (!historicalCache || historicalCache.expires < Date.now()) {
    const value = await historicalReports(28);
    historicalCache = { value, expires: Date.now() + (value.ga.status === "error" || value.gsc.status === "error" ? 30_000 : 300_000) };
  }
  const property = process.env.GA4_PROPERTY_ID?.trim();
  if (!realtimeCache || realtimeCache.expires < Date.now()) {
    const data = await safely(Boolean(property && /^\d+$/.test(property)), async c => {
      const r = await post<GAReport>("https://analyticsdata.googleapis.com/v1beta/properties/" + property + ":runRealtimeReport", { metrics: [{ name: "activeUsers" }] }, c);
      return metric(r.rows?.[0], 0);
    });
    realtimeCache = { data, expires: Date.now() + 30_000 };
  }
  return { ...historicalCache.value, realtime: realtimeCache.data };
}

type PartnerTrafficResult = Result<ReturnType<typeof combinePartnerReports>>;
const partnerCache = new Map<string, { expires: number; promise: Promise<PartnerTrafficResult> }>();

// Dedicated, cached GA4 reports; only queried by the authenticated partner admin page.
export async function getPartnerTraffic(range: PartnerRange): Promise<PartnerTrafficResult> {
  const property = process.env.GA4_PROPERTY_ID?.trim();
  const key = JSON.stringify(range);
  const existing = partnerCache.get(key);
  if (existing && existing.expires > Date.now()) return existing.promise;

  const promise = safely(Boolean(property && /^\d+$/.test(property)), async c => {
    const url = "https://analyticsdata.googleapis.com/v1beta/properties/" + property + ":runReport";
    const requests = partnerReportRequests(range);
    const [visits, clicks] = await Promise.all([
      post<PartnerGAReport>(url, requests.visits, c),
      post<PartnerGAReport>(url, requests.clicks, c),
    ]);
    return combinePartnerReports(visits, clicks);
  });
  // Bound the cache regardless of the number of custom date ranges selected.
  if (partnerCache.size >= 24) {
    const oldest = partnerCache.keys().next().value;
    if (oldest !== undefined) partnerCache.delete(oldest);
  }
  partnerCache.set(key, { expires: Date.now() + 300_000, promise });
  const result = await promise;
  if (result.status !== "ready" && partnerCache.get(key)?.promise === promise) {
    partnerCache.set(key, { expires: Date.now() + 30_000, promise });
  }
  return result;
}
