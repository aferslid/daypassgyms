import Link from "next/link";
import { isAdminSession } from "@/lib/adminSession";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { slugify } from "@/lib/slugify";
import AdminNav from "@/app/components/AdminNav";

type Row = {
  spot_id: number;
  name: string | null;
  city: string | null;
  country_full: string | null;
  chain: string | null;
  views: number;
  clicks: number;
};
type Traffic = {
  started_at: string | null;
  since: string | null;
  views: number;
  clicks: number;
  profiles_viewed: number;
  matching_rows: number;
  rows: Row[];
};
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function value(input: string | string[] | undefined) {
  return Array.isArray(input) ? input[0] : input;
}
function count(n: number) {
  return Number(n || 0).toLocaleString("en-GB");
}
function rate(clicks: number, views: number) {
  return views > 0 ? `${(100 * clicks / views).toFixed(1)}%` : "—";
}
const date = (iso: string) => new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium", timeZone: "UTC",
}).format(new Date(iso));
const control = "min-h-11 rounded-lg border border-[#D6D6D0] bg-white px-3 py-2 text-sm text-[#111]";

export default async function AdminTrafficPage({ searchParams }: Props) {


  if (!(await isAdminSession())) redirect("/admin");

  const params = await searchParams;
  const periodInput = value(params.period);
  const period = periodInput === "7" || periodInput === "all" ? periodInput : "30";
  const search = (value(params.q) ?? "").trim().slice(0, 120);
  const sort = value(params.sort) === "clicks" ? "clicks" : "views";
  const rawPage = Number(value(params.page) ?? "1");
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 100000) : 1;

  const { data, error } = await supabaseAdmin.rpc("get_gym_profile_traffic", {
    p_days: period === "all" ? 0 : Number(period),
    p_search: search,
    p_order: sort,
    p_page: page,
  });
  if (error || !data) throw new Error(`Could not load profile traffic: ${error?.message ?? "No data"}`);
  const stats = data as Traffic;
  const pages = Math.max(1, Math.ceil(Number(stats.matching_rows) / 100));
  const cards = [
    { title: "Profile views", amount: count(stats.views) },
    { title: "Profiles viewed", amount: count(stats.profiles_viewed) },
    { title: "Outbound clicks", amount: count(stats.clicks) },
    { title: "Clicks / views", amount: rate(stats.clicks, stats.views) },
  ];
  const pageHref = (target: number) =>
    `/admin/traffic?${new URLSearchParams({ period, q: search, sort, page: String(target) }).toString()}`;

  return (
    <main className="min-h-screen bg-[#F7F7F5] p-6 text-[#111] md:p-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-4xl font-black tracking-tight">Profile traffic</h1>
            <p className="mt-2 text-sm text-[#555]">Gym profile views and outbound clicks in the same reporting period.</p>
          </div>
          <AdminNav />
        </div>

        <form action="/admin/traffic" method="get" className="mt-8 flex flex-wrap items-end gap-3 rounded-2xl border border-[#E3E3DD] bg-white p-4">
          <label className="min-w-[200px] flex-1 text-sm font-bold">
            Gym, chain, city or country
            <input name="q" defaultValue={search} maxLength={120} placeholder="e.g. Basic-Fit, Paris, Japan" className={`mt-1 block w-full ${control}`} />
          </label>
          <label className="text-sm font-bold">
            Period (UTC)
            <select name="period" defaultValue={period} className={`mt-1 block w-full ${control}`}>
              <option value="7">Last 7 calendar days</option>
              <option value="30">Last 30 calendar days</option>
              <option value="all">Since tracking started</option>
            </select>
          </label>
          <label className="text-sm font-bold">
            Sort by
            <select name="sort" defaultValue={sort} className={`mt-1 block w-full ${control}`}>
              <option value="views">Most viewed</option>
              <option value="clicks">Most clicked</option>
            </select>
          </label>
          <button type="submit" className="min-h-11 rounded-lg bg-[#C8F135] px-5 py-2 text-sm font-extrabold text-[#111]">Apply</button>
          {search && <Link href="/admin/traffic" className="min-h-11 rounded-lg border px-4 py-3 text-sm font-bold">Reset</Link>}
        </form>

        <p className="mt-4 text-sm text-[#555]">
          {stats.since ? `Reporting from ${date(stats.since)} (UTC). Includes today.` : "Waiting for the first recorded profile view."}
          {search ? ` Filter: ${search}.` : ""}
          {" "}Earlier outbound clicks remain available on the <Link href="/admin/clicks" className="font-bold underline">Clicks dashboard</Link>.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(card => (
            <section key={card.title} className="rounded-2xl border border-[#E3E3DD] bg-white p-5">
              <h2 className="text-sm font-bold text-[#555]">{card.title}</h2>
              <p className="mt-2 text-3xl font-black tabular-nums">{card.amount}</p>
            </section>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#555]">Views count visible profile openings, including repeat visits. Preview traffic and obvious bots are excluded where detectable. Clicks include direct actions from the map, so clicks / views is an action ratio, not a booking or unique-user conversion rate, and may exceed 100%. Use the outreach report for measured counts and a copyable summary.</p>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-[#E3E3DD] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-[#F2F2F0]">
              <tr>
                <th className="px-4 py-3">Gym</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Chain</th>
                <th className="px-4 py-3 text-right">Views</th>
                <th className="px-4 py-3 text-right">Outbound clicks</th>
                <th className="px-4 py-3 text-right">Clicks / views</th>
              </tr>
            </thead>
            <tbody>
              {stats.rows.map(row => (
                <tr key={row.spot_id} className="border-b last:border-b-0">
                  <td className="px-4 py-3 font-bold">
                    <Link href={`/gym/${slugify(row.name || "gym")}-${row.spot_id}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                      {row.name || `Gym ${row.spot_id}`}
                    </Link>
                    <Link href={`/admin/traffic/${row.spot_id}?period=${period}`} className="mt-1 block w-fit text-xs font-bold text-[#657B00] underline">
                      Outreach report
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[#555]">{[row.city, row.country_full].filter(Boolean).join(", ") || "—"}</td>
                  <td className="px-4 py-3 text-[#555]">{row.chain || "—"}</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">{count(row.views)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{count(row.clicks)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{rate(row.clicks, row.views)}</td>
                </tr>
              ))}
              {stats.rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-[#555]">No matching profile activity in this period.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#555]">
          <span>{count(stats.matching_rows)} matching gyms · Page {page} of {pages}</span>
          <div className="flex gap-2">
            {page > 1 && <Link href={pageHref(page - 1)} className="rounded-lg border bg-white px-4 py-2 font-bold text-[#111]">Previous</Link>}
            {page < pages && <Link href={pageHref(page + 1)} className="rounded-lg border bg-white px-4 py-2 font-bold text-[#111]">Next</Link>}
          </div>
        </div>
      </div>
    </main>
  );
}
