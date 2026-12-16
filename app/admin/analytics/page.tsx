import { redirect } from "next/navigation";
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
export default async function AdminAnalyticsPage() {
  if (!await isAdminSession()) redirect("/admin");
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
      </> : <State message={gsc.message} />}</section>
    </div>
  </main>;
}
