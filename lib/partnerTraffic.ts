// Shared event name, report requests and pure campaign aggregation.
export const GYM_WEBSITE_CLICK_EVENT = "gym_website_click";
export const PARTNER_MEDIUM = "referral";

export type PartnerMetricRow = {
  dimensionValues?: { value: string }[];
  metricValues?: { value: string }[];
};
export type PartnerGAReport = {
  rows?: PartnerMetricRow[];
  rowCount?: number;
  metadata?: { subjectToThresholding?: boolean; dataLossFromOtherRow?: boolean };
};
export type PartnerTrafficRow = {
  source: string;
  campaign: string;
  sessions: number;
  users: number;
  websiteClicks: number;
};
export type PartnerRange = { startDate: string; endDate: string };

export function parsePartnerRange(params: {
  period?: string | string[];
  start?: string | string[];
  end?: string | string[];
}, now = new Date()): PartnerRange {
  const validDate = (value: string | string[] | undefined): value is string =>
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  const today = now.toISOString().slice(0, 10);
  if (validDate(params.start) && validDate(params.end) &&
      params.start <= params.end && params.end <= today &&
      Date.parse(params.end) - Date.parse(params.start) <= 365 * 86400000) {
    return { startDate: params.start, endDate: params.end };
  }
  const days = params.period === "7" ? 7 : params.period === "90" ? 90 : 28;
  return { startDate: days + "daysAgo", endDate: "yesterday" };
}

export function partnerReportRequests(range: PartnerRange) {
  const dimensions = [{ name: "sessionManualSource" }, { name: "sessionManualCampaignName" }];
  // Require an explicit campaign as well as manual referral medium, so ordinary
  // untagged referring sites are not treated as commercial partners.
  const taggedReferral = {
    andGroup: { expressions: [
      { filter: { fieldName: "sessionManualMedium", stringFilter: { matchType: "EXACT", value: PARTNER_MEDIUM, caseSensitive: false } } },
      { notExpression: { filter: { fieldName: "sessionManualCampaignName", inListFilter: { values: ["", "(not set)", "(referral)", "(direct)", "(organic)"], caseSensitive: false } } } },
    ] },
  };
  const websiteClick = {
    filter: { fieldName: "eventName", stringFilter: { matchType: "EXACT", value: GYM_WEBSITE_CLICK_EVENT, caseSensitive: true } },
  };
  const common = { dateRanges: [range], dimensions, limit: "10000" };
  return {
    visits: { ...common, metrics: [{ name: "sessions" }, { name: "activeUsers" }], dimensionFilter: taggedReferral },
    clicks: { ...common, metrics: [{ name: "eventCount" }], dimensionFilter: { andGroup: { expressions: [taggedReferral, websiteClick] } } },
  };
}

function value(row: PartnerMetricRow, index: number) {
  const n = Number(row.metricValues?.[index]?.value ?? 0);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function combinePartnerReports(visits: PartnerGAReport, clicks: PartnerGAReport) {
  const byCampaign = new Map<string, PartnerTrafficRow>();
  const getRow = (raw: PartnerMetricRow) => {
    const source = raw.dimensionValues?.[0]?.value;
    const campaign = raw.dimensionValues?.[1]?.value;
    if (!source || source === "(not set)" || !campaign || ["(not set)", "(referral)", "(direct)", "(organic)"].includes(campaign.toLowerCase())) return null;
    const key = JSON.stringify([source, campaign]);
    let row = byCampaign.get(key);
    if (!row) {
      row = { source, campaign, sessions: 0, users: 0, websiteClicks: 0 };
      byCampaign.set(key, row);
    }
    return row;
  };
  for (const raw of visits.rows ?? []) {
    const row = getRow(raw);
    if (row) { row.sessions += value(raw, 0); row.users += value(raw, 1); }
  }
  for (const raw of clicks.rows ?? []) {
    const row = getRow(raw);
    if (row) row.websiteClicks += value(raw, 0);
  }
  const rows = [...byCampaign.values()].sort((a, b) => b.sessions - a.sessions || b.websiteClicks - a.websiteClicks || a.source.localeCompare(b.source));
  const limited = [visits, clicks].some(report => Boolean(report.metadata?.subjectToThresholding ||
    report.metadata?.dataLossFromOtherRow || (report.rowCount ?? 0) > (report.rows?.length ?? 0)));
  return { rows, limited };
}
