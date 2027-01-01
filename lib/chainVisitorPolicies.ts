// Visitor-pass rules from official operator sources, scoped to the listed markets.
// Keep separate from member access and the local prices stored in the directory.
export type ChainVisitorPolicy = {
  market: string;
  access: string;
  details: string;
  sources: readonly (readonly [string, string])[];
  checkedAt?: string;
  examples?: readonly { label: string; href: string; text: string }[];
};

export const CHAIN_POLICY_CHECKED_AT = "29 Dec 2026";

const POLICIES: Record<string, readonly ChainVisitorPolicy[]> = {
  "fitx": [
    {
      market: "Germany",
      access: "One entry at any FitX gym in Germany",
      details: "The €10 Tagespass is purchased in person at reception between 07:00 and 22:00. No advance booking or online purchase is required or offered. It is personal, valid for three years after purchase, and can be redeemed for one visit at any FitX gym in Germany, even if bought at a different location. Once you leave the gym, access expires. Visitors must be at least 14 years old; bring training clothes, a towel and a water bottle. The pass includes the training areas, live classes and sanitary facilities. The separate free trial is only for eligible first-time visitors who have never been FitX members or previously taken a trial.",
      checkedAt: "1 Jan 2027",
      sources: [
        ["Official day-pass FAQ", "https://hilfe.fitx.de/hc/de/articles/29788245307421-Wie-funktioniert-der-FitX-Tagespass"],
        ["Day-pass facilities and payment", "https://www.fitx.de/neuigkeiten/news/fitx-fuehrt-bundesweit-tagespaesse-ein-training-ohne-vertragsbindung"],
        ["Free-trial FAQ", "https://hilfe.fitx.de/hc/de/articles/13131639436189-Wie-funktioniert-ein-Probetraining-bei-FitX"],
      ],
    },
  ],
  "the-gym-group": [
    {
      market: "United Kingdom",
      access: "One selected club, consecutive days",
      details: "Choose your club and start date online. The Gym Group advertises 1-, 3- and 5-day visitor passes for unlimited visits to that selected gym during its opening hours, with group classes included. Access is via the PIN sent by email after purchase. The pass expires at 23:59 on the selected day or the last consecutive day, rather than after a rolling 24-hour period. Check the specific club for other short-stay options and opening hours.",
      checkedAt: "31 Dec 2026",
      sources: [
        ["Official day-pass rules", "https://www.thegymgroup.com/gym-memberships/day-passes/"],
      ],
    },
  ],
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
      "details": "A day pass gives one entry to a Basic-Fit club of your choice within the country where you bought it, within seven days of purchase. It is not an unlimited day of training or a cross-border pass. Buy the pass online or at the club kiosk and use the QR code. Prepaid multi-visit offers are also advertised in certain countries; check the local offer. Regular subscriptions are different: Comfort offers home-country access, while Premium and Ultimate include European network access in France and Spain. A Flex subscription is recurring and has cancellation notice; it is not the same as a prepaid visitor pass. Check your plan and local terms.",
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
        ],
        [
          "French membership plans",
          "https://www.basic-fit.com/en-fr/gyms/price"
        ],
        [
          "Spanish membership plans",
          "https://www.basic-fit.com/en-es/gyms/price"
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
    },
    {
      "market": "Australia",
      "access": "Worldwide member access; verify short-term visitor options",
      "details": "The Australian membership page describes worldwide 24/7 access for members, but membership lengths vary by location. The official visitor enquiry page also distinguishes local-resident trials from paid drop-ins for non-residents. No countrywide short-term tourist pass was confirmed. Ask whether a prepaid, fixed-duration option can include immediate reciprocal access and whether there are joining or key fees or cancellation requirements.",
      "sources": [
        [
          "Australian membership",
          "https://www.anytimefitness.com/en-au/membership"
        ],
        [
          "Australian visitor enquiry",
          "https://www.anytimefitness.com/en-au/membership-inquiry"
        ]
      ]
    },
    {
      "market": "New Zealand",
      "access": "Worldwide member access; visitor passes are separate",
      "details": "New Zealand membership guidelines describe worldwide member access and club-specific arrangements for guests during staffed hours. Paid-in-full memberships exist, but the national guidance does not establish a short-term traveller offer or its price. Ask the club about a fixed-duration prepaid membership, reciprocal access start date and any joining or key fees.",
      "sources": [
        [
          "New Zealand membership guidelines",
          "https://www.anytimefitness.co.nz/wp-content/uploads/2023/09/Membership-Guidelines-2023.pdf"
        ]
      ],
      "examples": [
        {
          "label": "Christchurch · Hornby",
          "href": "/gym/anytime-fitness-hornby-christchurch-159439",
          "text": "The club quoted NZD 15 for a visit and NZD 30 for a week (18 July 2026). Multi-club access with that week pass is not confirmed."
        },
        {
          "label": "Auckland · Newmarket",
          "href": "/gym/anytime-fitness-newmarket-auckland-159530",
          "text": "The club quoted NZD 40 for a week (21 July 2026). Network access with that week pass is not confirmed."
        }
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
      "access": "Casual entry versus short-term multi-club membership",
      "details": "Casual visits are governed by the club’s visitor policy. Memberships, including some short-term prepaid options, can unlock 24/7 network access. The Ashburton club advertises flexible prepaid memberships and reciprocal training while travelling. Confirm that your chosen short-term option includes other clubs, entry from day one, access-card cost and any renewal or cancellation terms.",
      "sources": [
        [
          "Australian membership FAQ",
          "https://www.snapfitness.com/au/member-faqs"
        ],
        [
          "Ashburton club FAQ",
          "https://www.snapfitness.com/au/gyms/ashburton"
        ],
        [
          "Horsham club FAQ",
          "https://www.snapfitness.com/au/gyms/horsham"
        ]
      ],
      "examples": [
        {
          "label": "Melbourne · Ashburton",
          "href": "/gym/snap-fitness-ashburton-158632",
          "text": "The club previously quoted AUD 85 for a one-month membership (AUD 129 including a reusable access card), with 24/7 multi-club access during the membership period. Quote recorded 8 July 2026; reconfirm availability, total fees and renewal conditions. The separate AUD 15 day pass is staffed-hours only."
        }
      ]
    },
    {
      "market": "New Zealand",
      "access": "Some prepaid memberships offer multi-club access",
      "details": "Snap Fitness NZ advertises worldwide access for members. Visitor passes, however, are subject to club-specific terms. Ask specifically for a prepaid travel or short-term membership that includes nationwide access, check whether reciprocal access starts immediately, and clarify card fees, minimum term and expiry.",
      "sources": [
        [
          "New Zealand membership FAQ",
          "https://www.snapfitness.com/nz/member-faqs"
        ],
        [
          "Frankton club",
          "https://www.snapfitness.com/nz/gyms/frankton"
        ]
      ],
      "examples": [
        {
          "label": "Hamilton · Frankton",
          "href": "/gym/snap-fitness-frankton-hamilton-158795",
          "text": "The club previously quoted NZD 120–339 for prepaid one- to three-month memberships with nationwide multi-club access, separately from its NZD 20 single visit and NZD 30 three-day pass. Quote recorded 9 July 2026; reconfirm the exact current price, fees and coverage before buying."
        }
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
