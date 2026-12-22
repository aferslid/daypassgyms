// Shared by the city page and the sitemap, so both always agree on the canonical city slug.

import { slugify } from "./slugify";
import { countGymTypes, type GymCategories, type GymType } from "./gymType";

// Compute activity counts from the full country data, not the sampled cards.
// The same canonical slug as the city directory keeps aliases and suburbs together.
export function countCityActivities(
  countryCode: string,
  rows: (GymCategories & { city: string | null; state_code?: string | null })[]
): Record<string, Partial<Record<GymType, number>>> {
  const groups = new Map<string, GymCategories[]>();
  for (const row of rows) {
    if (!row.city?.trim()) continue;
    const rawSlug = slugify(row.city);
    if (!rawSlug) continue;
    const slug = resolveCitySlug(countryCode, rawSlug, row.state_code);
    const group = groups.get(slug);
    if (group) group.push(row);
    else groups.set(slug, [row]);
  }
  return Object.fromEntries([...groups].map(([slug, group]) => [slug, countGymTypes(group)]));
}


export function groupCanonicalCities(
  countryCode: string,
  rows: { city: string | null; state_code?: string | null }[]
): [string, number][] {
  const groups = new Map<
    string,
    { name: string; count: number }
  >();

  for (const row of rows) {
    if (!row.city?.trim()) continue;

    const rawSlug = slugify(row.city);
    if (!rawSlug) continue;

    const canonicalSlug = resolveCitySlug(
      countryCode,
      rawSlug,
      row.state_code
    );

    const existing = groups.get(canonicalSlug);

    const name =
      rawSlug === canonicalSlug
        ? row.city.trim()
        : formatCityPageName(countryCode, canonicalSlug);

    if (existing) {
      existing.count += 1;

      if (rawSlug === canonicalSlug) {
        existing.name = name;
      }
    } else {
      groups.set(canonicalSlug, {
        name,
        count: 1,
      });
    }
  }

  return Array.from(groups.values())
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.name.localeCompare(b.name)
    )
    .map(
      ({ name, count }): [string, number] => [name, count]
    );
}

export const CITY_SLUG_ALIASES: Record<string, Record<string, string>> = {

      MD: {
            kishinev: "chisinau",
            "chi-in-u": "chisinau",
        },

      LK: {
            // Colombo suburbs
            kalubowila: "colombo",
            nugegoda: "colombo",
        },

      PT: {
        // Lisbon suburbs
        alfragide: "lisbon",
        amadora: "lisbon",
        carnaxide: "lisbon",
        "linda-a-velha": "lisbon",
        odivelas: "lisbon",
        sacavem: "lisbon",
        "sacav-m": "lisbon",
    },

      GT: {
            "santiago-atitl-n": "santiago-atitlan",

            // Guatemala City suburbs
            mixco: "guatemala-city",
            "villa-nueva": "guatemala-city",
            "san-miguel-petapa": "guatemala-city",
        },

      CL: {
        // Santiago districts
        cerrillos: "santiago",
        "estacion-central": "santiago",
        "estaci-n-central": "santiago",
        huechuraba: "santiago",
        independencia: "santiago",
        "la-florida": "santiago",
        "la-reina": "santiago",
        "las-condes": "santiago",
        "lo-barnechea": "santiago",
        "lo-prado": "santiago",
        maipu: "santiago",
        maip: "santiago",
        nunoa: "santiago",
        "u-oa": "santiago",
        "pedro-aguirre-cerda": "santiago",
        penalolen: "santiago",
        "pe-alol-n": "santiago",
        providencia: "santiago",
        pudahuel: "santiago",
        quilicura: "santiago",
        recoleta: "santiago",
        renca: "santiago",
        "san-miguel": "santiago",
        vitacura: "santiago",
        "menlo-park": "valparaiso",
    },

    MY: {
    malaysia: "kluang",
    },
    KW: {
    kuwait: "mahboula",
    },

      SE: {
        goteborg: "gothenburg",
        goeteborg: "gothenburg",

        // Stockholm districts
        solna: "stockholm",
        tukholma: "stockholm",
        alvsjo: "stockholm",
        lvsj: "stockholm",
        farsta: "stockholm",
        kista: "stockholm",
        spanga: "stockholm",
        "sp-nga": "stockholm",
        vallingby: "stockholm",
        "v-llingby": "stockholm",
    },

        DK: {
            // Copenhagen districts
            "2300-copenhagen-s": "copenhagen",
            bronshoj: "copenhagen",
            "br-nsh-j": "copenhagen",
            frederiksberg: "copenhagen",
            valby: "copenhagen",
            vanlose: "copenhagen",
            vanloese: "copenhagen",
            "vanl-se": "copenhagen",
        },

      SG: {
        "alexandra-road": "singapore",
        anchorpoint: "singapore",
        bedok: "singapore",
        geylang: "singapore",
        habourfront: "singapore",
        "jurong-point": "singapore",
        katong: "singapore",
        "new-tech-park": "singapore",
        "potong-pasir": "singapore",
        punggol: "singapore",
        "zhenghua-community-club": "singapore",
    },

    AU: {
        "airport-west": "melbourne",
        armadale: "melbourne",
        ashburton: "melbourne",
        "bentleigh-east": "melbourne",
        blackburn: "melbourne",
        braybrook: "melbourne",
        brunswick: "melbourne",
        "brunswick-east": "melbourne",
        camberwell: "melbourne",
        "caulfield-south": "melbourne",
        clayton: "melbourne",
        dandenong: "melbourne",
        derrimut: "melbourne",
        fitzroy: "melbourne",
        footscray: "melbourne",
        "glen-waverley": "melbourne",
        greensborough: "melbourne",
        hampton: "melbourne",
        heidelberg: "melbourne",
        "meadow-heights": "melbourne",
        "moonee-ponds": "melbourne",
        mulgrave: "melbourne",
        nunawading: "melbourne",
        "oakleigh-east": "melbourne",
        "oakleigh-south": "melbourne",
        "port-melbourne": "melbourne",
        ravenhall: "melbourne",
        "south-yarra": "melbourne",
        southbank: "melbourne",
        thomastown: "melbourne",
        "vermont-south": "melbourne",
            // Sydney suburbs
        alexandria: "sydney",
        auburn: "sydney",
        blacktown: "sydney",
        burwood: "sydney",
        canterbury: "sydney",
        "castle-hill": "sydney",
        "concord-west": "sydney",
        haberfield: "sydney",
        "lane-cove": "sydney",
        leichhardt: "sydney",
        meadowbank: "sydney",
        newtown: "sydney",
        "north-kellyville": "sydney",
        oatley: "sydney",
        ramsgate: "sydney",
        rockdale: "sydney",
        "rose-bay": "sydney",
        "st-ives": "sydney",
        "taren-point": "sydney",
        yagoona: "sydney",
            // Brisbane suburbs
        "arana-hills": "brisbane",
        banyo: "brisbane",
        bellbowrie: "brisbane",
        carina: "brisbane",
        fairfield: "brisbane",
        moorooka: "brisbane",
        morningside: "brisbane",
        "mt-ommaney": "brisbane",
        "new-farm": "brisbane",
        rochedale: "brisbane",
        "spring-hill": "brisbane",
        sunnybank: "brisbane",
        "upper-kedron": "brisbane",
        woolloongabba: "brisbane",
            // Perth suburbs
        bayswater: "perth",
        "bibra-lake": "perth",
        "canning-vale": "perth",
        claremont: "perth",
        "cockburn-central": "perth",
        dianella: "perth",
        duncraig: "perth",
        jandakot: "perth",
        mirrabooka: "perth",
        "mount-hawthorn": "perth",
        myaree: "perth",
        "osborne-park": "perth",
        "south-perth": "perth",
        "victoria-park": "perth",
        "west-leederville": "perth",
        willetton: "perth",
            // Adelaide suburbs
        "gepps-cross": "adelaide",
        magill: "adelaide",
        "mawson-lakes": "adelaide",
        norwood: "adelaide",
        "port-adelaide": "adelaide",
        thebarton: "adelaide",
        welland: "adelaide",
        "windsor-gardens": "adelaide",
            // Gold Coast suburbs
        ormeau: "gold-coast",
        carrara: "gold-coast",
        oxenford: "gold-coast",
        "pacific-pines": "gold-coast",
        pimpama: "gold-coast",
        "runaway-bay": "gold-coast",
        // Legacy city URLs
        rome: "roma",
        "manunda-cairns": "cairns",
        "parkwood-gold-coast": "gold-coast",
        "kenmore-brisbane": "brisbane",
    },

  IT: {
    roma: "rome",
    milano: "milan",
    napoli: "naples",
  },

  NO: {
    troms: "tromso",
    "mosj-en": "mosjoen",
    "kv-fjord": "kvaefjord",
    "b-rum": "baerum",
    "s-rreisa": "sorreisa",
    "sandnessj-en": "sandnessjoen",
  },

  CR: {
    // Legacy slug from San José before accent-aware slugification.
    "san-jos": "san-jose",
  },

  CO: {
    bogot: "bogota",
    "medell-n": "medellin",
  },

  PL: {
    "krak-w": "krakow",
    "wa-brzych": "walbrzych",
    "g-ogow": "glogow",
    "p-ock": "plock",
    "be-chatow": "belchatow",
  },

  ES: {
    "m-laga": "malaga",
    "val-ncia": "valencia",
  },

  FR: {
    chirolles: "echirolles",
  },

  EC: {
    "ba-os-de-agua-santa": "banos-de-agua-santa",
    "monta-ita": "montanita",
  },

  NI: {
    "le-n": "leon",
  },

  NZ: {
    "shirley-christchurch": "christchurch",
    },
};

const EXTRA_CITY_SLUG_ALIASES: Record<string, Record<string, string>> = {
  NZ: {
    "glen-innes": "auckland",
    "highland-park": "auckland",
    kelston: "auckland",
    "royal-oak": "auckland",
    "mairangi-bay": "auckland",
    ormiston: "auckland",
    barrington: "christchurch",
    bishopdale: "christchurch",
    "new-plymouth-cbd": "new-plymouth",
    papamoa: "tauranga",
  },

  DK: {
    "aarhus-c": "aarhus",
    "aarhus-n": "aarhus",
    "viby-j": "aarhus",
    risskov: "aarhus",
    brabrand: "aarhus",
    tilst: "aarhus",
    hojbjerg: "aarhus",
    "aalborg-so": "aalborg",
    "esbjerg-n": "esbjerg",
    "randers-c": "randers",
    "randers-nv": "randers",
    "randers-so": "randers",
  },

  US: {
    "new-york-city": "new-york",
    brooklyn: "new-york",
    "staten-island": "new-york",
    hermitage: "nashville",
  },

  AU: {
    "botanic-ridge": "melbourne",
    "clyde-north": "melbourne",
    "cranbourne-west": "melbourne",
    kalkallo: "melbourne",
    lilydale: "melbourne",
    lynbrook: "melbourne",
    officer: "melbourne",
    pakenham: "melbourne",
    tarneit: "melbourne",
    wollert: "melbourne",

    winnellie: "darwin",

    gungahlin: "canberra",
    charnwood: "canberra",
    wanniassa: "canberra",

    invermay: "launceston",
    "south-launceston": "launceston",

    "north-wollongong": "wollongong",
    coniston: "wollongong",

    corio: "geelong",
    newcomb: "geelong",
  },

  CA: {
    dartmouth: "halifax",
    bedford: "halifax",
    "lower-sackville": "halifax",
    chicoutimi: "saguenay",
    jonquiere: "saguenay",
  },

  ES: {
    "bravo-murillo": "madrid",
    hortaleza: "madrid",
    "palma-de-mallorca": "palma",
  },

  BR: {
    guara: "brasilia",
  },

  JP: {
    "sapporo-city": "sapporo",
  },

  PH: {
    "makati-city": "makati",
  },

  HK: {
    "kwun-tong": "hong-kong",
  },

  SE: {
    oxie: "malmo",
  },

  GB: {
    wallington: "london",
  },

  ZA: {
    sandton: "johannesburg",
    randburg: "johannesburg",
    roodepoort: "johannesburg",
  },
};

const EXTRA_ALIAS_TARGET_STATES: Record<string, Record<string, string>> = {
  US: {
    "new-york": "NY",
    nashville: "TN",
  },
  AU: {
    melbourne: "VIC",
    darwin: "NT",
    canberra: "ACT",
    launceston: "TAS",
    wollongong: "NSW",
    geelong: "VIC",
  },
};

// Keep existing city URLs for the primary state; qualify homonyms elsewhere.
const PRIMARY_CITY_STATES: Record<string, Record<string, string>> = {
  US: {
    ashland: "OR",
    columbus: "OH",
    greenville: "NC",
    jacksonville: "FL",
    madison: "WI",
    taylor: "MI",
    washington: "DC",
  },
};

export function resolveCitySlug(
  countryCode: string,
  citySlug: string,
  stateCode?: string | null
) {
  const country = countryCode.toUpperCase();
  const normalized = citySlug.toLowerCase().replace(/-3$/, "");
  const state = stateCode?.trim().toUpperCase();

  const extraAlias =
    EXTRA_CITY_SLUG_ALIASES[country]?.[normalized];

  const expectedState = extraAlias
    ? EXTRA_ALIAS_TARGET_STATES[country]?.[extraAlias]
    : undefined;

  if (
    expectedState &&
    state &&
    /^[A-Z]{2,3}$/.test(state) &&
    state !== expectedState
  ) {
    return `${normalized}-${state.toLowerCase()}`;
  }

  let canonical =
    extraAlias ||
    CITY_SLUG_ALIASES[country]?.[normalized] ||
    normalized;

  const primaryStates = PRIMARY_CITY_STATES[country] || {};
  const qualified = canonical.match(/^(.+)-([a-z]{2})$/);

  if (
    qualified &&
    primaryStates[qualified[1]] === qualified[2].toUpperCase()
  ) {
    canonical = qualified[1];
  }

  const primary = primaryStates[canonical];

  return primary &&
    state &&
    /^[A-Z]{2}$/.test(state) &&
    state !== primary
    ? `${canonical}-${state.toLowerCase()}`
    : canonical;
}
export function formatCityPageName(
  countryCode: string,
  citySlug: string,
  fallback?: string
) {
  const slug = resolveCitySlug(countryCode, citySlug);
  const country = countryCode.toUpperCase();
  const primaryStates = PRIMARY_CITY_STATES[country] || {};
  const localNames: Record<string, string> = {
    "CR:san-jose": "San José",
    "BR:sao-paulo": "São Paulo",
  };
  if (localNames[`${country}:${slug}`]) {
    return localNames[`${country}:${slug}`];
  }
  const format = (value: string) =>
    value.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  if (primaryStates[slug]) return `${format(slug)}, ${primaryStates[slug]}`;
  const qualified = slug.match(/^(.+)-([a-z]{2})$/);
  if (qualified && primaryStates[qualified[1]]) {
    return `${format(qualified[1])}, ${qualified[2].toUpperCase()}`;
  }
  return fallback || format(slug);
}

/**
 * Slug as produced by the OLD slugify (non-ASCII letters were dropped):
 * "Zürich" -> "z-rich", "Brønnøysund" -> "br-nn-ysund".
 * Used only to recognise legacy URLs that Google still crawls.
 */
export function legacySlugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
