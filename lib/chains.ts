import { slugify } from "@/lib/slugify";

export type Chain = {
  slug: string;
  name: string;
  patterns: string[];
  prefixes: string[];
  intro: string;
  excludedCountries?: string[];
  allowedCountries?: string[];
  requireRecordedChain?: boolean;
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
  {
    slug: "fitness24seven",
    name: "Fitness24Seven",
    patterns: ["Fitness24Seven%"],
    prefixes: ["fitness24seven"],
    intro: "Compare the single-visit and weekly visitor offers recorded for Fitness24Seven. Availability varies by country; check the local club's pass and access conditions.",
    requireRecordedChain: true,
  },
  {
    slug: "puregym",
    name: "PureGym",
    patterns: ["PureGym%"],
    prefixes: ["puregym"],
    intro: "Compare recorded PureGym visitor prices in the listed countries. Check the individual club before visiting for purchase instructions and access conditions.",
    requireRecordedChain: true,
  },
  {
    slug: "vivagym",
    name: "VivaGym",
    patterns: ["VivaGym%"],
    prefixes: ["vivagym"],
    intro: "Find VivaGym clubs with recorded day passes, short stays or introductory offers in our directory. Check each local listing for eligibility.",
    requireRecordedChain: true,
  },
  {
    slug: "well-fitness",
    name: "Well Fitness",
    patterns: ["Well Fitness%"],
    prefixes: ["well-fitness"],
    intro: "Browse listed Well Fitness clubs in Poland and compare their recorded visitor prices and local access details.",
    requireRecordedChain: true,
  },
  {
    slug: "fitness-park",
    name: "Fitness Park",
    patterns: ["Fitness Park%"],
    prefixes: ["fitness-park"],
    intro: "Compare Fitness Park single-visit offers across the listed countries and territories, in their local currencies. Check the individual club for visit requirements.",
    requireRecordedChain: true,
  },
  {
    slug: "jetts",
    name: "Jetts",
    patterns: ["Jetts%"],
    prefixes: ["jetts"],
    intro: "Find Jetts day-pass and short-stay options in the countries covered by our directory. Check local club information before visiting.",
    requireRecordedChain: true,
  },
  {
    slug: "club-lime",
    name: "Club Lime",
    patterns: ["Club Lime%"],
    prefixes: ["club-lime"],
    intro: "Compare the recorded day, week and short-term monthly passes at Club Lime locations in Australia.",
    requireRecordedChain: true,
  },
  {
    slug: "form-factory",
    name: "Form Factory",
    patterns: ["Form Factory%"],
    prefixes: ["form-factory"],
    intro: "Compare recorded Form Factory day-pass prices and introductory offers across the clubs listed in Czechia and Slovakia.",
    requireRecordedChain: true,
  },
  {
    slug: "just-gym",
    name: "Just GYM",
    patterns: ["Just GYM%"],
    prefixes: ["just-gym"],
    intro: "Find listed Just GYM locations in Poland and compare their recorded visitor pass prices.",
    requireRecordedChain: true,
  },
  {
    slug: "feel24",
    name: "Feel24",
    patterns: ["Feel24%"],
    prefixes: ["feel24"],
    intro: "Compare recorded Feel24 day-pass prices at the Norwegian gyms listed in our directory. Check the individual location for entry details.",
    // Existing Norwegian listings use the official feel24.no website but have no chain tag.
    allowedCountries: ["NO"],
  },
  {
    slug: "virgin-active",
    name: "Virgin Active",
    patterns: ["Virgin Active%"],
    prefixes: ["virgin-active"],
    intro: "Browse listed Virgin Active clubs and compare their recorded visitor prices. Local access conditions vary.",
    requireRecordedChain: true,
  },
  {
    slug: "fit4less",
    name: "Fit4Less",
    patterns: ["Fit4Less%"],
    prefixes: ["fit4less"],
    intro: "Compare recorded single-visit prices at Fit4Less clubs in Canada and check the local listing before visiting.",
    requireRecordedChain: true,
  },
  {
    slug: "gyms4you",
    name: "Gyms4you",
    patterns: ["Gyms4you%"],
    prefixes: ["gyms4you"],
    intro: "Find listed Gyms4you locations in Croatia and compare their recorded day passes. Check the local club's visitor access conditions.",
    requireRecordedChain: true,
  },
  {
    slug: "fitx",
    name: "FitX",
    patterns: ["FitX%"],
    prefixes: ["fitx"],
    intro: "Find FitX gyms across Germany, including Berlin, Hamburg, Munich and Düsseldorf. Compare the recorded day-pass prices and check access rules for a workout without a membership.",
    allowedCountries: ["DE"],
    requireRecordedChain: true,
  },
  {
    slug: "the-gym-group",
    name: "The Gym Group",
    patterns: ["The Gym Group%"],
    prefixes: ["the-gym-group"],
    intro: "Compare The Gym Group day-pass prices across UK clubs, including London, Manchester, Birmingham and Glasgow. Most clubs are open 24 hours, but some have shorter hours. Check each local listing for prices, multi-day passes and visitor access.",
    allowedCountries: ["GB"],
    requireRecordedChain: true,
  },
  {
    slug: "gymnation",
    name: "GymNation",
    patterns: ["GymNation%"],
    prefixes: ["gymnation"],
    intro: "Compare reported GymNation visitor prices in the countries covered by our directory, including club-specific access conditions.",
    requireRecordedChain: true,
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
    (chain) => !chain.excludedCountries?.includes(countryCode) &&
      (!chain.allowedCountries || chain.allowedCountries.includes(countryCode))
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

  return byName?.requireRecordedChain ? undefined : byName;
}
