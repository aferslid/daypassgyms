import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isAdminSession } from "@/lib/adminSession";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { slugify } from "@/lib/slugify";
import AdminNav from "@/app/components/AdminNav";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const statuses = ["not_requested", "pending", "in_discussion", "accepted", "declined"] as const;
type Status = typeof statuses[number];
const labels: Record<Status, string> = {
  not_requested: "Not requested", pending: "Awaiting reply", in_discussion: "In discussion", accepted: "Accepted", declined: "Declined",
};
const control = "min-h-10 rounded-lg border border-[#D6D6D0] bg-white px-3 py-2 text-sm text-[#111]";
type Gym = { id: number; name: string; city: string | null; country_full: string | null; chain: string | null };
type Tracking = { spot_id: number; partnership_status: Status; partnership_scope: "gym" | "chain"; requested_at: string | null; notes: string | null; status_updated_at: string };
type Row = { gym: Gym; tracking: Tracking | null };
const fields = "id,name,city,country_full,chain";
const trackingFields = "spot_id,partnership_status,partnership_scope,requested_at,notes,status_updated_at";
const asStatus = (value: string): value is Status => statuses.includes(value as Status);
const queryValue = (x: string | string[] | undefined) => Array.isArray(x) ? x[0] ?? "" : x ?? "";
const pageSize = 50;
function dateIsValid(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
}

async function saveStatus(form: FormData) {
  "use server";
  if (!(await isAdminSession())) redirect("/admin");
  const id = Number(form.get("spot_id"));
  const status = String(form.get("status") ?? "");
  const scope = String(form.get("scope") ?? "");
  const requested = String(form.get("requested_at") ?? "").trim();
  const notes = String(form.get("notes") ?? "").trim();
  if (!Number.isSafeInteger(id) || id <= 0 || !asStatus(status) ||
      (scope !== "gym" && scope !== "chain") || (requested && !dateIsValid(requested)) || notes.length > 2000) {
    throw new Error("Invalid partnership details.");
  }
  const { error } = await supabaseAdmin.from("gym_partnerships").upsert({
    spot_id: id, partnership_status: status, partnership_scope: scope,
    requested_at: requested || null, notes: notes || null, status_updated_at: new Date().toISOString(),
  }, { onConflict: "spot_id" });
  if (error) throw new Error("Could not save partnership status.");
  revalidatePath("/admin/partnerships");
}

export default async function AdminPartnershipsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await isAdminSession())) redirect("/admin");
  const params = await searchParams;
  const search = queryValue(params.q).trim().slice(0, 120);
  const statusParam = queryValue(params.status);
  const status = asStatus(statusParam) ? statusParam : "";
  const rawPage = Number(queryValue(params.page));
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 100000) : 1;
  const offset = (page - 1) * pageSize;
  const totals = await Promise.all(statuses.map(async s => {
    const { count, error } = await supabaseAdmin.from("gym_partnerships").select("spot_id", { count: "exact", head: true }).eq("partnership_status", s);
    if (error) throw new Error("Could not load partnership counts.");
    return { status: s, count: count ?? 0 };
  }));
  const directory = await supabaseAdmin.from("spots").select("id", { count: "exact", head: true });
  if (directory.error || directory.count === null) throw new Error("Could not load directory count.");
  const untracked = Math.max(0, directory.count - totals.reduce((sum, item) => sum + item.count, 0));
  let rows: Row[] = [];
  let total = 0;
  if (search) {
    // Search gym names (or an exact numeric ID) without fetching the entire directory.
    let q = supabaseAdmin.from("spots").select(fields, { count: "exact" });
    if (/^\d+$/.test(search) && Number.isSafeInteger(Number(search))) q = q.eq("id", Number(search));
    else q = q.ilike("name", `%${search}%`);
    const result = await q.order("name").order("id").range(offset, offset + pageSize - 1);
    if (result.error) throw new Error("Could not search gyms.");
    const gyms = (result.data ?? []) as Gym[];
    total = result.count ?? 0;
    const records = gyms.length ? await supabaseAdmin.from("gym_partnerships").select(trackingFields).in("spot_id", gyms.map(gym => gym.id)) : { data: [], error: null };
    if (records.error) throw new Error("Could not load partnership records.");
    const byId = new Map((records.data as Tracking[] ?? []).map(record => [record.spot_id, record]));
    rows = gyms.map(gym => ({ gym, tracking: byId.get(gym.id) ?? null }));
  } else {
    let q = supabaseAdmin.from("gym_partnerships").select(`${trackingFields},spots!inner(${fields})`, { count: "exact" });
    if (status) q = q.eq("partnership_status", status);
    const result = await q.order("status_updated_at", { ascending: false }).order("spot_id").range(offset, offset + pageSize - 1);
    if (result.error) throw new Error("Could not load partnership records.");
    total = result.count ?? 0;
    rows = (result.data ?? []).map(raw => {
      const row = raw as unknown as Tracking & { spots: Gym | Gym[] };
      return { gym: Array.isArray(row.spots) ? row.spots[0] : row.spots, tracking: row };
    }).filter(row => !!row.gym);
  }
  const href = (target: number) => `/admin/partnerships?${new URLSearchParams({ q: search, status, page: String(target) })}`;
  return (
    <main className="min-h-screen bg-[#F7F7F5] p-6 text-[#111] md:p-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-4xl font-black tracking-tight">Partnerships</h1><p className="mt-2 text-sm text-[#555]">Private outreach status and follow-up notes.</p></div><AdminNav /></header>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <section className="rounded-xl border border-[#E3E3DD] bg-white p-4"><p className="text-sm font-bold text-[#555]">Not tracked / unknown</p><p className="mt-2 text-3xl font-black tabular-nums">{untracked.toLocaleString("en-GB")}</p></section>
          {totals.map(item => <Link key={item.status} href={`/admin/partnerships?status=${item.status}`} className={`rounded-xl border bg-white p-4 ${!search && status === item.status ? "border-[#657B00]" : "border-[#E3E3DD]"}`}><p className="text-sm font-bold text-[#555]">{labels[item.status]}</p><p className="mt-2 text-3xl font-black tabular-nums">{item.count}</p></Link>)}
        </div>
        <p className="mt-3 text-xs text-[#555]">Counts are tracked gym listings, not unique emails (a chain can cover several listings). “Not requested” is an explicitly recorded status. “Not tracked / unknown” means no partnership record exists yet; check outreach history before contacting these gyms.</p>
        <form action="/admin/partnerships" method="get" className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
          <label className="min-w-[220px] flex-1 text-sm font-bold">Find any gym<input name="q" maxLength={120} defaultValue={search} placeholder="Gym name or ID" className={`mt-1 block w-full ${control}`} /></label>
          <button className="min-h-10 rounded-lg bg-[#C8F135] px-5 text-sm font-extrabold">Search</button>
          <Link href="/admin/partnerships" className="min-h-10 rounded-lg border px-4 py-2 text-sm font-bold">All tracked</Link>
        </form>
        <div className="mt-5 space-y-3">
          {rows.map(({ gym, tracking }) => <article key={gym.id} className="rounded-xl border border-[#E3E3DD] bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><Link className="font-extrabold hover:underline" href={`/gym/${slugify(gym.name)}-${gym.id}`} target="_blank" rel="noopener noreferrer">{gym.name}</Link><p className="mt-1 text-sm text-[#555]">{[gym.city, gym.country_full, gym.chain].filter(Boolean).join(" · ")}</p></div>
              <span className="rounded-full bg-[#F2F2F0] px-3 py-1 text-xs font-bold">{tracking ? labels[tracking.partnership_status] : "Not tracked (unknown)"}</span>
            </div>
            <form action={saveStatus} className="mt-4 flex flex-wrap items-end gap-3">
              <input type="hidden" name="spot_id" value={gym.id} />
              <label className="text-xs font-bold">Status<select required name="status" defaultValue={tracking?.partnership_status ?? ""} className={`mt-1 block ${control}`}><option disabled value="">Choose status</option>{statuses.map(s => <option key={s} value={s}>{labels[s]}</option>)}</select></label>
              <label className="text-xs font-bold">Scope<select name="scope" defaultValue={tracking?.partnership_scope ?? "gym"} className={`mt-1 block ${control}`}><option value="gym">Gym</option><option value="chain">Chain</option></select></label>
              <label className="text-xs font-bold">Request date<input type="date" name="requested_at" defaultValue={tracking?.requested_at ?? ""} className={`mt-1 block ${control}`} /></label>
              <label className="min-w-[220px] flex-1 text-xs font-bold">Notes<textarea name="notes" maxLength={2000} rows={2} defaultValue={tracking?.notes ?? ""} className={`mt-1 block w-full ${control}`} /></label>
              <button className="min-h-10 rounded-lg bg-[#111] px-5 text-sm font-bold text-white">Save</button>
            </form>
          </article>)}
          {!rows.length && <div className="rounded-xl border bg-white p-6 text-sm text-[#555]">No matching gyms. Search by gym name to start tracking a new prospect.</div>}
        </div>
        <div className="mt-4 flex items-center justify-between text-sm text-[#555]"><span>{total.toLocaleString("en-GB")} results · Page {page}</span><div className="flex gap-2">{page > 1 && <Link className="rounded-lg border bg-white px-4 py-2" href={href(page - 1)}>Previous</Link>}{page * pageSize < total && <Link className="rounded-lg border bg-white px-4 py-2" href={href(page + 1)}>Next</Link>}</div></div>
      </div>
    </main>
  );
}
