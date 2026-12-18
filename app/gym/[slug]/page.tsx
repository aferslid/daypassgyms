export const revalidate = 86400;
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import countriesList from "world-countries";
import GymMiniMapClient from "@/app/components/GymMiniMapClient";
import Footer from "@/app/components/Footer";
import Header from "../../components/Header";
import { notFound, permanentRedirect } from "next/navigation";
import fs from "fs";
import path from "path";
import Breadcrumbs, {
  type BreadcrumbItem,
} from "@/app/components/Breadcrumbs";
import { slugify } from "@/lib/slugify";
import { resolveCitySlug } from "@/lib/cityAliases";
import {
  formatGymType,
  getGymTypeBadgeClass,
} from "@/lib/gymType";
import TrackedOutboundLink from "@/app/components/TrackedOutboundLink";
import { SiGooglemaps } from "react-icons/si";
import { FaInstagram, FaPhone, FaGlobe, FaFacebook } from "react-icons/fa";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { getChainForGym } from "@/lib/chains";
import { GymPageContent } from "../../components/GymPanels";
import GymProfileView from "@/app/components/GymProfileView";
import { Ticket, MapPin } from "lucide-react";
import { weekPrice, dayPrice, formatPassAmount, noDayPass } from "@/lib/visitorPass";

type GymPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

type Gym = {
  id: number;
  name: string;
  type: string | null;
  description: string | null;
  country: string | null;
  city: string | null;
  state_code: string | null;
  lat: number | null;
  lng: number | null;
  photo_url: string | null;
  created_at: string | null;
  google_name: string | null;
  phone: string | null;
  address: string | null;
  website_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  google_maps_url: string | null;
  country_full: string | null;

  day_pass_price: number | null;
  day_pass_note: string | null;
  currency: string | null;
  shower: boolean | null;
  pool: boolean | null;
  wifi: boolean | null;
  locker: boolean | null;

  free_trial: boolean | null;
  free_trial_duration: string | null;
  week_pass_price: number | null;
  access_gender: string | null;
  price_verified_at: string | null;
  chain: string | null;
};

type RelatedGym = {
  id: number;
  name: string;
  type: string | null;
  country: string | null;
  country_full: string | null;
  city: string | null;
  day_pass_price: number | null;
  day_pass_note: string | null;
  currency: string | null;
  shower: boolean | null;
  week_pass_price: number | null;
  free_trial: boolean | null;
};

const getGymById = cache(async (gymId: number): Promise<Gym | null> => {
  const { data, error } = await supabase
    .from("spots")
    .select(
      "id, name, type, description, country, city, state_code, lat, lng, photo_url, created_at, google_name, phone, address, website_url, instagram_url, facebook_url, google_maps_url, country_full, day_pass_price, day_pass_note, currency, shower, pool, wifi, locker, free_trial, free_trial_duration, week_pass_price, access_gender, price_verified_at, access_gender, price_verified_at, chain"
    )
    .eq("id", gymId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as Gym | null) ?? null;
});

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

const fetchRelatedGyms = unstable_cache(
  async (
    country: string,
    city: string
  ): Promise<RelatedGym[]> => {
    const { data, error } = await supabase
      .from("spots")
      .select(
        "id, name, type, country, country_full, city, day_pass_price, day_pass_note, currency, shower, week_pass_price, free_trial"
      )
      .eq("country", country)
      .eq("city", city)
      .order("id")
      .limit(5);

    if (error) throw error;

    return (data || []) as RelatedGym[];
  },
  ["related-gyms-v1"],
  {
    revalidate: 86400,
    tags: ["related-gyms"],
  }
);


export async function generateMetadata({ params }: GymPageProps) {
  const { slug } = await params;
  const gymId = getIdFromSlug(slug);
    if (!gymId) {
      return {
        title: "Gym not found",
        description: "This gym listing could not be found.",
      };
    }

  const gym = await getGymById(gymId);

  if (!gym) {
    return {
      title: "Gym not found",
      description: "This gym listing could not be found.",
    };
  }

  const hasPaidPrice =
  dayPrice(gym) !== null;
const weeklyPrice = weekPrice(gym);
const weeklyLabel = weeklyPrice !== null ? formatPassAmount(weeklyPrice, gym.currency) : null;

const priceLabel = hasPaidPrice
  ? `${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(Number(gym.day_pass_price))} ${gym.currency || ""}`.trim()
  : null;

const locationLabel = [gym.city, gym.country_full]
  .filter(Boolean)
  .join(", ");

const titleLocation =
  gym.city || gym.country_full || "";

const isFreeTrialOnly = !hasPaidPrice && weeklyPrice === null &&
  (gym.day_pass_note === "Free trial only" || gym.free_trial === true);

const nameAlreadySaysGym =
  /\b(gym|fitness)\b/i.test(gym.name);

const dayPassLabel =
  nameAlreadySaysGym ? "Day Pass" : "Gym Day Pass";

const verifiedLabel = gym.price_verified_at
  ? new Date(
      `${gym.price_verified_at}T00:00:00`
    ).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    })
  : null;

// Keep the location in every title when available. It is more useful
// for local search than the repetitive brand suffix on longer titles.
// CTR test: shorter, recognizable names for the high-impression listings only.
const ctrTestNames: Record<number, string> = {
  157370: "24/7 Fitness",
  159667: "Smart Fit Escazú",
  161099: "Obsidian Gym Bali",
  159552: "Absolute Recomp Las Colinas",
  158453: "Athletic Fitness Diamond Mall",
};
const ctrTestName = ctrTestNames[gym.id];

const titleBase = !hasPaidPrice && weeklyLabel
  ? `${gym.name} Week Pass: ${weeklyLabel}`
  : isFreeTrialOnly
    ? `${gym.name} Free Trial`
    : priceLabel
      ? `${ctrTestName || gym.name} ${ctrTestName ? "Day Pass" : dayPassLabel}: ${priceLabel}`
      : `${gym.name} ${dayPassLabel} Price`;

const title = titleLocation
  ? `${titleBase} | ${titleLocation}`
  : titleBase;

// 65 characters is a soft editorial target, not a Google limit.
// Preserve the full gym name, pass information and location even if longer.
const brandedTitle = `${title} | DayPassGyms`;
const documentTitle = brandedTitle.length <= 65 ? brandedTitle : title;

const defaultDescription = !hasPaidPrice && weeklyLabel
  ? `Gym week pass at ${gym.name}: ${weeklyLabel}${locationLabel ? ` in ${locationLabel}` : ""}. ${noDayPass(gym) ? "No day pass available." : "Day pass not confirmed."}${gym.free_trial === true ? " Free trial also listed." : ""}${verifiedLabel ? ` Price checked ${verifiedLabel}.` : ""} See visitor access and facilities.`
  : isFreeTrialOnly
  ? `Free trial available at ${gym.name}${
      locationLabel ? ` in ${locationLabel}` : ""
    }.${verifiedLabel ? ` Access checked ${verifiedLabel}.` : ""} See facilities, showers, lockers and visitor access.`
  : priceLabel
    ? `Gym day pass at ${gym.name}: ${priceLabel}${
        locationLabel ? ` in ${locationLabel}` : ""
      }.${verifiedLabel ? ` Price checked ${verifiedLabel}.` : ""} See facilities, showers, lockers and visitor access.`
    : `Find gym day pass information for ${gym.name}${
        locationLabel ? ` in ${locationLabel}` : ""
      }.${verifiedLabel ? ` Access checked ${verifiedLabel}.` : ""} See facilities, showers, lockers and visitor access.`;
    
  // Describe confirmed visitor benefits instead of generic promises.
  // Read all amounts and facility flags from the current gym record.
  const confirmedFacilities = [
    gym.shower === true ? "showers" : "",
    gym.locker === true ? "lockers" : "",
    gym.wifi === true ? "Wi-Fi" : "",
    gym.pool === true ? "pool" : "",
  ].filter(Boolean);
  const description = ctrTestName && priceLabel
    ? [
        `${ctrTestName}${locationLabel ? ` in ${locationLabel}` : ""}: day pass ${priceLabel}.`,
        gym.id === 159667 && /\b(iva|tax)\b/i.test(gym.description || "") ? "Tax applies." : "",
        weeklyLabel ? `Week pass: ${weeklyLabel}.` : "",
        confirmedFacilities.length ? `Available: ${confirmedFacilities.join(", ")}.` : "",
        "Check visitor access before training.",
      ].filter(Boolean).join(" ")
    : defaultDescription;

  const canonicalSlug = `${slugify(gym.name)}-${gym.id}`;

  const canonicalUrl =
    `https://www.daypassgyms.com/gym/${canonicalSlug}`;

  return {
    title: { absolute: documentTitle },
    description,

    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "DayPassGyms",
      type: "website",
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
    },

    alternates: {
      canonical: canonicalUrl,
    },
  };
}

function getIdFromSlug(slug: string): number | null {
  // Legacy URLs look like "<name>-<id>-<n>" (e.g. puregym-ejbygade-159722-4).
  // Read the real id, then the page 301s to the canonical slug.
  const legacy = slug.match(/-(\d{5,})-\d{1,2}$/);
  const raw = legacy ? legacy[1] : slug.split("-").pop();
  const id = Number(raw);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  // Merged duplicate gym listings
  const gymIdAliases: Record<number, number> = {
    // Existing redirects
    162146: 158504,
    159315: 157260,
    157397: 158335,
    160227: 160896,
    158045: 160896,
    158043: 160886,

    // Costa Rica
    159662: 157371,

    // France
    161644: 161628,

    // Italy
    161359: 157888,
    161365: 157892,

    // Luxembourg
    159626: 161446,

    // Malta
    161133: 158062,

    // Mexico
    161085: 157331,
    161317: 157331,
    161326: 157332,

    // Vietnam
    160904: 157416,

        // Lithuania
    159456: 157253,

    // Moldova
    161137: 157883,

    // USA
    161821: 157942,
    161820: 157944,
    161901: 157943,

    // Canada
    162090: 158097,

    // Japan
    161596: 159602,
    161594: 159638,

    // Australia
    162149: 158646,
    162147: 158641,
  };

  return gymIdAliases[id] ?? id;
}

function formatPrice(
  gym: Pick<Gym, "day_pass_price" | "day_pass_note" | "currency">
) {
  if (gym.day_pass_price !== null && gym.day_pass_price !== undefined) {
    return `${new Intl.NumberFormat().format(gym.day_pass_price)} ${
      gym.currency || ""
    }`.trim();
  }

  if (gym.day_pass_note) {
    return gym.day_pass_note;
  }

  return "Price unknown";
}

function formatShower(gym: Pick<Gym, "shower">) {
  if (gym.shower === true) return "Yes";
  if (gym.shower === false) return "No";
  return "Unknown";
}


function getCountryName(code: string | null) {
  if (!code) return "";

  const specialCases: Record<string, string> = {
    SX: "Sint Maarten",
    MF: "Saint Martin",
    TR: "Türkiye",
    BQ: "Bonaire",
  };

  if (specialCases[code.toUpperCase()]) {
    return specialCases[code.toUpperCase()];
  }

  const country = countriesList.find(
    (c) => c.cca2.toUpperCase() === code.toUpperCase()
  );

  return country?.name.common || code;
}

function getFlagEmoji(countryCode: string | null) {
  if (!countryCode) return "🌍";

  return countryCode
    .toUpperCase()
    .replace(/./g, (char) =>
      String.fromCodePoint(127397 + char.charCodeAt(0))
    );
}

function RelatedGymCard({ gym }: { gym: RelatedGym }) {
  return (
    <Link
      href={`/gym/${slugify(gym.name)}-${gym.id}`}
      className="group rounded-[14px] border border-[#E2E2DD] bg-[#F7F7F5] p-5 transition hover:-translate-y-1 hover:border-[#C8F135]"
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#7E9700]">
        {gym.city || "Gym"}
      </p>

      <h3 className="mt-3 text-[17px] font-extrabold leading-tight tracking-[-0.4px] text-[#111] group-hover:underline">
        {gym.name}
      </h3>

      <div className="mt-5 flex flex-wrap gap-2">

        {gym.type && (
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold ${getGymTypeBadgeClass(gym.type)}`}
          >
            {formatGymType(gym.type)}
          </span>
        )}

        <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#555]">
          Day: {noDayPass(gym) ? "Not available" : dayPrice(gym) === null && weekPrice(gym) !== null ? "Not confirmed" : formatPrice(gym)}
        </span>

        {gym.week_pass_price !== null &&
          gym.week_pass_price !== undefined && (
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#555]">
              Week: {Number(gym.week_pass_price).toLocaleString("en-US")}{" "}
              {gym.currency || ""}
            </span>
          )}

        {gym.free_trial !== null &&
          gym.free_trial !== undefined && (
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#555]">
              Trial: {gym.free_trial ? "Yes" : "No"}
            </span>
          )}

        <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#555]">
          Shower: {formatShower(gym)}
        </span>

      </div>

      <p className="mt-5 text-[12px] font-bold text-[#111]">
        View gym →
      </p>
    </Link>
  );
}

export default async function GymPage({ params }: GymPageProps) {
  const { slug } = await params;
  const gymId = getIdFromSlug(slug);

  if (!gymId) {
    notFound();
  }

  const typedGym = await getGymById(gymId);

if (!typedGym) {
  notFound();
}

const gymChain =
  (
    (Number(typedGym.day_pass_price) > 0 &&
      typedGym.currency?.trim()) ||
    weekPrice(typedGym) !== null ||
    typedGym.free_trial === true
  )
    ? getChainForGym(
        typedGym.name,
        typedGym.country,
        typedGym.chain
      )
    : undefined;

  const weeklyPrice = weekPrice(typedGym);
  const isFreeTrialOnly = dayPrice(typedGym) === null && weeklyPrice === null &&
    (typedGym.day_pass_note === "Free trial only" || typedGym.free_trial === true);

  const canonicalSlug = `${slugify(typedGym.name)}-${typedGym.id}`;

  if (slug !== canonicalSlug) {
    permanentRedirect(`/gym/${canonicalSlug}`);
  }

  const countryName =
  typedGym.country_full || getCountryName(typedGym.country);

const countrySlug = slugify(countryName);

const countryCode = typedGym.country?.toUpperCase() || null;

const canonicalCitySlug =
  typedGym.city && countryCode
    ? resolveCitySlug(
        countryCode,
        slugify(typedGym.city),
        typedGym.state_code
      )
    : typedGym.city
      ? slugify(typedGym.city)
      : null;

const gymRegionName =
  countryCode && typedGym.state_code
    ? REGION_NAMES[countryCode]?.[
        typedGym.state_code.toUpperCase()
      ] || null
    : null;

const breadcrumbItems: BreadcrumbItem[] = [
  {
    label: "Home",
    href: "/",
  },
  {
    label: "Gyms",
    href: "/gyms",
  },
];

if (typedGym.country) {
  breadcrumbItems.push({
    label: countryName,
    href: `/gyms/${countrySlug}`,
  });
}

if (typedGym.country && gymRegionName) {
  breadcrumbItems.push({
    label: gymRegionName,
    href: `/gyms/${countrySlug}/region/${slugify(gymRegionName)}`,
  });
}

if (typedGym.country && typedGym.city && canonicalCitySlug) {
  breadcrumbItems.push({
    label: typedGym.city,
    href: `/gyms/${countrySlug}/${canonicalCitySlug}`,
  });
}

breadcrumbItems.push({
  label: typedGym.name,
  href: `/gym/${slug}`,
});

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

  const baseUrl = "https://www.daypassgyms.com";
  const gymUrl = `${baseUrl}/gym/${slug}`;

  const gymStructuredData = {
    "@context": "https://schema.org",
    "@type": "HealthClub",
    name: typedGym.name,
    url: gymUrl,

    ...(typedGym.description && {
      description: typedGym.description,
    }),

    ...((typedGym.website_url || typedGym.instagram_url) && {
      sameAs: [
        typedGym.website_url,
        typedGym.instagram_url,
      ].filter((url): url is string => Boolean(url)),
    }),

    ...(typedGym.phone && {
      telephone: typedGym.phone,
    }),

    ...(typedGym.address || typedGym.city || typedGym.country_full
      ? {
          address: {
            "@type": "PostalAddress",
            ...(typedGym.address && {
              streetAddress: typedGym.address,
            }),
            ...(typedGym.city && {
              addressLocality: typedGym.city,
            }),
            ...(typedGym.country_full || typedGym.country
              ? {
                  addressCountry:
                    typedGym.country_full || typedGym.country,
                }
              : {}),
          },
        }
      : {}),

    ...(typedGym.lat !== null && typedGym.lng !== null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: typedGym.lat,
            longitude: typedGym.lng,
          },
        }
      : {}),

    ...(typedGym.photo_url && {
      image: typedGym.photo_url,
    }),

    ...(typedGym.google_maps_url && {
      hasMap: typedGym.google_maps_url,
    }),

    ...(dayPrice(typedGym) !== null
      ? {
          makesOffer: {
            "@type": "Offer",
            name: "Gym day pass",
            price: dayPrice(typedGym),
            priceCurrency: typedGym.currency,
            url: gymUrl,
            availability: "https://schema.org/InStock",
          },
        }
      : weeklyPrice !== null ? {
          makesOffer: {
            "@type": "Offer",
            name: "Gym week pass",
            price: weeklyPrice,
            priceCurrency: typedGym.currency,
            url: gymUrl,
          },
        } : {}),
  };

  const cityGyms: RelatedGym[] = [];

if (typedGym.country && typedGym.city) {
  try {
    const related = await fetchRelatedGyms(
      typedGym.country,
      typedGym.city
    );

    cityGyms.push(
      ...related
        .filter((gym) => gym.id !== typedGym.id)
        .slice(0, 4)
    );
  } catch (error) {
    console.error("Related gyms error:", error);
  }
}

  const gymImageUrl = `/images/gyms/${slug}.jpg`;

  const gymImagePath = path.join(
    process.cwd(),
    "public",
    "images",
    "gyms",
    `${slug}.jpg`
  );

  const hasGymImage = fs.existsSync(gymImagePath);

  const displayImageUrl =
  typedGym.photo_url ||
  (hasGymImage ? gymImageUrl : null);

  return (
    <>
    <GymProfileView spotId={typedGym.id} />
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(gymStructuredData).replace(/</g, "\\u003c"),
      }}
    />
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(breadcrumbStructuredData).replace(
          /</g,
          "\\u003c"
        ),
      }}
    />
    <main className="min-h-screen bg-[#F7F7F5] font-[family-name:var(--font-space)]">
      {/* Navigation */}
      <div className="bg-[#0C0C0C]">
        <div className="mx-auto max-w-7xl px-6 py-5">
          <Header />
        </div>
      </div>

      {/* Gym hero */}
        <section className="bg-[#F7F7F5]">
          <div className="mx-auto max-w-7xl px-6 pt-6 sm:pt-8">

            <Breadcrumbs items={breadcrumbItems} />

            <div
              className={`mt-5 grid items-center gap-6 rounded-[20px]
                border border-[#D5DCC3]
                bg-gradient-to-br from-[#F5F7EE] via-[#EEF2E3] to-[#E5EBD5]
                p-5 sm:p-7
                ${displayImageUrl
                  ? "lg:grid-cols-[1.2fr_0.8fr]"
                  : "grid-cols-1"
                }`}
            >
              <div className="min-w-0">

                <span
                  className={`inline-flex rounded-full px-3 py-1.5
                    text-[10px] font-bold uppercase tracking-[0.12em]
                    ${getGymTypeBadgeClass(typedGym.type)}`}
                >
                  {formatGymType(typedGym.type)}
                </span>

                <h1 className="mt-3 max-w-4xl break-words
                  text-[28px] font-extrabold leading-[1.12]
                  tracking-[-1px] text-[#111]
                  sm:text-[36px] lg:text-[42px]">
                  {typedGym.name}
                </h1>

                {/* Location and day pass */}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">

                  {/* Location */}
                  <div className="inline-flex items-center gap-2
                    text-[14px] font-medium text-[#555]">

                    <MapPin
                      size={16}
                      className="shrink-0 text-[#657B00]"
                      aria-hidden="true"
                    />

                    <span>
                      {[typedGym.city, countryName]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>

                  {/* Compact day pass badge */}
                  <div className="inline-flex items-center gap-2
                    rounded-[8px] bg-[#C8F135] px-3 py-2
                    text-[13px] font-bold text-[#111]">

                    <Ticket size={16} aria-hidden="true" />

                    <span>
                      {dayPrice(typedGym) !== null
                        ? `Day pass · ${formatPrice(typedGym)}`
                        : weeklyPrice !== null
                          ? `Week pass · ${formatPassAmount(weeklyPrice, typedGym.currency)}`
                          : isFreeTrialOnly ? "Free trial"
                          : noDayPass(typedGym) ? "No day pass available" : "Day pass · Not confirmed"}
                    </span>

                  </div>

                </div>
              </div>

              {/* Gym photo */}
              {displayImageUrl && (
                <div className="overflow-hidden rounded-[14px]
                  border border-[#D5DCC3]">

                  <img
                    src={displayImageUrl}
                    alt={typedGym.name}
                    className={`h-[180px] w-full sm:h-[210px] lg:h-[220px] ${/logo/i.test(displayImageUrl.split("?")[0].split("/").pop() ?? "") ? "object-contain p-4 sm:p-6" : "object-cover"}`}
                  />

                </div>
              )}
            </div>
          </div>
        </section>

      <GymPageContent
        gym={typedGym}
        countryName={countryName}
        dayPassLabel={formatPrice(typedGym)}
        isFreeTrialOnly={isFreeTrialOnly}
      />
       
      {gymChain && (
        <section className="mx-auto max-w-7xl px-6 pb-10">
          <div className="flex flex-col justify-between gap-5 rounded-[16px] border border-[#DDDDD6] bg-white p-6 md:flex-row md:items-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#777]">
                Explore the gym chain
              </p>

              <h2 className="mt-2 text-[24px] font-extrabold tracking-[-0.7px] text-[#0C0C0C]">
                {gymChain.name} day passes
              </h2>

              <p className="mt-2 text-[14px] leading-relaxed text-[#777]">
                Compare day-pass prices and discover other{" "}
                {gymChain.name} locations.
              </p>
            </div>

            <Link
              href={`/chains/${gymChain.slug}`}
              className="shrink-0 rounded-[10px] bg-[#C8F135] px-5 py-3 text-[13px] font-bold text-[#0C0C0C] transition hover:opacity-90"
            >
              Explore {gymChain.name} →
            </Link>
          </div>
        </section>
      )}
      {typedGym.country && (
        <>
          <div className="mx-auto max-w-7xl px-6">
            <div className="border-t border-[#D7D7D0]" />
            <div className="mt-2 border-t border-[#D7D7D0]" />
          </div>

          <section className="bg-[#F1F1EC] py-16">
            <div className="mx-auto max-w-7xl px-6">
              {cityGyms.length > 0 && typedGym.city && (
                <div>
                  <p className="inline-flex w-fit rounded-full bg-[#2F380B] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">
                    Nearby options
                  </p>

                  <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div>
                      <h2 className="text-[28px] font-extrabold tracking-[-1px] text-[#0C0C0C]">
                        Other gyms in {typedGym.city}
                      </h2>

                      <p className="mt-2 text-[14px] leading-relaxed text-[#777]">
                        Compare other day-pass gyms available in the same city.
                      </p>
                    </div>

                    <Link
                      href={`/gyms/${countrySlug}/${canonicalCitySlug}`}
                      className="text-[13px] font-bold text-[#111] hover:underline"
                    >
                      View all gym day passes in {typedGym.city} →
                    </Link>
                  </div>

                  <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {cityGyms.map((cityGym) => (
                      <RelatedGymCard key={cityGym.id} gym={cityGym} />
                    ))}
                  </div>
                </div>
              )}

              <div
                className={
                  cityGyms.length > 0
                    ? "mt-12 border-t border-[#D7D7D0] pt-10"
                    : ""
                }
              >
                <p className="inline-flex w-fit rounded-full bg-[#2F380B] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">
                  Explore the country
                </p>

                <div className="mt-4 flex flex-col justify-between gap-4 rounded-[16px] border border-[#DDDDD6] bg-white p-6 md:flex-row md:items-center">
                  <div>
                    <h2 className="text-[24px] font-extrabold tracking-[-0.7px] text-[#0C0C0C]">
                      Browse gym day passes in{" "}
                      {typedGym.country_full || getCountryName(typedGym.country)}
                    </h2>

                    <p className="mt-2 text-[14px] leading-relaxed text-[#777]">
                      Explore all listed cities and day-pass gyms across the country.
                    </p>
                  </div>

                  <Link
                    href={`/gyms/${slugify(
                      typedGym.country_full || getCountryName(typedGym.country)
                    )}`}
                    className="shrink-0 rounded-[10px] bg-[#0C0C0C] px-5 py-3 text-[13px] font-bold text-white transition hover:bg-[#222]"
                  >
                    View gym day passes in{" "}
                    {typedGym.country_full || getCountryName(typedGym.country)} →
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
    <Footer />
</>
  );
}