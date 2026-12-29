import { redirect } from "next/navigation";
import Link from "next/link";
import { isAdminSession } from "@/lib/adminSession";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import AdminNav from "@/app/components/AdminNav";
import { accessLabel, locationKey, type InstagramGym } from "@/lib/instagramContent";
import Studio from "./Studio";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = { title: "Instagram studio", robots: { index: false, follow: false } };
const fields = "id,name,city,country,country_full,state_code,chain,day_pass_price,currency,free_trial,free_trial_duration,day_pass_note,access_gender,price_verified_at,shower,locker,wifi,instagram_url";
const value = (v: string | string[] | undefined) => typeof v === "string" ? v.trim() : "";

export default async function InstagramPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!await isAdminSession()) redirect("/admin");
  const params = await searchParams;
  const city = value(params.city).slice(0, 100);
  const country = value(params.country).toUpperCase().slice(0, 2);
  let rows: InstagramGym[] = [];
  let error = "";
  let truncated = false;
  if (city) {
    if (/[%_*\\]/.test(city) || (country && !/^[A-Z]{2}$/.test(country))) {
      error = "Enter an exact city name and an optional two-letter country code.";
    } else {
      let q = supabaseAdmin.from("spots").select(fields).ilike("city", city).eq("type", "gym");
      if (country) q = q.eq("country", country);
      const result = await q.order("price_verified_at", { ascending: false, nullsFirst: false }).order("id").limit(501);
      if (result.error) error = "Could not load gyms. Please try again.";
      else {
        truncated = (result.data?.length ?? 0) > 500;
        rows = (result.data ?? []).slice(0, 500).filter(g => g.city && g.country && g.name && accessLabel(g as InstagramGym)) as InstagramGym[];
      }
    }
  }
  const groups = new Map<string, InstagramGym[]>();
  for (const row of rows) {
    const k = locationKey(row);
    groups.set(k, [...(groups.get(k) || []), row]);
  }
  const today = new Date().toISOString().slice(0, 10);
  return <main className="min-h-screen bg-[#F7F7F5] px-4 py-6 text-[#111] sm:px-8">
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminNav />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-extrabold text-[#526700]">SOCIAL CONTENT</p><h1 className="mt-1 text-4xl font-black tracking-tight">Instagram studio</h1><p className="mt-2 text-sm text-[#555]">Turn real gym access data into ready-to-share travel guides.</p></div>
        <a href="https://www.instagram.com/daypassgyms/" target="_blank" rel="noopener noreferrer" className="rounded-lg border bg-white px-4 py-3 text-sm font-bold">Open Instagram ↗</a>
      </header>
      <section className="rounded-2xl border bg-white p-4 sm:p-5">
        <form action="/admin/instagram" method="get" className="flex flex-wrap items-end gap-3">
          <label className="min-w-[180px] flex-1 text-sm font-bold">City <input name="city" required maxLength={100} defaultValue={city} placeholder="e.g. Seoul" className="mt-1 block w-full rounded-lg border px-3 py-3 font-normal"/></label>
          <label className="w-36 text-sm font-bold">Country (optional)<input name="country" maxLength={2} defaultValue={country} placeholder="KR" className="mt-1 block w-full rounded-lg border px-3 py-3 font-normal uppercase"/></label>
          <button className="rounded-lg bg-[#C8F135] px-5 py-3 font-bold">Find gyms</button>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs"><span className="text-[#555]">Try:</span>{[["Seoul","KR"],["Bangkok","TH"],["Cape Town","ZA"],["Tokyo","JP"],["Lisbon","PT"]].map(([c,code])=><Link className="rounded-full border px-3 py-1.5 font-bold hover:bg-[#F2F2F0]" key={code} href={`/admin/instagram?${new URLSearchParams({city:c,country:code})}`}>{c}</Link>)}</div>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        {truncated && <p className="mt-3 text-sm text-[#555]">Showing up to 500 matches; narrow by country for more precise results.</p>}
        {!error && city && !rows.length && <p className="mt-3 text-sm text-[#555]">No gyms with a listed visitor price or explicit free trial matched this exact city. Try its directory name.</p>}
      </section>
      {groups.size > 0 && <Studio key={city+"|"+country} groups={[...groups].map(([key, gyms])=>({key, label:[gyms[0].city, gyms[0].state_code, gyms[0].country_full || gyms[0].country].filter(Boolean).join(", "), gyms}))} today={today}/>}
      {!city && <section className="grid gap-4 sm:grid-cols-2"><div className="rounded-2xl bg-[#111] p-6 text-white"><p className="text-xs font-bold tracking-widest text-[#C8F135]">CITY GUIDE</p><h2 className="mt-4 text-4xl font-black">Train anywhere.</h2><p className="mt-3 text-sm text-[#ddd]">Build a cover, one gym card per selected listing and a final call to action.</p></div><div className="rounded-2xl bg-[#C8F135] p-6"><p className="text-xs font-bold tracking-widest">GYM SPOTLIGHT</p><h2 className="mt-4 text-4xl font-black">One gym. Real prices.</h2><p className="mt-3 text-sm">Create an individual post with visitor prices, facilities and a copyable caption.</p></div></section>}
    </div>
  </main>;
}
