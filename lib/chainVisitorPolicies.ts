// Visitor-pass rules from official operator sources, scoped to the listed markets.
// Keep separate from member access and the local prices stored in the directory.
export type ChainVisitorPolicy = {
  market: string;
  access: string;
  details: string;
  sources: readonly (readonly [string, string])[];
};

export const CHAIN_POLICY_CHECKED_AT = "29 Dec 2026";

const POLICIES: Record<string, readonly ChainVisitorPolicy[]> = {
  "club-lime": [
    {
      "market": "Australia",
      "access": "One pass, multiple participating clubs",
      "details": "Club Lime Flex offers one-off 1-, 7-, 14- and 30-day passes with unlimited visits to participating Club Lime gyms across Australia during the pass period. Purchase through the Flex app, check the activation details there and use the app to enter. Check participating locations before buying.",
      "sources": [
        [
          "Flex passes",
          "https://flex.clublime.app/"
        ],
        [
          "Flex app help",
          "https://help.clublime.com.au/hc/en-us/articles/6774343280271-Club-Lime-Flex-App"
        ],
        [
          "Flex terms",
          "https://www.clublime.com.au/legal/terms/flex-app"
        ]
      ]
    }
  ],
  "basic-fit": [
    {
      "market": "France, Belgium, Luxembourg, Netherlands, Germany and Spain",
      "access": "Choose a club in the country of purchase; one entry",
      "details": "A day pass gives one entry to a Basic-Fit club of your choice within the country where you bought it, within seven days of purchase. It is not an unlimited day of training or a cross-border pass. Buy the pass online or at the club kiosk and use the QR code. Prepaid multi-visit offers are also advertised in certain countries; check the local offer.",
      "sources": [
        [
          "France",
          "https://www.basic-fit.com/fr-fr/salles-de-sport/basic-fit-day-pass"
        ],
        [
          "Belgium",
          "https://www.basic-fit.com/fr-be/salles-de-fitness/basic-fit-day-pass"
        ],
        [
          "Luxembourg",
          "https://www.basic-fit.com/fr-lu/clubs/basic-fit-day-pass"
        ],
        [
          "Netherlands",
          "https://www.basic-fit.com/en-nl/fitness/basic-fit-day-pass"
        ],
        [
          "Germany",
          "https://www.basic-fit.com/en-de/clubs/basic-fit-day-pass"
        ],
        [
          "Spain",
          "https://www.basic-fit.com/en-es/train-everywhere/basic-fit-day-pass"
        ]
      ]
    }
  ],
  "puregym": [
    {
      "market": "United Kingdom",
      "access": "One selected club",
      "details": "Choose your gym and buy a visitor pass online or in the app. A day pass allows visits to that gym until midnight on the selected day, rather than a rolling 24-hour period. Consecutive 1-, 3-, 7- and 30-day options are advertised. Follow the access PIN instructions in your confirmation.",
      "sources": [
        [
          "UK day passes",
          "https://www.puregym.com/membership-options/day-pass/"
        ]
      ]
    },
    {
      "market": "United States",
      "access": "One selected club",
      "details": "The day pass is for the gym chosen during purchase and allows access until midnight. Consecutive-day options are advertised; check the club and dates when booking.",
      "sources": [
        [
          "US day passes",
          "https://www.puregym.com/us/membership-options/day-pass"
        ]
      ]
    }
  ],
  "anytime-fitness": [
    {
      "market": "United States and Canada",
      "access": "Single-entry visitor pass; local conditions",
      "details": "The official FAQs describe a single-entry pass for visitors. Prices and guest arrangements are set locally; contact the gym about staffed hours and entry. Worldwide reciprocal access for members does not establish worldwide access with a visitor pass.",
      "sources": [
        [
          "US FAQ",
          "https://www.anytimefitness.com/faqs/"
        ],
        [
          "Canadian FAQ",
          "https://www.anytimefitness.com/en-ca/faqs"
        ]
      ]
    },
    {
      "market": "India",
      "access": "Check the individual club",
      "details": "The India FAQ says many clubs offer day passes or trial options. Availability, price and guest arrangements depend on the club. The FAQ does not confirm a nationwide visitor pass.",
      "sources": [
        [
          "India FAQ",
          "https://www.anytimefitness.com/en-in/faqs"
        ]
      ]
    }
  ],
  "snap-fitness": [
    {
      "market": "United States",
      "access": "Club-specific guest rules",
      "details": "Snap Fitness describes worldwide access for members, but the guest rules depend on the individual club, including staffed hours and waiver requirements. Do not assume a visitor pass includes access to other Snap Fitness gyms.",
      "sources": [
        [
          "US member and guest FAQ",
          "https://www.snapfitness.com/us/member-faqs?tag=makemoney0821-20"
        ]
      ]
    },
    {
      "market": "Australia",
      "access": "Confirm visitor access with the club",
      "details": "Member network access is distinct from guest access. For example, the Woodend branch describes accompanied guests during staffed hours. Check the specific club's rules for independent visitor access; a nationwide visitor pass is not confirmed.",
      "sources": [
        [
          "Australian FAQ",
          "https://www.snapfitness.com/au/member-faqs"
        ],
        [
          "Woodend visitor example",
          "https://www.snapfitness.com/au/gyms/woodend"
        ]
      ]
    }
  ],
  "crunch-fitness": [
    {
      "market": "United States",
      "access": "Club-specific visitor pricing",
      "details": "Crunch offers day passes, with pricing determined by the local club. Some locations also offer short-term options; guest conditions vary. Check the exact location before purchasing. The national FAQ does not confirm a multi-club visitor pass.",
      "sources": [
        [
          "Crunch FAQ",
          "https://www.crunch.com/faq"
        ]
      ]
    }
  ],
  "fitness-first": [
    {
      "market": "United Kingdom",
      "access": "One selected club and date",
      "details": "Choose a club and date and buy a one-off day pass online. Show the confirmation email at reception. The pass is for the selected club, not the entire network.",
      "sources": [
        [
          "UK day pass",
          "https://www.fitnessfirst.co.uk/day-pass"
        ]
      ]
    },
    {
      "market": "Australia",
      "access": "Guest and trial rules vary",
      "details": "The national FAQ describes a paid, member-accompanied guest visit during staffed hours. The free-trial offer is for the designated club and has eligibility conditions. Neither establishes unrestricted standalone visitor access across the network; check the individual listing.",
      "sources": [
        [
          "Australian FAQ",
          "https://www.fitnessfirst.com.au/faq/"
        ],
        [
          "Free-pass conditions",
          "https://www.fitnessfirst.com.au/freepass/"
        ]
      ]
    }
  ]
};

export function getChainVisitorPolicies(slug: string): readonly ChainVisitorPolicy[] {
  return Object.prototype.hasOwnProperty.call(POLICIES, slug) ? POLICIES[slug] : [];
}
