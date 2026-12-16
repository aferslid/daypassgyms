import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { slugify } from "@/lib/slugify";
import AdminNav from "@/app/components/AdminNav";

type ClickStatsRow = {
  spot_id: number;
  name: string | null;
  city: string | null;
  country_full: string | null;
  total_clicks: number | string | null;
  google_maps_clicks: number | string | null;
  website_clicks: number | string | null;
  instagram_clicks: number | string | null;
  clicks_7d: number | string | null;
  clicks_30d: number | string | null;
  last_click_at: string | null;
  phone_clicks: number | string | null;
  facebook_clicks: number | string | null;
  partner_clicks: number | string | null;
  unique_visitors: number | string | null;
};

type GlobalClickStatsRow = Pick<ClickStatsRow,
  "total_clicks" | "unique_visitors" | "clicks_7d" | "clicks_30d" |
  "google_maps_clicks" | "website_clicks" | "instagram_clicks" |
  "phone_clicks" | "facebook_clicks" | "partner_clicks"
> & { gyms_clicked: number | string | null };

function n(value: number | string | null | undefined) {
  return Number(value || 0);
}

export default async function AdminClicksPage() {
  const cookieStore = await cookies();
  const isAdmin = cookieStore.get("admin_auth")?.value === "true";

  if (!isAdmin) {
    redirect("/admin");
  }

  // Fetch server-side totals separately from the paginated per-gym rows.
  const { data: globalData, error: globalError } = await supabaseAdmin
    .from("outbound_click_global_stats")
    .select("*")
    .single();

  if (globalError || !globalData) {
    throw new Error(`Could not load global click stats: ${globalError?.message ?? "No data"}`);
  }

  const stats: ClickStatsRow[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabaseAdmin
      .from("outbound_click_stats")
      .select("*")
      .order("spot_id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(`Could not load click stats: ${error.message}`);
    const rows = (data || []) as ClickStatsRow[];
    stats.push(...rows);
    if (rows.length < pageSize) break;
  }
  stats.sort((a, b) => n(b.total_clicks) - n(a.total_clicks) || a.spot_id - b.spot_id);

  const globalStats = globalData as GlobalClickStatsRow;
  const uniqueVisitors = n(globalStats.unique_visitors);
  const totalClicks = n(globalStats.total_clicks);
  const clicks7d = n(globalStats.clicks_7d);
  const clicks30d = n(globalStats.clicks_30d);
  const gymsClicked = n(globalStats.gyms_clicked);
  const googleMapsClicks = n(globalStats.google_maps_clicks);
  const websiteClicks = n(globalStats.website_clicks);
  const instagramClicks = n(globalStats.instagram_clicks);
  const phoneClicks = n(globalStats.phone_clicks);
  const facebookClicks = n(globalStats.facebook_clicks);
  const partnerClicks = n(globalStats.partner_clicks);

  return (
    <main className="min-h-screen bg-[#F7F7F5] p-6 md:p-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#7E9700]">
              DayPassGyms Admin
            </p>

            <h1 className="mt-2 text-4xl font-black">
              Outbound clicks
            </h1>

            <p className="mt-2 text-sm text-[#777]">
              Track outbound actions from DayPassGyms. These are not site visits or confirmed bookings.
            </p>
            <a href="/admin/traffic" className="mt-2 inline-block text-sm font-bold text-[#657B00] underline">View gym profile traffic and matched outbound clicks →</a>
          </div>

          <AdminNav />
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">
              Total clicks
            </p>
            <p className="mt-2 text-3xl font-black">
              {totalClicks.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">
              Last 7 days
            </p>
            <p className="mt-2 text-3xl font-black">
              {clicks7d.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">
              Last 30 days
            </p>
            <p className="mt-2 text-3xl font-black">
              {clicks30d.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">
              Gyms clicked
            </p>
            <p className="mt-2 text-3xl font-black">
              {gymsClicked.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">
                Unique browsers
            </p>
            <p className="mt-2 text-3xl font-black">
                {uniqueVisitors.toLocaleString()}
            </p>
            </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">
              Google Maps
            </p>
            <p className="mt-2 text-2xl font-black">
              {googleMapsClicks.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">
              Websites
            </p>
            <p className="mt-2 text-2xl font-black">
              {websiteClicks.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">
              Instagram
            </p>
            <p className="mt-2 text-2xl font-black">
              {instagramClicks.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">
                Phone
            </p>
            <p className="mt-2 text-2xl font-black">
                {phoneClicks.toLocaleString()}
            </p>
            </div>
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">Facebook</p>
            <p className="mt-2 text-2xl font-black">{facebookClicks.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-bold uppercase text-[#666]">Partner links</p>
            <p className="mt-2 text-2xl font-black">{partnerClicks.toLocaleString()}</p>
          </div>
        </div>

        <div className="mt-8 overflow-x-auto rounded-2xl border bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-[#F2F2F0]">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Gym</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Unique</th>
                <th className="px-4 py-3">Maps</th>
                <th className="px-4 py-3">Website</th>
                <th className="px-4 py-3">Instagram</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Facebook</th>
                <th className="px-4 py-3">Partners</th>
                <th className="px-4 py-3">7d</th>
                <th className="px-4 py-3">30d</th>
                <th className="px-4 py-3">Last click</th>
              </tr>
            </thead>

            <tbody>
              {stats.map((row, index) => (
                <tr
                  key={row.spot_id}
                  className="border-b last:border-b-0"
                >
                  <td className="px-4 py-3 text-[#666]">
                    {index + 1}
                  </td>

                  <td className="px-4 py-3 font-bold">
                    <a
                    href={`/gym/${slugify(row.name || "gym")}-${row.spot_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                    >
                    {row.name || `Gym ${row.spot_id}`}
                    </a>
                  </td>

                  <td className="px-4 py-3 text-[#666]">
                    {[row.city, row.country_full]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </td>

                  <td className="px-4 py-3 font-black">
                    {n(row.total_clicks)}
                  </td>

                  <td className="px-4 py-3">
                    {n(row.unique_visitors)}
                    </td>

                  <td className="px-4 py-3">
                    {n(row.google_maps_clicks)}
                  </td>

                  <td className="px-4 py-3">
                    {n(row.website_clicks)}
                  </td>

                  <td className="px-4 py-3">
                    {n(row.instagram_clicks)}
                  </td>

                  <td className="px-4 py-3">
                    {n(row.phone_clicks)}
                  </td>

                  <td className="px-4 py-3">{n(row.facebook_clicks)}</td>
                  <td className="px-4 py-3">{n(row.partner_clicks)}</td>

                  <td className="px-4 py-3">
                    {n(row.clicks_7d)}
                  </td>

                  <td className="px-4 py-3">
                    {n(row.clicks_30d)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-[#777]">
                    {row.last_click_at
                      ? new Date(row.last_click_at).toLocaleString("en-GB")
                      : "—"}
                  </td>
                </tr>
              ))}

              {stats.length === 0 && (
                <tr>
                  <td
                    colSpan={14}
                    className="px-4 py-10 text-center text-[#666]"
                  >
                    No outbound clicks yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}