import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import { getChain, CHAINS } from "@/lib/chains";
import { getChainGyms, paidPrice, type ChainGym } from "@/lib/chainGyms";
import { slugify } from "@/lib/slugify";
import { visitorPassLabel, weekPrice } from "@/lib/visitorPass";

export const revalidate = 86400;
export const dynamicParams = true;
// Generate the pages on first visit, rather than doing extra DB work at build time.
export function generateStaticParams() { return []; }

type Props = { params: Promise<{ slug: string }> };

type CountryGroup = {
  code: string;
  name: string;
  gyms: ChainGym[];
  prices: Map<string, number[]>;
};

const amount = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);

function groupByCountry(gyms: ChainGym[]): CountryGroup[] {
  const groups = new Map<string, CountryGroup>();
  for (const gym of gyms) {
    const code = (gym.country || "").toUpperCase();
    const group = groups.get(code) || { code, name: gym.country_full || code || "Other", gyms: [], prices: new Map<string, number[]>() };
    group.gyms.push(gym);
    const value = paidPrice(gym);
    if (value !== null) {
      const currency = gym.currency!.trim().toUpperCase();
      const prices = group.prices.get(currency) || [];
      prices.push(value);
      group.prices.set(currency, prices);
    }
    groups.set(code, group);
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function priceRange(prices: number[], currency: string) {
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? `${amount(min)} ${currency}` : `${amount(min)}–${amount(max)} ${currency}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const chain = getChain(slug);
  if (!chain) notFound();
  return {
    title: `${chain.name} Day Pass: Prices & Gym Locations`,
    description: `Compare recorded ${chain.name} day-pass prices by country and club. Find single-visit options, weekly passes, introductory offers and local gym listings on DayPassGyms.`,
    alternates: { canonical: `/chains/${chain.slug}` },
  };
}

export default async function ChainPage({ params }: Props) {
  const { slug } = await params;
  const chain = getChain(slug);
  if (!chain) notFound();
  const gyms = await getChainGyms(slug);
  if (!gyms.length) notFound();
  const groups = groupByCountry(gyms);
  const paidCount = gyms.filter((gym) => paidPrice(gym) !== null).length;
  const weekCount = gyms.filter((gym) => weekPrice(gym) !== null).length;
  const trialCount = gyms.filter((gym) => gym.free_trial === true).length;
  const singleRange = groups.length === 1 && groups[0].prices.size === 1
    ? [...groups[0].prices].map(([currency, prices]) => priceRange(prices, currency))[0]
    : null;

  return (
    <>
      <main className="min-h-screen bg-[#F7F7F5] font-[family-name:var(--font-space)]">
        <section className="bg-[#0C0C0C]">
          <div className="mx-auto max-w-7xl px-6 py-5">
            <Header />
            <div className="pb-14 pt-10">
              <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[#AAA]"><Link href="/" className="hover:underline">Home</Link> / <Link href="/chains" className="hover:underline">Gym chains</Link> / {chain.name}</nav>
              <h1 className="text-4xl font-extrabold tracking-tight text-white md:text-6xl">{chain.name}<br /><span className="text-[#C8F135]">day passes.</span></h1>
              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-[#AAA]">{chain.intro}</p>
              <div className="mt-7 flex flex-wrap gap-3 text-sm">
                <span className="rounded-lg bg-[#C8F135] px-4 py-2 font-bold text-[#0C0C0C]">{gyms.length} listed gyms</span>
                <span className="rounded-lg border border-[#444] px-4 py-2 text-white">{groups.length} {groups.length === 1 ? "country" : "countries"}</span>
                {singleRange && <span className="rounded-lg border border-[#444] px-4 py-2 text-white">Listed prices: {singleRange}</span>}
              </div>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-6 py-10 text-[#0C0C0C]">
          <h2 className="text-2xl font-extrabold">How much is a {chain.name} day pass?</h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#555]">Our directory has {paidCount} {paidCount === 1 ? "location" : "locations"} with a recorded paid single-visit price{trialCount > 0 ? ` and ${trialCount} with a recorded free-trial offer (some locations may have both)` : ""}. {weekCount > 0 && `${weekCount} locations also have a recorded weekly price. `}The prices below are based on listed clubs only, not a universal brand tariff. Offers, taxes and visitor eligibility can change.</p>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-[#DDDDD6] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F1F1EC]"><tr><th scope="col" className="p-4">Country</th><th scope="col" className="p-4">Listed day-pass prices</th><th scope="col" className="p-4 text-right">Gyms</th></tr></thead>
              <tbody>
                {groups.map((group) => (
                  <tr key={group.code} className="border-t border-[#E8E8E0]">
                    <td className="p-4 font-bold"><a href={`#country-${group.code || "other"}`} className="hover:underline">{group.name}</a></td>
                    <td className="p-4">
                      {group.prices.size > 0 ? [...group.prices].map(([currency, prices]) => <div key={currency}>{priceRange(prices, currency)} <span className="text-xs text-[#666]">({prices.length} {prices.length === 1 ? "gym" : "gyms"})</span></div>) : group.gyms.some(gym => weekPrice(gym) !== null) ? "Weekly passes listed (no daily price recorded)" : "Free-trial listings only"}
                    </td>
                    <td className="p-4 text-right">{group.gyms.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mt-12 text-2xl font-extrabold">Find {chain.name} gym locations</h2>
          <p className="mt-2 text-sm text-[#555]">Expand a country and open a gym to see its local access conditions, facilities and source links.</p>
          <div className="mt-6 space-y-4">
            {groups.map((group) => (
              <details id={`country-${group.code || "other"}`} key={group.code} open={groups.length === 1 ? true : undefined} className="scroll-mt-4 rounded-2xl border border-[#DDDDD6] bg-white">
                <summary className="cursor-pointer p-5 text-lg font-bold">{group.name} <span className="ml-2 text-sm font-normal text-[#666]">{group.gyms.length} gyms</span></summary>
                <div className="grid gap-3 border-t border-[#E8E8E0] p-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[...group.gyms].sort((a, b) => (a.city || "").localeCompare(b.city || "") || a.name.localeCompare(b.name) || a.id - b.id).map((gym) => {
                    const value = paidPrice(gym);
                    return (
                      <Link key={gym.id} href={`/gym/${slugify(gym.name)}-${gym.id}`} className="rounded-xl border border-[#DDDDD6] p-4 transition hover:border-[#92988C]">
                        <h3 className="font-bold">{gym.name}</h3>
                        <p className="mt-1 text-xs text-[#555]">{[gym.city, gym.state_code].filter(Boolean).join(", ") || group.name}</p>
                        <p className="mt-3 text-sm font-bold">{visitorPassLabel(gym)}</p>
                        {(value !== null || weekPrice(gym) !== null) && gym.free_trial === true && <p className="mt-1 text-xs text-[#555]">Free trial also listed</p>}
                        {gym.price_verified_at && <p className="mt-2 text-xs text-[#666]">Price / offer last checked: {gym.price_verified_at.slice(0, 10)}</p>}
                      </Link>
                    );
                  })}
                </div>
              </details>
            ))}
          </div>
          <div className="mt-12 rounded-2xl border border-[#DDDDD6] bg-white p-6">
            <h2 className="text-xl font-extrabold">Before you visit</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#555]">Confirm the current price, whether an ID or advance booking is required, and which hours are available to non-members. Free trials may be restricted to eligible new customers. DayPassGyms is independent and is not the official {chain.name} website.</p>
          </div>
          <h2 className="mt-12 text-xl font-extrabold">Compare other gym chains</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {CHAINS.filter((item) => item.slug !== slug).map((item) => <Link key={item.slug} href={`/chains/${item.slug}`} className="rounded-lg border border-[#DDDDD6] bg-white px-4 py-2 text-sm font-semibold hover:border-[#92988C]">{item.name}</Link>)}
          </div>
          <Link href="/chains" className="mt-6 inline-block text-sm font-bold hover:underline">← All gym chains</Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
