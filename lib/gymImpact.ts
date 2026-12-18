// Shared tracking guards and reporting helpers. No database or browser state.
export const allowedEventTypes = [
  "google_maps", "website", "instagram", "phone", "facebook", "partner",
] as const;
export type EventType = typeof allowedEventTypes[number];
export type ActionCounts = Record<EventType, number>;
export const eventLabels: Record<EventType, string> = {
  google_maps: "Google Maps",
  website: "Official website",
  instagram: "Instagram",
  phone: "Phone",
  facebook: "Facebook",
  partner: "Partner link",
};
export type Period = "7" | "30" | "all";

const origins = new Set(["https://www.daypassgyms.com", "https://daypassgyms.com"]);
const botPattern = /bot\b|crawler|spider|slurp|headless|preview|curl|wget/i;
export function isTrackingRequest(headers: Pick<Headers, "get">) {
  return origins.has(headers.get("origin") ?? "")
    && headers.get("sec-fetch-site") !== "cross-site"
    && (headers.get("content-type") ?? "").toLowerCase().startsWith("application/json");
}
export function isBotUserAgent(userAgent: string | null) {
  return !userAgent || botPattern.test(userAgent);
}
export function parsePeriod(value: string | undefined): Period {
  return value === "7" || value === "all" ? value : "30";
}
export function getReportBounds(startedAt: string, period: Period, now = new Date()) {
  const started = Date.parse(startedAt);
  if (!Number.isFinite(started) || started > now.getTime()) return null;

  const startOfDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const calendarStart = period === "all" ? started : startOfDay - (Number(period) - 1) * 86400000;
  const since = new Date(Math.max(started, calendarStart)).toISOString();
  const until = now.toISOString();
  return { since, until, firstDay: since.slice(0, 10), lastDay: until.slice(0, 10) };
}

const dayLabel = (iso: string) => new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium", timeZone: "UTC",
}).format(new Date(iso));
const number = (n: number) => new Intl.NumberFormat("en-GB").format(n);

export function formatReportPeriod(since: string, until: string) {
  return dayLabel(since) + " – " + dayLabel(until) + " (UTC; partial days possible)";
}
export function makeOutreachReport(input: {
  gymName: string;
  profileUrl: string;
  since: string;
  until: string;
  views: number;
  actions: ActionCounts;
}) {
  const labels = allowedEventTypes.filter(type => input.actions[type] > 0)
    .map(type => eventLabels[type] + ": " + number(input.actions[type]));
  const total = allowedEventTypes.reduce((sum, type) => sum + input.actions[type], 0);
  return [
    input.gymName + " on DayPassGyms",
    "Reporting period: " + formatReportPeriod(input.since, input.until),
    "Recorded gym profile views: " + number(input.views),
    "Recorded outbound link clicks: " + number(total) + (labels.length ? " (" + labels.join("; ") + ")" : ""),
    "Profile: " + input.profileUrl,
    "These are measured page views and link clicks, not unique visitors or confirmed gym visits or bookings. Historical activity may include internal checks.",
  ].join("\n");
}
