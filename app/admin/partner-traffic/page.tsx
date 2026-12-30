import Link from "next/link";
import { redirect } from "next/navigation";
import AdminNav from "@/app/components/AdminNav";
import { isAdminSession } from "@/lib/adminSession";
import { getPartnerTraffic } from "@/lib/googleTraffic";
import { parsePartnerRange } from "@/lib/partnerTraffic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const number = (value: number) => value.toLocaleString("en-GB");
const periods = [7, 28, 90] as const;
const avyxaLink = "https://www.daypassgyms.com/gyms/germany/berlin?utm_source=avyxa&utm_medium=referral&utm_campaign=berlin_pilot";

export default async function PartnerTrafficPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await isAdminSession())) redirect("/admin");
  const params = await searchParams;
  const range = parsePartnerRange(params);
  const custom = !range.startDate.endsWith("daysAgo");
  const result = await getPartnerTraffic(range);
  const selected = custom ? null : Number(range.startDate.replace("daysAgo", ""));
  const badCustom = !custom && Boolean(params.start || params.end);
  const control = "rounded-lg border border-[#D6D6D0] bg-white px-3 py-2 text-sm font-bold";

  return (
    <main className="min-h-screen bg-[#F7F7F5] p-6 text-[#111] md:p-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="text-4xl font-black tracking-tight">Partner traffic</h1>
            <p className="mt-2 text-[#555]">Measured visits and gym website clicks from UTM-tagged referrals.</p></div>
          <AdminNav />
        </header>
        <section className="space-y-3 rounded-xl border border-[#E3E3DD] bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            {periods.map(days => <Link key={days} href={`/admin/partner-traffic?period=${days}`} className={`${control} ${selected === days ? "border-[#657B00] bg-[#E4F6AF]" : ""}`}>{days} days</Link>)}
          </div>
          <form action="/admin/partner-traffic" method="get" className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-bold">From<input type="date" name="start" required defaultValue={custom ? range.startDate : undefined} className={`mt-1 block ${control}`} /></label>
            <label className="text-sm font-bold">To<input type="date" name="end" required defaultValue={custom ? range.endDate : undefined} className={`mt-1 block ${control}`} /></label>
            <button type="submit" className="rounded-lg bg-[#C8F135] px-4 py-2 text-sm font-extrabold">Apply dates</button>
          </form>
          {badCustom && <p role="status" className="text-sm text-[#555]">Invalid date range. Showing the completed-day default instead. Choose a range of up to 366 days ending no later than today.</p>}
          <p className="text-xs text-[#555]">{custom ? `${range.startDate} – ${range.endDate} (inclusive)` : `Last ${selected} completed days`} · GA4 property timezone · cached up to 5 minutes.</p>
        </section>

        {result.status === "ready" ? <>
          {result.data.limited && <p role="status" className="rounded-lg border border-[#D6D6D0] bg-white p-4 text-sm">GA4 may have suppressed, grouped or truncated some results. Counts below may be incomplete.</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Referral sessions", result.data.rows.reduce((sum, row) => sum + row.sessions, 0)],
              ["Gym website clicks", result.data.rows.reduce((sum, row) => sum + row.websiteClicks, 0)],
              ["Referral sources", new Set(result.data.rows.filter(row => row.source !== "(other)").map(row => row.source)).size],
            ].map(([label, count]) => <div key={label} className="rounded-xl border border-[#E3E3DD] bg-white p-5"><p className="text-sm font-bold text-[#555]">{label}</p><p className="mt-2 text-3xl font-black tabular-nums">{number(Number(count))}</p></div>)}
          </div>
          <section className="overflow-hidden rounded-xl border border-[#E3E3DD] bg-white">
            <h2 className="p-4 text-xl font-black">Referral campaigns</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F3F3F0] text-[#444]">
                  <tr><th className="p-3">Partner / source</th><th className="p-3">Campaign</th><th className="p-3 text-right">Sessions</th><th className="p-3 text-right">Active users</th><th className="p-3 text-right">Gym website clicks</th></tr>
                </thead>
                <tbody>
                  {result.data.rows.map(row => <tr key={JSON.stringify([row.source, row.campaign])} className="border-t border-[#E3E3DD]">
                    <td className="p-3 font-bold">{row.source}</td><td className="p-3">{row.campaign}</td>
                    <td className="p-3 text-right tabular-nums">{number(row.sessions)}</td><td className="p-3 text-right tabular-nums">{number(row.users)}</td><td className="p-3 text-right tabular-nums">{number(row.websiteClicks)}</td>
                  </tr>)}
                  {!result.data.rows.length && <tr><td colSpan={5} className="p-6 text-[#555]">No measured tagged referral activity for this period. New campaigns will appear automatically once GA4 reports traffic.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </> : <p role="status" className="rounded-xl border border-[#E3E3DD] bg-white p-5 text-sm text-[#555]">{result.message}</p>}

        <section className="rounded-xl border border-[#E3E3DD] bg-white p-5">
          <h2 className="text-lg font-black">Tracking links</h2>
          <p className="mt-2 text-sm text-[#555]">Use a unique <code>utm_source</code> for each partner, <code>utm_medium=referral</code>, and a descriptive <code>utm_campaign</code>. Every referral with an explicit campaign name is included automatically.</p>
          <p className="mt-4 text-sm font-bold">AVYXA · Berlin pilot</p>
          <a href={avyxaLink} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-sm text-[#486200] underline">{avyxaLink}</a>
        </section>
        <p className="text-xs text-[#555]">Sessions and active users are GA4 measurements, not partner-side link clicks. Gym website clicks count the official-website button event from deployment onward only; they are not bookings or unique conversions. Older periods may include sessions without comparable click data. Ad blockers, consent settings, attribution and reporting delays can affect totals. User counts can overlap between campaigns.</p>
      </div>
    </main>
  );
}
