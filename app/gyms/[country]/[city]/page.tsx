export const revalidate = 86400;
import Link from "next/link";
import { visitorPassLabel } from "@/lib/visitorPass";
import { cache } from "react";
import { supabase } from "@/lib/supabase";
import countriesList from "world-countries";
import Footer from "@/app/components/Footer";
import Header from "../../../components/Header";
import { notFound, permanentRedirect } from "next/navigation";
import TravelGuides from "@/app/components/TravelGuides";
import Breadcrumbs from "@/app/components/Breadcrumbs";
import { slugify } from "@/lib/slugify";
import { unstable_cache } from "next/cache";
import {
  resolveCitySlug,
  legacySlugify,
  formatCityPageName,
} from "@/lib/cityAliases";
import GymListingGrid from "@/app/components/GymListingGrid";

type CityPageProps = {
  params: Promise<{
    country: string;
    city: string;
  }>;
};

type Gym = {
  id: number;
  name: string;
  type: string | null;
  secondary_types?: string[] | null;
  description: string | null;
  country: string | null;
  city: string | null;
  state_code: string | null;
  photo_url: string | null;
  day_pass_price: number | null;
  week_pass_price: number | null;
  month_pass_price: number | null;
  day_pass_note: string | null;
  currency: string | null;
  price_verified_at: string | null;
  shower: boolean | null;
  free_trial: boolean | null;
};


const REGION_NAMES: Record<string, Record<string, string>> = {
  ID: { BA: "Bali" },
  US: {
    AL: "Alabama",
    AK: "Alaska",
    AZ: "Arizona",
    AR: "Arkansas",
    CA: "California",
    CO: "Colorado",
    CT: "Connecticut",
    DE: "Delaware",
    DC: "District of Columbia",
    FL: "Florida",
    GA: "Georgia",
    HI: "Hawaii",
    ID: "Idaho",
    IL: "Illinois",
    IN: "Indiana",
    IA: "Iowa",
    KS: "Kansas",
    KY: "Kentucky",
    LA: "Louisiana",
    ME: "Maine",
    MD: "Maryland",
    MA: "Massachusetts",
    MI: "Michigan",
    MN: "Minnesota",
    MS: "Mississippi",
    MO: "Missouri",
    MT: "Montana",
    NE: "Nebraska",
    NV: "Nevada",
    NH: "New Hampshire",
    NJ: "New Jersey",
    NM: "New Mexico",
    NY: "New York",
    NC: "North Carolina",
    ND: "North Dakota",
    OH: "Ohio",
    OK: "Oklahoma",
    OR: "Oregon",
    PA: "Pennsylvania",
    RI: "Rhode Island",
    SC: "South Carolina",
    SD: "South Dakota",
    TN: "Tennessee",
    TX: "Texas",
    UT: "Utah",
    VT: "Vermont",
    VA: "Virginia",
    WA: "Washington",
    WV: "West Virginia",
    WI: "Wisconsin",
    WY: "Wyoming",
  },

  CA: {
    AB: "Alberta",
    BC: "British Columbia",
    MB: "Manitoba",
    NB: "New Brunswick",
    NL: "Newfoundland and Labrador",
    NS: "Nova Scotia",
    NT: "Northwest Territories",
    NU: "Nunavut",
    ON: "Ontario",
    PE: "Prince Edward Island",
    QC: "Quebec",
    SK: "Saskatchewan",
    YT: "Yukon",
  },

  AU: {
    NSW: "New South Wales",
    VIC: "Victoria",
    QLD: "Queensland",
    WA: "Western Australia",
    SA: "South Australia",
    TAS: "Tasmania",
    ACT: "Australian Capital Territory",
    NT: "Northern Territory",
  },
};



function resolveCountryFromSlug(slug: string) {
  const normalizedSlug = slug.toLowerCase();

  const specialCases: Record<string, string> = {
    "sint-maarten": "SX",
    "saint-maarten": "SX",
    "saint-martin": "MF",
    "fiji-islands": "FJ",
    "estona": "EE",
    "cura-ao": "CW",
    "bonaire": "BQ",

    turkey: "TR",
    turkiye: "TR",

    usa: "US",
    england: "GB",
    wales: "GB",
    "the-netherlands": "NL",
    "cote-d-ivoire": "CI",
    "c-te-d-ivoire": "CI", // legacy slug (old slugify dropped the accent)
    barhain: "BH",
  };

  const specialCode = specialCases[normalizedSlug];

  const country = countriesList.find((item) => {
    if (
      specialCode &&
      item.cca2.toUpperCase() === specialCode
    ) {
      return true;
    }

    return (
      slugify(item.name.common) === normalizedSlug ||
      item.cca2.toLowerCase() === normalizedSlug
    );
  });

  if (!country) {
    return null;
  }

  return {
    code: country.cca2.toUpperCase(),
    name: country.name.common,
    canonicalSlug:
      country.cca2.toUpperCase() === "BQ"
        ? "bonaire"
        : slugify(country.name.common),
  };
}



function formatPrice(gym: Gym) {
  return visitorPassLabel(gym);
}

function formatShower(gym: Gym) {
  if (gym.shower === true) return "🚿 Shower";
  if (gym.shower === false) return "No shower";
  return "Shower unknown";
}

// Targeted CTR experiment for pages with substantial Search Console visibility.
const CITY_CTR_TESTS = new Set([
  "KR:seoul",
  "TH:bangkok",
  "BR:sao-paulo",
  "CR:san-jose",
]);

// Short, visible local-language guidance; the directory remains in English.
const CITY_LOCAL_GUIDANCE: Record<string, { lang: string; text: string }> = {
  "KR:seoul": {
    lang: "ko",
    text: "서울에서 헬스장 일일권을 찾고 계신가요? 위 목록에서 헬스장별 일일 이용 요금과 시설을 비교하고 방문 전 이용 조건을 확인하세요.",
  },
  "TH:bangkok": {
    lang: "th",
    text: "กำลังมองหาฟิตเนสรายวันในกรุงเทพฯ ใช่ไหม? เปรียบเทียบค่าเข้าใช้บริการรายวันและสิ่งอำนวยความสะดวกในรายการด้านบน และตรวจสอบเงื่อนไขก่อนเข้าใช้บริการ",
  },
  "BR:sao-paulo": {
    lang: "pt-BR",
    text: "Procura uma diária de academia em São Paulo? Compare os preços de acesso avulso e as instalações na lista acima. Confira as condições de entrada antes de treinar.",
  },
  "CR:san-jose": {
    lang: "es",
    text: "¿Buscas un pase diario de gimnasio en San José? Compara el precio de la entrada por día y las instalaciones de cada gimnasio. Consulta las condiciones de acceso antes de entrenar.",
  },
};

type PassPriceField = "day_pass_price" | "week_pass_price" | "month_pass_price";

function getCityPriceRanges(gyms: Gym[], field: PassPriceField = "day_pass_price") {
  const pricesByCurrency = new Map<string, number[]>();

  for (const gym of gyms) {
    const price = Number(gym[field]);
    const currency = gym.currency?.trim().toUpperCase();

    if (!Number.isFinite(price) || price <= 0 || !currency) {
      continue;
    }

    const prices = pricesByCurrency.get(currency) ?? [];
    prices.push(price);
    pricesByCurrency.set(currency, prices);
  }

  return Array.from(pricesByCurrency, ([currency, prices]) => {
    const sorted = [...prices].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    const median =
      sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid];

    return {
      currency,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      median,
      count: sorted.length,
    };
  });
}

const CITY_PASS_PERIODS: { field: PassPriceField; label: string }[] = [
  { field: "day_pass_price", label: "Day pass" },
  { field: "week_pass_price", label: "Week pass" },
  { field: "month_pass_price", label: "Month pass" },
];

function getCityPassComparison(gyms: Gym[]) {
  return CITY_PASS_PERIODS.flatMap(({ field, label }) =>
    getCityPriceRanges(gyms, field)
      .filter(({ currency }) => /^[A-Z]{3}$/.test(currency))
      .sort((a, b) => b.count - a.count || a.currency.localeCompare(b.currency))
      .map((range) => {
        const lowest = gyms.filter((gym) =>
          gym.currency?.trim().toUpperCase() === range.currency &&
          Number(gym[field]) === range.min
        );
        return {
          ...range,
          field,
          label,
          lowestGym: lowest[0],
          tiedCount: lowest.length - 1,
        };
      })
  );
}

function getCityMetadataCopy(
  cityName: string,
  countryName: string,
  gyms: Gym[],
  usePriceTitle = false
) {
  const count = gyms.length;

  if (count === 0) {
    return {
      title: `${cityName} Gym Day Passes & Prices | ${countryName}`,
      description:
        `Compare gym day passes in ${cityName}, ${countryName}. See prices, facilities and visitor access.`,
    };
  }

  const ranges = getCityPriceRanges(gyms);

  const knownRanges = ranges.filter(
    ({ currency }) => /^[A-Z]{3}$/.test(currency)
  );

  const formatter = new Intl.NumberFormat("en", {
    maximumFractionDigits: 3,
  });

  const priceRange = ranges.length === 1 && knownRanges.length === 1
    ? knownRanges[0]
    : null;
  const priceTitle = priceRange
    ? `${cityName} Gym Day Passes from ${formatter.format(priceRange.min)} ${priceRange.currency}`
    : null;
  // Retain the proven directory title elsewhere, and when a price is unknown.
  const title =
    usePriceTitle && priceTitle && `${priceTitle} | DayPassGyms`.length <= 65
      ? priceTitle
      : `${cityName} Gym Day Passes – ${count} ${count === 1 ? "Gym" : "Gyms"}`;

  const intro =
    count === 1
      ? `Find a gym in ${cityName}, ${countryName}.`
      : `Compare ${count} gyms in ${cityName}, ${countryName}.`;

  let priceText = "";

  if (ranges.length === 1 && knownRanges.length === 1) {
    const { currency, min, max } = knownRanges[0];

    const low = formatter.format(min);
    const high = formatter.format(max);

    priceText =
      min === max
        ? `Listed day pass price: ${low} ${currency}.`
        : `Day passes from ${low} to ${high} ${currency}.`;
  } else if (knownRanges.length > 1) {
    priceText = "Compare day pass prices by currency.";
  } else if (
    ranges.length === 0 &&
    gyms.some((gym) => gym.free_trial === true)
  ) {
    priceText = "Free trials available.";
  }

  const description = [
    intro,
    priceText,
    "Check prices, facilities and visitor access before you train.",
  ]
    .filter(Boolean)
    .join(" ");

  return { title, description };
}

export async function generateMetadata({ params }: CityPageProps) {
  const { country, city } = await params;

  const resolvedCountry = resolveCountryFromSlug(country);

  if (!resolvedCountry) {
    return {
      title: "City not found",
    };
  }

  const countryName = resolvedCountry.name;

  const canonicalCitySlug = resolveCitySlug(
    resolvedCountry.code,
    city
  );

  const cityName = formatCityPageName(resolvedCountry.code, canonicalCitySlug);

  const metadataGyms =
    city.toLowerCase() === canonicalCitySlug &&
    country.toLowerCase() === resolvedCountry.canonicalSlug
      ? await fetchCityGyms(resolvedCountry.code, canonicalCitySlug)
      : [];

  const { title, description } = getCityMetadataCopy(
    cityName,
    countryName,
    metadataGyms,
    CITY_CTR_TESTS.has(`${resolvedCountry.code}:${canonicalCitySlug}`)
  );

    const socialTitle = `${title} | DayPassGyms`;
  const canonicalUrl =
    `https://www.daypassgyms.com/gyms/${resolvedCountry.canonicalSlug}/${canonicalCitySlug}`;

  return {
    title,
    description,

    alternates: {
      canonical: canonicalUrl,
    },

    openGraph: {
      title: socialTitle,
      description,
      url: canonicalUrl,
      siteName: "DayPassGyms",
      type: "website",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: "DayPassGyms",
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: ["/og-image.png"],
    },
  };
}

async function fetchCityGymsUncached(
  countryCode: string | null,
  citySlug: string
): Promise<Gym[]> {
  if (!countryCode) return [];

  const fields =
    "id, name, type, secondary_types, description, country, city, state_code, photo_url, day_pass_price, week_pass_price, month_pass_price, day_pass_note, currency, price_verified_at, shower, free_trial";

  const cityRows = await fetchCountryCities(countryCode);

  const matchingCityNames = [
    ...new Set(
      cityRows
        .filter(row => row.city && resolveCitySlug(countryCode, slugify(row.city), row.state_code) === citySlug)
        .map(row => row.city)
        .filter((value): value is string => Boolean(value))
    ),
  ];

  if (matchingCityNames.length === 0) {
    return [];
  }

  const pageSize = 1000;
  let from = 0;
  const rows: Gym[] = [];

  while (true) {
    const { data, error } = await supabase
      .from("spots")
      .select(fields)
      .eq("country", countryCode)
      .in("city", matchingCityNames)
      .order("name")
      .order("id")
      .range(from, from + pageSize - 1);

    if (error) throw error;

    rows.push(...((data || []) as Gym[]).filter(
      gym => gym.city && resolveCitySlug(countryCode, slugify(gym.city), gym.state_code) === citySlug
    ));

    if (!data || data.length < pageSize) break;

    from += pageSize;
  }

  return rows;
}

const fetchCityGyms = cache(fetchCityGymsUncached);

async function fetchCountryCitiesUncached(
  countryCode: string | null
): Promise<{ city: string | null; state_code: string | null }[]> {
  if (!countryCode) return [];

  const pageSize = 1000;
  let from = 0;
  let rows: { city: string | null; state_code: string | null }[] = [];

  while (true) {
    const { data, error } = await supabase
      .from("spots")
      .select("city, state_code")
      .eq("country", countryCode)
      .order("id")
      .range(from, from + pageSize - 1);

    if (error) throw error;

    rows.push(...((data || []) as { city: string | null; state_code: string | null }[]));

    if (!data || data.length < pageSize) break;

    from += pageSize;
  }

  return rows;
}

const fetchCountryCities = unstable_cache(
  fetchCountryCitiesUncached,
  ["country-cities-v2"],
  {
    revalidate: 86400,
    tags: ["country-cities"],
  }
);

export default async function CityPage({ params }: CityPageProps) {
  const { country, city } = await params;

  const resolvedCountry = resolveCountryFromSlug(country);

  if (!resolvedCountry) {
    notFound();
  }

  const canonicalCitySlug = resolveCitySlug(
    resolvedCountry.code,
    city
  );

  if (city.toLowerCase() !== canonicalCitySlug) {
    permanentRedirect(
      `/gyms/${resolvedCountry.canonicalSlug}/${canonicalCitySlug}`
    );
  }

  if (
    country.toLowerCase() !==
    resolvedCountry.canonicalSlug
  ) {
    permanentRedirect(
      `/gyms/${resolvedCountry.canonicalSlug}/${city}`
    );
  }

  const countryCode = resolvedCountry.code;
  const countryName = resolvedCountry.name;

  const cityName = formatCityPageName(countryCode, city);
  const localGuidance = CITY_LOCAL_GUIDANCE[`${countryCode}:${canonicalCitySlug}`];

  const [gyms, countryCities] = await Promise.all([
    fetchCityGyms(countryCode, city),
    fetchCountryCities(countryCode),
  ]);

  if (!gyms || gyms.length === 0) {
    const countrySlug = resolvedCountry.canonicalSlug;
    const requestedCity = city.toLowerCase();

    // 1) Legacy slugs from the old slugify (accents dropped): "z-rich" -> "zurich".
    const legacyCityName = countryCities
      .map((row) => row.city)
      .find(
        (name): name is string =>
          Boolean(name) && legacySlugify(name as string) === requestedCity
      );

    if (legacyCityName) {
      const target = resolveCitySlug(
        countryCode,
        slugify(legacyCityName)
      );

      if (target && target !== requestedCity) {
        permanentRedirect(`/gyms/${countrySlug}/${target}`);
      }
    }

    // 2) Legacy "-N" suffix (e.g. "brockville-4") -> base city.
    const suffixed = requestedCity.match(/^(.+)-\d{1,2}$/);

    if (suffixed) {
      permanentRedirect(
        `/gyms/${countrySlug}/${resolveCitySlug(countryCode, suffixed[1])}`
      );
    }

    notFound();
  }

  const cityRegionCode =
  gyms.find((gym) => gym.state_code)?.state_code?.toUpperCase() || null;

const cityRegionName =
  cityRegionCode
    ? REGION_NAMES[countryCode]?.[cityRegionCode] || null
    : null;

const breadcrumbItems = [
  {
    label: "Home",
    href: "/",
  },
  {
    label: "Gyms",
    href: "/gyms",
  },
  {
    label: countryName,
    href: `/gyms/${resolvedCountry.canonicalSlug}`,
  },

  ...(cityRegionName
    ? [
        {
          label: cityRegionName,
          href:
            `/gyms/${resolvedCountry.canonicalSlug}` +
            `/region/${slugify(cityRegionName)}`,
        },
      ]
    : []),

  {
    label: cityName,
    href: `/gyms/${resolvedCountry.canonicalSlug}/${city}`,
  },
];

const breadcrumbStructuredData = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: breadcrumbItems.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.label,
    item: `https://www.daypassgyms.com${item.href}`,
  })),
};

  const itemListStructuredData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Gyms with day passes in ${cityName}, ${countryName}`,
    itemListElement: gyms.map((gym, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: gym.name,
      url: `https://www.daypassgyms.com/gym/${slugify(gym.name)}-${gym.id}`,
    })),
  };

const priceRanges = getCityPriceRanges(gyms);
const passComparison = getCityPassComparison(gyms);

const freeTrialCount = gyms.filter(
  (gym) => gym.free_trial === true
).length;

const showerCount = gyms.filter(
  (gym) => gym.shower === true
).length;

const formatAmount = (value: number) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);

const hasFreeTrialOnly = gyms.some(
  (gym) =>
    gym.free_trial === true &&
    (gym.day_pass_price === null || gym.day_pass_price === undefined)
);

const priceRangeText =
  priceRanges.length > 0
    ? priceRanges
        .map((range) => {
          const min = new Intl.NumberFormat().format(range.min);
          const max = new Intl.NumberFormat().format(range.max);

          return range.min === range.max
            ? `${min} ${range.currency}`
            : `${min}-${max} ${range.currency}`;
        })
        .join(" • ")
    : hasFreeTrialOnly
      ? "Free trial only"
      : "Unknown";

const relatedCitiesMap = new Map<
  string,
  { slug: string; name: string; count: number }
>();

countryCities.forEach((gym) => {
  if (!gym.city) return;

  const rawSlug = slugify(gym.city);

  if (!rawSlug) return;

  const canonicalSlug = resolveCitySlug(
    countryCode,
    rawSlug,
    gym.state_code
  );

  // Exclude current city
  if (canonicalSlug === city) return;

  const existing = relatedCitiesMap.get(canonicalSlug);

  if (existing) {
    existing.count += 1;
  } else {
    relatedCitiesMap.set(canonicalSlug, {
      slug: canonicalSlug,
      name: formatCityPageName(countryCode, canonicalSlug),
      count: 1,
    });
  }
});

const relatedCities = Array.from(
  relatedCitiesMap.values()
)
  .sort((a, b) => b.count - a.count)
  .slice(0, 8);

  return (
    <>
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(itemListStructuredData),
      }}
    />
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(breadcrumbStructuredData),
      }}
    />
    <main className="min-h-screen bg-[#F7F7F5] font-[family-name:var(--font-space)]">
      <section className="relative overflow-hidden bg-[#0C0C0C]">
        <div className="pointer-events-none absolute -right-10 -top-20 h-80 w-80 rounded-full bg-[#C8F135]/5" />
        <div className="pointer-events-none absolute right-16 top-8 h-44 w-44 rounded-full bg-[#C8F135]/[0.03]" />

        <div className="relative mx-auto max-w-7xl px-6 py-5">
          <Header />

          <div className="pb-16 pt-14">
            <Breadcrumbs
              light
              items={breadcrumbItems}
            />

            <p className="mb-4 mt-8 text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">
              City directory
            </p>

            <h1 className="max-w-3xl text-[56px] font-extrabold leading-[0.93] tracking-[-2.5px] text-white md:text-[72px]">
              Gym day passes in<br />
              <span className="text-[#C8F135]">{cityName}.</span>
            </h1>

            <p className="mt-5 max-w-lg text-[14px] leading-relaxed text-[#777]">
              Find gyms with day passes or short-term access in {cityName}, {countryName}. Compare
              single-visit prices, facilities and visitor access, and find a gym
              without a membership.
            </p>
          </div>
        </div>

        <div className="border-t border-[#1e1e1e] bg-[#111]">
          <div className="mx-auto max-w-7xl divide-x divide-[#1e1e1e] px-0 md:flex">
            <div className="flex-1 px-6 py-4">
              <div className="text-[26px] font-extrabold leading-none tracking-[-1px] text-[#C8F135]">
                {(gyms || []).length}
              </div>
              <div className="mt-1 text-[11px] tracking-[0.04em] text-[#888]">
                gyms listed
              </div>
            </div>

            <div className="flex-1 px-6 py-4">
              <div className="text-[26px] font-extrabold leading-none tracking-[-1px] text-white">
                {countryName}
              </div>
              <div className="mt-1 text-[11px] tracking-[0.04em] text-[#888]">
                country
              </div>
            </div>

            <div className="flex-1 px-6 py-4">
              <div className="text-[26px] font-extrabold leading-none tracking-[-1px] text-[#C8F135]">
                {priceRangeText}
              </div>
              <div className="mt-1 text-[11px] tracking-[0.04em] text-[#888]">
                price range
              </div>
            </div>

            <div className="flex-1 px-6 py-4">
              <div className="text-[26px] font-extrabold leading-none tracking-[-1px] text-white">
                Day pass
              </div>
              <div className="mt-1 text-[11px] tracking-[0.04em] text-[#888]">
                price focused
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="gyms" className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-6">
          <p className="inline-flex rounded-full bg-[#2F380B] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">
            Gyms
          </p>

          <h2 className="mt-1 text-[22px] font-extrabold tracking-[-0.5px] text-[#0C0C0C]">
            Gyms with day passes in {cityName}
          </h2>

          <p className="mt-1 text-[13px] text-[#999]">
            {cityName} currently has {(gyms || []).length} listed gym
            {(gyms || []).length > 1 ? "s" : ""} with day-pass or short-term access information.
          </p>
        </div>

        {passComparison.length > 0 && (
          <section aria-labelledby="visitor-pass-prices" className="mb-6 rounded-[14px] border border-[#E4E4E1] bg-white p-4 md:p-5">
            <h3 id="visitor-pass-prices" className="text-[17px] font-extrabold tracking-[-0.3px] text-[#111]">
              Compare visitor pass prices in {cityName}
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full table-fixed text-left text-[12px] leading-relaxed text-[#333] md:text-[14px]">
                <thead className="border-b border-[#E4E4E1] text-[#555]">
                  <tr>
                    <th scope="col" className="w-[28%] pb-2 pr-2 font-semibold">Pass</th>
                    <th scope="col" className="w-[33%] pb-2 pr-2 font-semibold">Listed prices</th>
                    <th scope="col" className="pb-2 font-semibold">Lowest listed price at</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEE]">
                  {passComparison.map((range) => (
                    <tr key={`${range.field}-${range.currency}`}>
                      <th scope="row" className="py-3 pr-2 align-top font-bold text-[#111]">
                        {range.label}
                        <span className="block font-normal text-[#555]">{range.count} {range.count === 1 ? "gym" : "gyms"}</span>
                      </th>
                      <td className="py-3 pr-2 align-top font-bold tabular-nums text-[#111]">
                        {formatAmount(range.min)}{range.min !== range.max ? `–${formatAmount(range.max)}` : ""} {range.currency}
                      </td>
                      <td className="break-words py-3 align-top">
                        {range.lowestGym && (
                          <>
                            <Link href={`/gym/${slugify(range.lowestGym.name)}-${range.lowestGym.id}`} className="font-semibold text-[#35441B] underline decoration-[#A9B97A] underline-offset-2 hover:text-[#111]">
                              {range.lowestGym.name}
                            </Link>
                            {range.tiedCount > 0 && <span className="block text-[#555]">+{range.tiedCount} at the same price</span>}
                            {range.lowestGym.price_verified_at && (
                              <span className="block text-[11px] text-[#555]">Price record checked <time dateTime={range.lowestGym.price_verified_at}>{range.lowestGym.price_verified_at}</time></span>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[12px] text-[#555]">Only known paid pass prices are included. Free trials and unknown prices are excluded. Check each gym for access conditions and any additional fees.</p>
          </section>
        )}

        <GymListingGrid
          gyms={gyms.map((gym) => ({
            id: gym.id, name: gym.name, city: gym.city, type: gym.type,
            secondary_types: gym.secondary_types, description: gym.description,
            priceLabel: formatPrice(gym), showerLabel: formatShower(gym),
            dayPassPrice: gym.day_pass_price, weekPassPrice: gym.week_pass_price, monthPassPrice: gym.month_pass_price, currency: gym.currency,
          }))}
          priceFilter
          emptyMessage="No gyms found yet for this city."
        />
      </section>

    

                        <section className="border-t border-[#E4E4E1] bg-[#F7F7F5]">
                          <div className="mx-auto max-w-7xl px-6 py-16">
                            <div className="overflow-hidden rounded-[24px] border border-[#E4E4E1] bg-white">
                              <div className="grid md:grid-cols-[1.5fr_0.7fr]">

                                <div className="p-8 md:p-12">
                                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8BAA00]">
                                    TRAINING IN {cityName.toUpperCase()}
                                  </p>

                                  <h2 className="mt-3 max-w-xl text-[32px] font-extrabold leading-[1] tracking-[-1px] text-[#0C0C0C] md:text-[42px]">
                                    Finding a gym day pass in {cityName}
                                  </h2>

                                  <div className="mt-6 max-w-2xl space-y-4 text-[15px] leading-7 text-[#666]">
                                    <p>
                                      DayPassGyms currently lists{" "}
                                      <strong className="text-[#0C0C0C]">
                                        {gyms.length} {gyms.length === 1 ? "gym" : "gyms"}
                                      </strong>{" "}
                                      in {cityName}, {countryName} with day-pass or short-term access information.
                                    </p>

                                    {priceRanges.length > 0 && (
                                      <>
                                        <h3 className="pt-4 text-[20px] font-extrabold text-[#111]">
                                          How much does a gym day pass cost in {cityName}?
                                        </h3>

                                        {priceRanges.map((range) => (
                                          <p key={range.currency}>
                                            {range.count === 1 ? (
                                              <>
                                                The listed day-pass price is{" "}
                                                <strong className="text-[#111]">
                                                  {formatAmount(range.median)} {range.currency}
                                                </strong>.
                                              </>
                                            ) : (
                                              <>
                                                Based on {range.count} listed paid day-pass prices,
                                                the median price is{" "}
                                                <strong className="text-[#111]">
                                                  {formatAmount(range.median)} {range.currency}
                                                </strong>.
                                                {" "}
                                                {range.min !== range.max && (
                                                  <>
                                                    Prices range from {formatAmount(range.min)} to{" "}
                                                    {formatAmount(range.max)} {range.currency}.
                                                  </>
                                                )}
                                              </>
                                            )}
                                          </p>
                                        ))}
                                      </>
                                    )}

                                    {freeTrialCount > 0 && (
                                      <>
                                        <h3 className="pt-4 text-[20px] font-extrabold text-[#111]">
                                          Free gym trials in {cityName}
                                        </h3>

                                        <p>
                                          {freeTrialCount}{" "}
                                          {freeTrialCount === 1 ? "gym reports" : "gyms report"}{" "}
                                          a free-trial offer. Check eligibility and visitor
                                          conditions before your visit.
                                        </p>
                                      </>
                                    )}

                                    {showerCount > 0 && (
                                      <>
                                        <h3 className="pt-4 text-[20px] font-extrabold text-[#111]">
                                          Gyms with showers in {cityName}
                                        </h3>

                                        <p>
                                          {showerCount} out of {gyms.length} listed gyms have
                                          confirmed shower facilities.
                                        </p>
                                      </>
                                    )}

                                    <p>
                                      If you&apos;re visiting {cityName}, a gym day pass lets you train
                                      without committing to a long-term membership. Compare prices,
                                      facilities and visitor access information above before choosing
                                      where to work out.
                                    </p>

                                    {localGuidance && (
                                      <p lang={localGuidance.lang}>
                                        {localGuidance.text}
                                        {localGuidance.lang === "es" && (
                                          <>
                                            {" "}
                                            <Link href="/blog/gimnasios-con-pase-diario-sin-membresia" className="font-semibold underline underline-offset-2">
                                              Lee nuestra guía de pases diarios para viajeros.
                                            </Link>
                                          </>
                                        )}
                                      </p>
                                    )}
                                  </div>

                                  <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3">
                                    <Link
                                      href={`/gyms/${resolvedCountry.canonicalSlug}`}
                                      className="inline-flex items-center text-[14px] font-bold text-[#0C0C0C] transition hover:text-[#8BAA00]"
                                    >
                                      Browse all gym day passes in {countryName} →
                                    </Link>

                                    <Link
                                      href="/"
                                      className="inline-flex items-center text-[14px] font-bold text-[#0C0C0C] transition hover:text-[#8BAA00]"
                                    >
                                      Find a gym day pass near you →
                                    </Link>
                                  </div>
                                </div>

                                <div className="flex flex-col justify-center bg-[#0C0C0C] p-8 md:p-10">
                                  <div className="border-b border-[#242424] pb-6">
                                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#777]">
                                      Gyms listed
                                    </div>

                                    <div className="mt-2 text-[38px] font-extrabold tracking-[-1.5px] text-[#C8F135]">
                                      {gyms.length}
                                    </div>
                                  </div>

                                  <div className="border-b border-[#242424] py-6">
                                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#777]">
                                      Day-pass prices
                                    </div>

                                    <div className="mt-2 text-[22px] font-extrabold tracking-[-0.5px] text-white">
                                      {priceRangeText}
                                    </div>
                                  </div>

                                  <div className="pt-6">
                                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#777]">
                                      Location
                                    </div>

                                    <div className="mt-2 text-[18px] font-bold text-white">
                                      {cityName}, {countryName}
                                    </div>
                                  </div>
                                </div>

                              </div>
                            </div>
                          </div>
                        </section>

        {relatedCities.length > 0 && (
            <section className="mx-auto max-w-7xl px-6 pb-16">
              <div className="rounded-[24px] border border-[#E4E4E1] bg-white p-8 md:p-10">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8BAA00]">
                  MORE CITIES IN {countryName.toUpperCase()}
                </p>

                <h2 className="mt-3 text-[28px] font-extrabold tracking-[-0.7px] text-[#0C0C0C]">
                  Gym day passes in other {countryName} cities
                </h2>

                <p className="mt-3 max-w-2xl text-[14px] leading-6 text-[#777]">
                  Explore other cities in {countryName} where DayPassGyms lists gyms
                  with day-pass or flexible visitor access.
                </p>

                <div
                  className="mt-7 grid gap-3"
                  style={{
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(200px, 1fr))",
                  }}
                >
                  {relatedCities.map((relatedCity) => (
                    <Link
                      key={relatedCity.slug}
                      href={`/gyms/${resolvedCountry.canonicalSlug}/${relatedCity.slug}`}
                      className="group rounded-[14px] border border-[#EBEBEB] bg-[#FAFAF8] p-5 transition hover:-translate-y-0.5 hover:border-[#C8F135]"
                    >
                      <div className="text-[16px] font-extrabold tracking-[-0.4px] text-[#111] transition group-hover:text-[#789000]">
                        {relatedCity.name}
                      </div>

                      <div className="mt-2 text-[12px] text-[#888]">
                        {relatedCity.count}{" "}
                        {relatedCity.count === 1 ? "gym" : "gyms"} listed
                      </div>

                      <div className="mt-4 text-[12px] font-bold text-[#111]">
                        View gym day passes →
                      </div>
                    </Link>
                  ))}
                </div>

                <Link
                  href={`/gyms/${resolvedCountry.canonicalSlug}`}
                  className="mt-7 inline-flex text-[13px] font-bold text-[#0C0C0C] transition hover:text-[#789000]"
                >
                  Browse all gym day passes in {countryName} →
                </Link>
              </div>
            </section>
          )}

        <TravelGuides
          title={`Training in ${cityName}?`}
          description={`Before visiting a gym in ${cityName}, learn how gym day passes work, what to bring and how to compare gyms while travelling.`}
          limit={2}
        />
    </main>
    <Footer />
</>
  );
}