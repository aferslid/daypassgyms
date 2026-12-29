import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import { CHAINS } from "@/lib/chains";
import { getChainVisitorPolicies } from "@/lib/chainVisitorPolicies";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Gym Day Passes by Chain – Compare Visitor Prices",
  description: "Compare gym day passes at EōS Fitness, Snap Fitness, Anytime Fitness, Basic-Fit, Smart Fit and other gym chains. Browse individual locations and local prices.",
  alternates: { canonical: "/chains" },
};

export default function ChainsPage() {
  return (
    <>
      <main className="min-h-screen bg-[#F7F7F5] font-[family-name:var(--font-space)]">
        <section className="bg-[#0C0C0C]">
          <div className="mx-auto max-w-7xl px-6 py-5">
            <Header />
            <div className="pb-14 pt-14">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">Browse by gym brand</p>
              <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white md:text-6xl">Gym day passes<br /><span className="text-[#C8F135]">by chain.</span></h1>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#AAA]">Find single-visit gym prices by brand, country and location. Compare the prices recorded in our directory without assuming every club offers the same visitor deal.</p>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-6 py-12">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="text-2xl font-extrabold text-[#0C0C0C]">Explore gym chains</h2>
            <Link href="/gyms" className="text-sm font-bold text-[#333] hover:underline">Browse by country →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...CHAINS].sort((a, b) => a.name.localeCompare(b.name)).map((chain) => (
              <Link key={chain.slug} href={`/chains/${chain.slug}`} className="rounded-2xl border border-[#DDDDD6] bg-white p-6 text-[#0C0C0C] transition hover:border-[#92988C]">
                <h3 className="text-xl font-extrabold">{chain.name}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#555]">{chain.intro}</p>
                <p className="mt-5 text-sm font-bold">{getChainVisitorPolicies(chain.slug).length > 0 ? "Compare prices & visitor access →" : "Compare day-pass prices →"}</p>
              </Link>
            ))}
          </div>
          <p className="mt-8 text-sm text-[#555]">DayPassGyms is an independent directory. Brand names identify the listed gyms and do not imply an official partnership.</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
