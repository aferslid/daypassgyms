import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isAdminSession } from "@/lib/adminSession";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { slugify } from "@/lib/slugify";
import AdminNav from "@/app/components/AdminNav";
import CopyOutreachReport from "@/app/components/CopyOutreachReport";
import { allowedEventTypes, eventLabels, getReportBounds, parsePeriod, makeOutreachReport, formatReportPeriod, type ActionCounts } from "@/lib/gymImpact";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Props = {
  params: Promise<{ spotId: string }>;
  searchParams: Promise<{ period?: string | string[] }>;
};

const count = (value: number) => value.toLocaleString("en-GB");

export default async function GymImpactPage({ params, searchParams }: Props) {
  // Authenticate before reading any private activity data.
  if (!await isAdminSession()) redirect("/admin");
  const { spotId: rawId } = await params;
  if (!/^\d+$/.test(rawId)) notFound();
  const spotId = Number(rawId);
  if (!Number.isSafeInteger(spotId) || spotId <= 0) notFound();

  const { period: input } = await searchParams;
  const period = parsePeriod(Array.isArray(input) ? input[0] : input);

  const [gymResult, trackingResult] = await Promise.all([
    supabaseAdmin.from("spots").select("id, name, city, country_full").eq("id", spotId).maybeSingle(),
    supabaseAdmin.from("gym_profile_tracking_state").select("started_at").eq("singleton", true).maybeSingle(),
  ]);
  if (gymResult.error || trackingResult.error) throw new Error("Could not load gym report.");
  if (!gymResult.data) notFound();

  const gym = gymResult.data;
  const now = new Date();
  const bounds = trackingResult.data?.started_at
    ? getReportBounds(trackingResult.data.started_at, period, now)
    : null;
  let views = 0;
  let actions: ActionCounts | null = null;
  let unavailable = false;
  if (bounds) {
    // Daily count rows contain no individual visitor identifiers.
    const actionResults = await Promise.all(allowedEventTypes.map(type =>
      supabaseAdmin.from("outbound_clicks").select("id", { count: "exact", head: true })
        .eq("spot_id", spotId).eq("event_type", type)
        .gte("created_at", bounds.since).lt("created_at", bounds.until)
    ));

    if (actionResults.some(result => result.error || result.count === null)) {
      unavailable = true;
    } else {
      actions = Object.fromEntries(allowedEventTypes.map((type, i) => [type, actionResults[i].count ?? 0])) as ActionCounts;
    }

    for (let offset = 0; ; offset += 500) {
      const result = await supabaseAdmin.from("gym_view_daily")
        .select("view_date, views").eq("spot_id", spotId)
        .gte("view_date", bounds.firstDay).lte("view_date", bounds.lastDay)
        .order("view_date", { ascending: true }).range(offset, offset + 499);
      if (result.error) {
        unavailable = true;
        break;
      }
      const rows = result.data ?? [];
      for (const row of rows) views += Number(row.views);
      if (rows.length < 500) break;
    }
  }

  const name = gym.name || "Gym " + spotId;
  const profilePath = "/gym/" + slugify(name) + "-" + spotId;
  const profileUrl = "https://www.daypassgyms.com" + profilePath;
  const channelCounts = actions;
  const total = channelCounts ? allowedEventTypes.reduce((sum, type) => sum + channelCounts[type], 0) : 0;
  const report = bounds && channelCounts && !unavailable
    ? makeOutreachReport({ gymName: name, profileUrl, ...bounds, views, actions: channelCounts })
    : null;
  const periodHref = (value: string) => "/admin/traffic/" + spotId + "?period=" + value;

  return <main className="min-h-screen bg-[#F7F7F5] p-6 text-[#111] md:p-10">
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={"/admin/traffic?period=" + period} className="text-sm font-bold text-[#657B00] underline">← Profile traffic</Link>
          <h1 className="mt-2 text-3xl font-black tracking-tight">{name}</h1>
          <p className="mt-1 text-sm text-[#555]">{[gym.city, gym.country_full].filter(Boolean).join(", ")}</p>
          <Link href={profilePath} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-bold underline">Open gym profile</Link>
          <Link href={`/admin/partnerships?q=${spotId}`} className="ml-3 text-sm font-bold text-[#657B00] underline">Track partnership</Link>
        </div>
        <AdminNav />
      </header>

      <div className="flex flex-wrap items-center gap-2" aria-label="Reporting period">
        {([["7","7 days"],["30","30 days"],["all","Since tracking began"]] as const).map(([key,label]) =>
          <Link key={key} href={periodHref(key)} aria-current={period === key ? "page" : undefined}
            className={`min-h-11 rounded-lg border px-4 py-3 text-sm font-bold ${period === key ? "border-[#111] bg-[#111] text-white" : "border-[#D6D6D0] bg-white hover:bg-[#F2F2F0]"}`}>
            {label}
          </Link>
        )}
      </div>

      {!bounds ? <p className="rounded-xl border bg-white p-5 text-sm text-[#555]">Waiting for the first recorded profile view. No comparable report is available yet.</p>
      : unavailable || !channelCounts || !report ? <p role="alert" className="rounded-xl border bg-white p-5 text-sm font-bold">Activity could not be loaded. Refresh before sharing a report; missing data is not zero.</p>
      : <>
        <p className="text-sm text-[#555]">{formatReportPeriod(bounds.since, bounds.until)}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E3E3DD] bg-white p-5">
            <h2 className="text-sm font-bold text-[#555]">Profile views</h2>
            <p className="mt-2 text-4xl font-black tabular-nums">{count(views)}</p>
          </div>
          <div className="rounded-xl border border-[#E3E3DD] bg-white p-5">
            <h2 className="text-sm font-bold text-[#555]">Outbound link clicks</h2>
            <p className="mt-2 text-4xl font-black tabular-nums">{count(total)}</p>
          </div>
        </div>
        <section className="rounded-xl border border-[#E3E3DD] bg-white p-5">
          <h2 className="text-xl font-black">Click breakdown</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {allowedEventTypes.map(type => <div key={type} className="rounded-lg border border-[#E3E3DD] p-3">
              <dt className="text-sm font-bold text-[#555]">{eventLabels[type]}</dt><dd className="mt-1 text-2xl font-black tabular-nums">{count(channelCounts[type])}</dd>
            </div>)}
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-[#555]">Views can include repeat visits. Clicks can come from the gym profile or direct links on the map. Neither metric confirms a gym visit or booking. Historical activity may include administrator visits before filtering was corrected.</p>
        </section>
        <section className="rounded-xl border border-[#E3E3DD] bg-white p-5">
          <h2 className="mb-4 text-xl font-black">Outreach report</h2>
          {views === 0 && total === 0 ? <p className="text-sm text-[#555]">No measured activity in this period. Consider selecting a longer period before contacting the gym.</p> : <CopyOutreachReport text={report} />}
        </section>
      </>}
    </div>
  </main>;
}
