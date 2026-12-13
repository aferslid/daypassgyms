import { slugify } from "@/lib/slugify";

export type Chain = {
  slug: string;
  name: string;
  patterns: string[];
  prefixes: string[];
  intro: string;
  excludedCountries?: string[];
};

// A deliberately small allowlist. Add brands only after checking name matches.
export const CHAINS: Chain[] = [
  {
    slug: "eos-fitness",
    name: "EōS Fitness",
    patterns: ["EōS Fitness%", "EOS Fitness%"],
    prefixes: ["eos-fitness"],
    intro: "Compare single-visit EōS Fitness prices across the US locations in our directory. Find the club nearest your destination and check its individual listing before visiting.",
  },
  {
    slug: "absolute-recomp",
    name: "Absolute Recomp",
    patterns: ["Absolute Recomp%"],
    prefixes: ["absolute-recomp"],
    intro: "Planning a workout at Absolute Recomp? Browse our listed clubs and compare their recorded day-pass prices before choosing a location.",
  },
  {
    slug: "snap-fitness",
    name: "Snap Fitness",
    patterns: ["Snap Fitness%"],
    prefixes: ["snap-fitness"],
    intro: "Snap Fitness visitor prices in our directory vary by club and country. Compare the local currencies below, then check the club's individual listing for access details and staffed hours.",
  },
  {
    slug: "fitness-first",
    name: "Fitness First",
    patterns: ["Fitness First%"],
    prefixes: ["fitness-first"],
    // Do not assume that the similarly named Sri Lankan clubs are affiliated.
    excludedCountries: ["LK"],
    intro: "Find Fitness First day-pass options by country. Prices and facilities differ between locations, so use the individual listings to choose the right club.",
  },
  {
    slug: "basic-fit",
    name: "Basic-Fit",
    patterns: ["Basic-Fit%", "Basic Fit%"],
    prefixes: ["basic-fit"],
    intro: "Explore listed Basic-Fit locations and compare recorded single-entry prices across countries. Check the club listing for purchase instructions and any access restrictions.",
  },
  {
    slug: "anytime-fitness",
    name: "Anytime Fitness",
    patterns: ["Anytime Fitness%"],
    prefixes: ["anytime-fitness"],
    intro: "Looking for a short-term visit to Anytime Fitness? Compare the local day-pass prices and introductory offers listed here. Confirm visitor access with the specific club rather than assuming member access hours apply.",
  },
  {
    slug: "smart-fit",
    name: "Smart Fit",
    patterns: ["Smart Fit%", "Gimnasio Smart Fit%"],
    prefixes: ["smart-fit", "gimnasio-smart-fit"],
    intro: "Compare Smart Fit single-visit prices across our listed Latin American locations. Each country is shown in its recorded currency; select a specific club for its local details.",
  },
  {
    slug: "crunch-fitness",
    name: "Crunch Fitness",
    patterns: ["Crunch Fitness%"],
    prefixes: ["crunch-fitness"],
    intro: "Find Crunch Fitness clubs with a recorded single-visit price or introductory offer. Check the individual location for guest access and any applicable conditions.",
  },
];

export function getChain(slug: string): Chain | undefined {
  return CHAINS.find((chain) => chain.slug === slug);
}

export function getChainForGym(
  name: string,
  country: string | null,
  recordedChain?: string | null
): Chain | undefined {
  const normalized = slugify(name);
  const countryCode = (country || "").toUpperCase();

  const allowed = CHAINS.filter(
    (chain) => !chain.excludedCountries?.includes(countryCode)
  );

  const byName = allowed.find((chain) =>
    chain.prefixes.some(
      (prefix) =>
        normalized === prefix ||
        normalized.startsWith(`${prefix}-`)
    )
  );

  if (recordedChain?.trim()) {
    const byChain = allowed.find(
      (chain) => chain.slug === slugify(recordedChain)
    );

    if (byName && byChain && byName.slug !== byChain.slug) {
      return undefined;
    }

    return byChain;
  }

  return byName;
}
