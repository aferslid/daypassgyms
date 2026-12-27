import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";
import { getChain, getChainForGym } from "@/lib/chains";
import { monthPrice, weekPrice } from "@/lib/visitorPass";

export type ChainGym = {
  id: number;
  name: string;
  country: string | null;
  country_full: string | null;
  city: string | null;
  state_code: string | null;
  day_pass_price: number | string | null;
  week_pass_price: number | string | null;
  month_pass_price: number | string | null;
  day_pass_note: string | null;
  currency: string | null;
  free_trial: boolean | null;
  price_verified_at: string | null;
  chain: string | null;
};

export function paidPrice(gym: ChainGym): number | null {
  if (gym.day_pass_price === null || !gym.currency?.trim()) return null;
  const value = Number(gym.day_pass_price);
  return Number.isFinite(value) && value > 0 ? value : null;
}

async function fetchChainGyms(slug: string): Promise<ChainGym[]> {
  const chain = getChain(slug);
  if (!chain) return [];
  const pageSize = 500;
  const rows: ChainGym[] = [];
  for (let from = 0; ; from += pageSize) {
    let query = supabase.from("spots").select(
      "id,name,chain,country,country_full,city,state_code,day_pass_price,week_pass_price,month_pass_price,day_pass_note,currency,free_trial,price_verified_at"
    );
    const chainNames =
      chain.slug === "basic-fit"
        ? ["Basic Fit", "Basic-Fit"]
        : chain.slug === "eos-fitness"
          ? ["EōS Fitness", "EOS Fitness"]
          : [chain.name];

    query = query.or([
      ...chain.patterns.map((pattern) => `name.ilike.${pattern}`),
      ...chainNames.map((name) => `chain.ilike.${name}`),
    ].join(","));
    const { data, error } = await query.order("id").range(from, from + pageSize - 1);
    if (error) throw error;
    const page = (data || []) as ChainGym[];
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return rows.filter((gym) =>
    getChainForGym(gym.name, gym.country, gym.chain)?.slug === slug &&
    (paidPrice(gym) !== null || weekPrice(gym) !== null || monthPrice(gym) !== null || gym.free_trial === true)
  );
}

// Arguments are part of the cache key; each chain is cached independently.
export const getChainGyms = unstable_cache(fetchChainGyms, ["chain-gyms-v4"], {
  revalidate: 86400,
  tags: ["chain-gyms"],
});
