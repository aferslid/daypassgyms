import test from "node:test";
import assert from "node:assert/strict";
import { parsePartnerRange, partnerReportRequests, combinePartnerReports, GYM_WEBSITE_CLICK_EVENT } from "../lib/partnerTraffic.ts";

const metricRow = (source, campaign, ...metrics) => ({
  dimensionValues: [{ value: source }, { value: campaign }],
  metricValues: metrics.map(value => ({ value: String(value) })),
});

test("supports validated reporting windows and rejects invalid input", () => {
  const now = new Date("2026-12-30T12:00:00Z");
  assert.deepEqual(parsePartnerRange({}, now), { startDate: "28daysAgo", endDate: "yesterday" });
  assert.deepEqual(parsePartnerRange({ period: "7" }, now), { startDate: "7daysAgo", endDate: "yesterday" });
  assert.deepEqual(parsePartnerRange({ start: "2026-12-01", end: "2026-12-28" }, now), { startDate: "2026-12-01", endDate: "2026-12-28" });
  for (const params of [
    { start: "2026-02-31", end: "2026-12-28" },
    { start: "2026-12-01", end: "2026-12-31" },
    { start: "2026-12-28", end: "2026-12-01" },
    { start: "2025-01-01", end: "2026-12-01" },
    { start: ["2026-12-01"], end: "2026-12-28" },
  ]) assert.equal(parsePartnerRange(params, now).startDate, "28daysAgo");
});

test("uses identical campaign dimensions and filters only official-site events", () => {
  const requests = partnerReportRequests({ startDate: "28daysAgo", endDate: "yesterday" });
  assert.deepEqual(requests.visits.dimensions, requests.clicks.dimensions);
  assert.deepEqual(requests.visits.dimensionFilter, requests.clicks.dimensionFilter.andGroup.expressions[0]);
  assert.equal(requests.clicks.dimensionFilter.andGroup.expressions[1].filter.stringFilter.value, GYM_WEBSITE_CLICK_EVENT);
  assert.deepEqual(requests.visits.metrics, [{ name: "sessions" }, { name: "activeUsers" }]);
  assert.deepEqual(requests.clicks.metrics, [{ name: "eventCount" }]);
});

test("keeps campaigns and event counts distinct, including click-only rows", () => {
  const { rows, limited } = combinePartnerReports(
    { rows: [metricRow("avyxa", "berlin_pilot", 12, 10), metricRow("feeltravel", "launch", 3, 3), metricRow("avyxa", "test_two", 1, 1), metricRow("organic_untracked", "(not set)", 50, 25)] },
    { rows: [metricRow("avyxa", "berlin_pilot", 4), metricRow("avyxa", "test_two", 2), metricRow("new_partner", "pilot", 1)] }
  );
  assert.equal(limited, false);
  assert.deepEqual(rows.map(({ source, campaign, sessions, users, websiteClicks }) => [source, campaign, sessions, users, websiteClicks]), [
    ["avyxa", "berlin_pilot", 12, 10, 4], ["feeltravel", "launch", 3, 3, 0],
    ["avyxa", "test_two", 1, 1, 2], ["new_partner", "pilot", 0, 0, 1],
  ]);
});

test("exposes data loss, empty data and thresholding instead of inventing records", () => {
  assert.deepEqual(combinePartnerReports({}, {}), { rows: [], limited: false });
  assert.equal(combinePartnerReports({ rowCount: 5, rows: [] }, {}).limited, true);
  assert.equal(combinePartnerReports({}, { metadata: { subjectToThresholding: true } }).limited, true);
});
