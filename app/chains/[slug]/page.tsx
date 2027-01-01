import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import { getChain, CHAINS } from "@/lib/chains";
import { getChainVisitorPolicies, CHAIN_POLICY_CHECKED_AT } from "@/lib/chainVisitorPolicies";
import { getChainGyms, paidPrice, type ChainGym } from "@/lib/chainGyms";
import { slugify } from "@/lib/slugify";
import { formatPassAmount, monthPrice, weekPrice } from "@/lib/visitorPass";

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
  weekPrices: Map<string, number[]>;
  monthPrices: Map<string, number[]>;
};

const amount = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);

function groupByCountry(gyms: ChainGym[]): CountryGroup[] {
  const groups = new Map<string, CountryGroup>();
  for (const gym of gyms) {
    const code = (gym.country || "").toUpperCase();
    const group: CountryGroup = groups.get(code) || { code, name: gym.country_full || code || "Other", gyms: [], prices: new Map<string, number[]>(), weekPrices: new Map<string, number[]>(), monthPrices: new Map<string, number[]>() };
    group.gyms.push(gym);
    const currency = gym.currency?.trim().toUpperCase();
    if (currency) {
      const passes: [Map<string, number[]>, number | null][] = [
        [group.prices, paidPrice(gym)],
        [group.weekPrices, weekPrice(gym)],
        [group.monthPrices, monthPrice(gym)],
      ];
      for (const [priceMap, value] of passes) {
        if (value === null) continue;
        const prices = priceMap.get(currency) || [];
        prices.push(value);
        priceMap.set(currency, prices);
      }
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

// Targeted search-intent copy for chains with verified visitor policies.
const visitorSearchCopy: Record<string, { title: string; description: string; answer: string; source: string }> = {
  "fitx": {
    title: "FitX Day Pass (Tagespass): €10 & Germany Gym Locations",
    description: "A FitX Tagespass costs €10 for one visit without a membership. Find FitX gyms in Germany, buying hours, entry rules and free-trial eligibility.",
    answer: "Yes. FitX offers a €10 day pass (Tagespass) for one workout without a membership at any of its German gyms. Buy it at reception between 07:00 and 22:00; 24-hour member opening does not mean you can purchase a pass at any hour.",
    source: "https://hilfe.fitx.de/hc/de/articles/29788245307421-Wie-funktioniert-der-FitX-Tagespass",
  },
  "the-gym-group": {
    title: "The Gym Group Day Pass: UK Prices & Gym Locations",
    description: "Compare The Gym Group day-pass prices by UK location, including London. Find 1-day and longer visitor passes, opening hours and entry rules.",
    answer: "The Gym Group sells day passes without a recurring membership. Its national day-pass page advertises prices from £8.99, but individual club offers may differ. Compare the recorded local prices below before booking.",
    source: "https://www.thegymgroup.com/gym-memberships/day-passes/",
  },
  "crunch-fitness": {
    title: "Crunch Fitness Day Pass: Prices & Guest Pass Rules",
    description: "Crunch Signature charges $35/day for solo non-members in the US. Regular Crunch Fitness prices vary by club. Compare local day passes, guest rules and locations.",
    answer: "Yes. Crunch Signature's US FAQ lists $35 for a solo non-member, or $25 when accompanied by a Signature member. At regular Crunch Fitness clubs, day-pass prices vary by location. Free trials have separate eligibility rules.",
    source: "https://www.crunch.com/faq",
  },
  "anytime-fitness": {
    title: "Anytime Fitness Day Pass: Prices & Visitor Rules",
    description: "Can you train at Anytime Fitness without a membership? Compare local day-pass prices, guest passes, free trials and staffed-hour rules by country and club.",
    answer: "Yes. Anytime Fitness's US FAQ confirms single-entry passes for visitors. The price is set by the club; arrange your visit during staffed hours. Member 24/7 access and free trials are separate from paid visitor passes.",
    source: "https://www.anytimefitness.com/faqs/",
  },
};

function PriceCell({ prices }: { prices: Map<string, number[]> }) {
  if (!prices.size) return <span className="text-xs text-[#666]">Not recorded</span>;
  return <>{[...prices].map(([currency, values]) => (
    <div key={currency} className="whitespace-nowrap">
      {priceRange(values, currency)} <span className="text-xs text-[#666]">({values.length} {values.length === 1 ? "gym" : "gyms"})</span>
    </div>
  ))}</>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const chain = getChain(slug);
  if (!chain) notFound();
  const searchCopy = visitorSearchCopy[chain.slug];
  return {
    title: searchCopy?.title ?? `${chain.name} Day Pass: Prices & Gym Locations`,
    description: searchCopy?.description ?? `Compare recorded ${chain.name} day-pass prices by country and club. Find single-visit options, weekly passes, introductory offers and local gym listings on DayPassGyms.`,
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
  const visitorPolicies = getChainVisitorPolicies(slug);
  const searchCopy = visitorSearchCopy[chain.slug];
  const paidCount = gyms.filter((gym) => paidPrice(gym) !== null).length;
  const weekCount = gyms.filter((gym) => weekPrice(gym) !== null).length;
  const trialCount = gyms.filter((gym) => gym.free_trial === true).length;
  const monthlyCount = gyms.filter((gym) => monthPrice(gym) !== null).length;
  const dayCountries = groups.filter((group) => group.prices.size > 0).map((group) => group.name);
  const countLabel = (count: number) => `${count} ${count === 1 ? "location" : "locations"}`;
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
              <div className="mt-6 flex flex-wrap gap-3 text-sm font-bold">
                <a href="#club-locations" className="rounded-lg bg-[#C8F135] px-4 py-3 text-[#0C0C0C] hover:bg-[#D8F671]">Find a club ↓</a>
                {visitorPolicies.length > 0 && <a href="#visitor-access-rules" className="rounded-lg border border-[#666] px-4 py-3 text-white hover:border-[#C8F135]">Visitor access rules ↓</a>}
              </div>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-6 py-10 text-[#0C0C0C]">
          <h2 className="text-2xl font-extrabold">How much is a {chain.name} day pass?</h2>
          {searchCopy && (
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#444]">
              {searchCopy.answer}{" "}
              <a href={searchCopy.source} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#354616] underline underline-offset-2">Official visitor policy</a>.
            </p>
          )}
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#555]">
            {paidCount > 0
              ? `Paid day-pass prices are recorded at ${countLabel(paidCount)} in ${dayCountries.join(", ")}.`
              : "We do not currently have a recorded paid day-pass price for this chain."}
            {" "}Compare the local prices below. They apply to the listed clubs only, not necessarily every location in the chain.
          </p>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-[#DDDDD6] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F1F1EC]">
                <tr>
                  <th scope="col" className="p-4">Country</th>
                  <th scope="col" className="p-4 whitespace-nowrap">Day pass</th>
                  {weekCount > 0 && <th scope="col" className="p-4 whitespace-nowrap">Week pass</th>}
                  {monthlyCount > 0 && <th scope="col" className="p-4 whitespace-nowrap">Month pass</th>}
                  {trialCount > 0 && <th scope="col" className="p-4 whitespace-nowrap">Free trial</th>}
                  <th scope="col" className="p-4 text-right">Gyms</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <tr key={group.code} className="border-t border-[#E8E8E0]">
                    <td className="p-4 font-bold"><a href={`#country-${group.code || "other"}`} className="hover:underline">{group.name}</a></td>
                    <td className="p-4"><PriceCell prices={group.prices} /></td>
                    {weekCount > 0 && <td className="p-4"><PriceCell prices={group.weekPrices} /></td>}
                    {monthlyCount > 0 && <td className="p-4"><PriceCell prices={group.monthPrices} /></td>}
                    {trialCount > 0 && <td className="p-4">{group.gyms.filter((gym) => gym.free_trial === true).length || <span className="text-xs text-[#666]">Not recorded</span>}</td>}
                    <td className="p-4 text-right">{group.gyms.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#555]">Counts are by recorded offer and can overlap. Not recorded does not mean unavailable. Taxes, booking requirements and visitor eligibility may vary.</p>

          {visitorPolicies.length > 0 && (
            <section aria-labelledby="visitor-access-rules" className="mt-12">
              <h2 id="visitor-access-rules" className="scroll-mt-4 text-2xl font-extrabold">Can you use a {chain.name} pass at more than one club?</h2>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#555]">Visitor passes and regular memberships have different access rules. Compare published visitor and membership access rules by market, plus dated local offers where available.</p>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {visitorPolicies.map((policy) => (
                  <article key={policy.market} className="rounded-2xl border border-[#DDDDD6] bg-white p-5 md:p-6">
                    <h3 className="text-sm font-bold text-[#555]">{policy.market}</h3>
                    <p className="mt-2 text-lg font-extrabold">{policy.access}</p>
                    <p className="mt-3 text-sm leading-relaxed text-[#444]">{policy.details}</p>
                    {policy.examples && (
                      <div className="mt-4 space-y-3 rounded-xl bg-[#F1F1EC] p-4">
                        <p className="text-sm font-bold">Previously confirmed local offers</p>
                        {policy.examples.map((example) => (
                          <div key={example.href}>
                            <Link href={example.href} className="text-sm font-bold text-[#354616] underline underline-offset-2">{example.label} →</Link>
                            <p className="mt-1 text-xs leading-relaxed text-[#444]">{example.text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-2 text-xs">
                      <span className="font-bold text-[#555]">Official sources:</span>
                      {policy.sources.map(([label, url]) => (
                        <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#354616] underline underline-offset-2 hover:text-[#0C0C0C]">{label} ↗</a>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#555]">Official sources last checked: {[...new Set(visitorPolicies.map((policy) => policy.checkedAt ?? CHAIN_POLICY_CHECKED_AT))].join(", ")}. Local quotes retain their original dates; confirm current prices and conditions before paying.</p>
            </section>
          )}
          <h2 id="club-locations" className="mt-12 scroll-mt-4 text-2xl font-extrabold">Find {chain.name} gym locations</h2>
          <p className="mt-2 text-sm text-[#555]">Expand a country and open a gym to see its local access conditions, facilities and source links.</p>
          <div className="mt-6 space-y-4">
            {groups.map((group) => (
              <details id={`country-${group.code || "other"}`} key={group.code} open={groups.length === 1 ? true : undefined} className="scroll-mt-4 rounded-2xl border border-[#DDDDD6] bg-white">
                <summary className="cursor-pointer p-5 text-lg font-bold">{group.name} <span className="ml-2 text-sm font-normal text-[#666]">{group.gyms.length} gyms</span></summary>
                <div className="grid gap-3 border-t border-[#E8E8E0] p-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[...group.gyms].sort((a, b) => (a.city || "").localeCompare(b.city || "") || a.name.localeCompare(b.name) || a.id - b.id).map((gym) => {
                    const day = paidPrice(gym);
                    const week = weekPrice(gym);
                    const month = monthPrice(gym);
                    return (
                      <Link key={gym.id} href={`/gym/${slugify(gym.name)}-${gym.id}`} className="rounded-xl border border-[#DDDDD6] p-4 transition hover:border-[#92988C]">
                        <h3 className="font-bold">{gym.name}</h3>
                        <p className="mt-1 text-xs text-[#555]">{[gym.city, gym.state_code].filter(Boolean).join(", ") || group.name}</p>
                        <div className="mt-3 space-y-1 text-sm font-semibold">
                          {day !== null && <p>Day pass · {formatPassAmount(day, gym.currency)}</p>}
                          {week !== null && <p>Week pass · {formatPassAmount(week, gym.currency)}</p>}
                          {month !== null && <p>Month pass · {formatPassAmount(month, gym.currency)}</p>}
                          {gym.free_trial === true && <p className="text-[#555]">Free trial listed</p>}
                        </div>
                        {gym.price_verified_at && <p className="mt-2 text-xs text-[#666]">Price / offer last checked: {gym.price_verified_at.slice(0, 10)}</p>}
                        <p className="mt-3 text-sm font-bold text-[#354616]">View gym &amp; access details →</p>
                      </Link>
                    );
                  })}
                </div>
              </details>
            ))}
          </div>
          <section aria-labelledby="visitor-faq" className="mt-12 rounded-2xl border border-[#DDDDD6] bg-white p-6 md:p-8">
            <h2 id="visitor-faq" className="text-xl font-extrabold">Visiting {chain.name}: common questions</h2>
            <div className="mt-5 divide-y divide-[#E8E8E0]">
              <div className="pb-4">
                <h3 className="font-bold">Does {chain.name} offer day passes without a membership?</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#555]">
                  {paidCount > 0
                    ? `Our directory records paid single-visit prices at ${countLabel(paidCount)}. These are local visitor offers; confirm whether the club requires registration, identification or advance booking before paying.`
                    : "We have not recorded a paid single-visit price for this chain. See the other visitor offers above, and confirm availability with the individual club."}
                </p>
              </div>
              <div className="py-4">
                <h3 className="font-bold">Can travelers buy a week or month pass?</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#555]">
                  {weekCount || monthlyCount
                    ? [
                        weekCount > 0 ? `${countLabel(weekCount)} with a recorded weekly price` : "",
                        monthlyCount > 0 ? `${countLabel(monthlyCount)} with a recorded monthly price` : "",
                      ].filter(Boolean).join(" and ") + ". Open the relevant club listing to check the duration, any deposit and whether the pass can be purchased by visitors without a recurring commitment."
                    : "We have no recorded paid weekly or monthly visitor pass prices for these clubs. Ask the individual location if it offers short-term access."}
                </p>
              </div>
              <div className="py-4">
                <h3 className="font-bold">Does {chain.name} have a free trial?</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#555]">
                  {trialCount > 0
                    ? `A free-trial offer is recorded at ${countLabel(trialCount)}. Check the listed club's eligibility rules; trials may require local residency or other conditions and are not the same as a paid visitor pass.`
                    : "No free-trial offer is currently recorded in these listings. This does not establish that the chain has no free trials."}
                </p>
              </div>
              {visitorPolicies.length === 0 && (
                <div className="py-4">
                  <h3 className="font-bold">Can I use a visitor pass at more than one club?</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#555]">Multi-club visitor access is not confirmed here. Check whether a pass includes other locations before buying; member network access does not automatically apply to visitors.</p>
                </div>
              )}
              <div className="pt-4">
                <h3 className="font-bold">Can I visit outside staffed hours?</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#555]">Do not assume 24-hour member access also applies to visitors. Check each location's access instructions, staffed hours and available booking options before you go.</p>
              </div>
            </div>
            <p className="mt-5 text-xs text-[#666]">DayPassGyms is an independent directory, not the official {chain.name} website.</p>
          </section>
          <h2 className="mt-12 text-xl font-extrabold">Compare other gym chains</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {CHAINS.filter((item) => item.slug !== slug).sort((a, b) => a.name.localeCompare(b.name)).map((item) => <Link key={item.slug} href={`/chains/${item.slug}`} className="rounded-lg border border-[#DDDDD6] bg-white px-4 py-2 text-sm font-semibold hover:border-[#92988C]">{item.name}</Link>)}
          </div>
          <Link href="/chains" className="mt-6 inline-block text-sm font-bold hover:underline">← All gym chains</Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
