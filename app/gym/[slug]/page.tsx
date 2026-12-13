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
      "id, name, type, description, country, city, state_code, lat, lng, photo_url, created_at, google_name, phone, address, website_url, instagram_url, facebook_url, google_maps_url, country_full, day_pass_price, day_pass_note, currency, shower, pool, wifi, locker, free_trial, free_trial_duration, week_pass_price, access_gender, price_verified_at"
    )
    .eq("id", gymId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as Gym | null) ?? null;
});

const REGION_NAMES: Record<string, Record<string, string>> = {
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
  gym.day_pass_price !== null &&
  gym.day_pass_price !== undefined;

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

const isFreeTrialOnly =
  gym.day_pass_note === "Free trial only" ||
  (gym.free_trial === true && !hasPaidPrice);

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

let title: string;

if (isFreeTrialOnly) {
  const withLocation = titleLocation
    ? `${gym.name} Free Trial | ${titleLocation}`
    : `${gym.name} Free Trial`;

  title =
    withLocation.length <= 50
      ? withLocation
      : `${gym.name} Free Trial`;
} else if (priceLabel) {
  const withPrice =
    `${gym.name} ${dayPassLabel}: ${priceLabel}`;

  const withLocation = titleLocation
    ? `${withPrice} | ${titleLocation}`
    : withPrice;

  if (withLocation.length <= 50) {
    title = withLocation;
  } else if (withPrice.length <= 50) {
    title = withPrice;
  } else {
    title = `${gym.name} Day Pass: ${priceLabel}`;
  }
} else {
  const withoutPrice =
    `${gym.name} ${dayPassLabel} Price`;

  const withLocation = titleLocation
    ? `${withoutPrice} | ${titleLocation}`
    : withoutPrice;

  title =
    withLocation.length <= 50
      ? withLocation
      : withoutPrice;
}

const description = isFreeTrialOnly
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
    
  const canonicalSlug = `${slugify(gym.name)}-${gym.id}`;

  const canonicalUrl =
    `https://www.daypassgyms.com/gym/${canonicalSlug}`;

  return {
    title,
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
    162146: 158504,
    159315: 157260,
    157397: 158335,
    160227: 160896,
    158045: 160896,
    158043: 160886,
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
          Day: {formatPrice(gym)}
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
    typedGym.free_trial === true
  )
    ? getChainForGym(typedGym.name, typedGym.country)
    : undefined;

  const isFreeTrialOnly =
  typedGym.day_pass_note === "Free trial only" ||
  (typedGym.free_trial === true &&
    (typedGym.day_pass_price === null ||
      typedGym.day_pass_price === undefined));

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
        slugify(typedGym.city)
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

    ...(typedGym.day_pass_price !== null &&
    typedGym.day_pass_price !== undefined &&
    typedGym.currency
      ? {
          makesOffer: {
            "@type": "Offer",
            name: "Gym day pass",
            price: typedGym.day_pass_price,
            priceCurrency: typedGym.currency,
            url: gymUrl,
            availability: "https://schema.org/InStock",
          },
        }
      : {}),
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
      <section className="relative overflow-hidden bg-[#0C0C0C]">
        <div className="pointer-events-none absolute -right-10 -top-20 h-80 w-80 rounded-full bg-[#C8F135]/5" />
        <div className="pointer-events-none absolute right-16 top-8 h-44 w-44 rounded-full bg-[#C8F135]/[0.03]" />

        <div className="relative mx-auto max-w-7xl px-6 py-5">
          <Header />

          <div className="grid gap-10 pb-16 pt-14 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <Breadcrumbs light items={breadcrumbItems} />

              <div className="mb-4 mt-8">
                <span
                  className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.1em] ${getGymTypeBadgeClass(typedGym.type)}`}
                >
                  {formatGymType(typedGym.type)}
                </span>
              </div>

              <h1 className="max-w-3xl text-[48px] font-extrabold leading-[0.95] tracking-[-2px] text-white md:text-[68px]">
                {typedGym.name}
              </h1>

              <p className="mt-5 max-w-md text-[14px] leading-relaxed text-[#777]">
                {isFreeTrialOnly
                  ? `Check free trial access for ${typedGym.name}. See shower availability, facilities and location before you go.`
                  : `Check the gym day pass price for ${typedGym.name}. See shower availability, facilities and location before you go.`}
              </p>

              <div className="mt-6 flex flex-wrap gap-2">

                <span className="rounded-full bg-[#C8F135] px-4 py-2 text-[12px] font-bold text-[#0C0C0C]">
                  💰 {formatPrice(typedGym)}
                </span>

                <span className="rounded-full border border-[#2a2a2a] bg-white/5 px-4 py-2 text-[12px] font-bold text-[#aaa]">
                  🚿 {formatShower(typedGym)}
                </span>

                {typedGym.city && (
                  <span className="rounded-full border border-[#2a2a2a] bg-white/5 px-4 py-2 text-[12px] font-bold text-[#aaa]">
                    📍 {typedGym.city}
                  </span>
                )}

                {typedGym.country && (
                  <span className="rounded-full border border-[#2a2a2a] bg-white/5 px-4 py-2 text-[12px] font-bold text-[#aaa]">
                    {getCountryName(typedGym.country)}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-[24px] border border-[#1e1e1e] bg-[#111] p-4">
              <div className="rounded-[24px] border border-[#1e1e1e] bg-[#111] p-4">
                {displayImageUrl ? (
                  <img
                    src={displayImageUrl}
                    alt={typedGym.name}
                    className="h-[320px] w-full rounded-[18px] object-cover"
                  />
                ) : (
                  <div className="flex h-[320px] items-center justify-center rounded-[18px] bg-[#171717] text-[#888]">
                    Photo coming soon
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#1e1e1e] bg-[#111]">
          <div className="mx-auto max-w-7xl divide-x divide-[#1e1e1e] px-0 md:flex">
            <div className="flex-1 px-6 py-4">
              <div className="text-[26px] font-extrabold leading-none tracking-[-1px] text-[#C8F135]">
                {formatPrice(typedGym)}
              </div>
              <div className="mt-1 text-[11px] tracking-[0.04em] text-[#888]">
                day pass
              </div>
            </div>

            <div className="flex-1 px-6 py-4">
              <div className="text-[26px] font-extrabold leading-none tracking-[-1px] text-white">
                {typedGym.week_pass_price !== null &&
                typedGym.week_pass_price !== undefined
                  ? `${Number(typedGym.week_pass_price).toLocaleString("en-US")} ${typedGym.currency ?? ""}`
                  : "Unknown"}
              </div>

              <div className="mt-1 text-[11px] tracking-[0.04em] text-[#888]">
                week pass
              </div>
            </div>

            <div className="flex-1 px-6 py-4">
              <div
                className={`text-[26px] font-extrabold leading-none tracking-[-1px] text-[#C8F135] ${
                  typedGym.free_trial ? "text-[#C8F135]" : "text-white"
                }`}
              >
                {typedGym.free_trial === true
                  ? typedGym.free_trial_duration || "Available"
                  : typedGym.free_trial === false
                    ? "No"
                    : "Unknown"}
              </div>

              <div className="mt-1 text-[11px] tracking-[0.04em] text-[#888]">
                free trial
              </div>
            </div>

            <div className="flex-1 px-6 py-4">
              <div className="text-[26px] font-extrabold leading-none tracking-[-1px] text-white">
                {formatShower(typedGym)}
              </div>
              <div className="mt-1 text-[11px] tracking-[0.04em] text-[#888]">
                showers
              </div>
            </div>

          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-6 py-16 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="rounded-[16px] border border-[#EBEBEB] bg-white p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">
              Details
            </p>

            <h2 className="mt-1 text-[22px] font-extrabold tracking-[-0.5px] text-[#0C0C0C]">
              Gym information
            </h2>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                <div className="text-[11px] text-[#999]">Day pass</div>
                <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                  {formatPrice(typedGym)}
                </div>
              </div>

              <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                <div className="text-[11px] text-[#999]">Shower</div>
                <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                  {formatShower(typedGym)}
                </div>
              </div>

              <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                <div className="text-[11px] text-[#999]">City</div>
                <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                  {typedGym.city || "Unknown"}
                </div>
              </div>

              <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                <div className="text-[11px] text-[#999]">Country</div>
                <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                  {getCountryName(typedGym.country)}
                </div>
              </div>
              
              {typedGym.google_name && (
                <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                  <div className="text-[11px] text-[#999]">Google Maps name</div>
                  <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                    {typedGym.google_name}
                  </div>
                </div>
              )}

              {typedGym.address && (
                <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                  <div className="text-[11px] text-[#999]">Address</div>
                  <div className="mt-1 text-[15px] font-extrabold leading-snug text-[#111]">
                    {typedGym.address}
                  </div>
                </div>
              )}

              {typedGym.phone && (
                <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                  <div className="text-[11px] text-[#999]">Phone</div>
                  <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                    {typedGym.phone}
                  </div>
                </div>
              )}

              {typedGym.pool !== null && typedGym.pool !== undefined && (
                <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                  <div className="text-[11px] text-[#999]">
                    Pool
                  </div>

                  <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                    {typedGym.pool ? "Available" : "Not available"}
                  </div>
                </div>
              )}

              {typedGym.locker !== null && typedGym.locker !== undefined && (
                <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                  <div className="text-[11px] text-[#999]">
                    Locker
                  </div>

                  <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                    {typedGym.locker ? "Available" : "Not available"}
                  </div>
                </div>
              )}

              <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                <div className="text-[11px] text-[#999]">Wi-Fi</div>

                <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                  {typedGym.wifi === true
                    ? "Available"
                    : typedGym.wifi === false
                    ? "Not available"
                    : "Unknown"}
                </div>
              </div>

              {typedGym.access_gender && (
                <div className="rounded-[12px] bg-[#F2F2F0] p-4">
                  <div className="text-[11px] text-[#999]">
                    Gender (men/women/mixed)
                  </div>

                  <div className="mt-1 text-[18px] font-extrabold text-[#111]">
                    {typedGym.access_gender === "mixed"
                      ? "Mixed"
                      : typedGym.access_gender === "women"
                      ? "Women only"
                      : typedGym.access_gender === "men"
                      ? "Men only"
                      : typedGym.access_gender}
                  </div>
                </div>
              )}
            </div>

            {typedGym.price_verified_at && (
              <div className="mt-5 border-t border-[#EBEBEB] pt-4">
                <p className="text-[12px] font-bold text-[#666]">
                  Price last verified{" "}
                  {new Date(
                    `${typedGym.price_verified_at}T00:00:00`
                  ).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>

                <p className="mt-1 text-[11px] leading-5 text-[#999]">
                  Prices and access conditions may change. Please confirm with the gym
                  before visiting.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-[16px] border border-[#EBEBEB] bg-white p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">
              Notes
            </p>

            <h2 className="mt-1 text-[22px] font-extrabold tracking-[-0.5px] text-[#0C0C0C]">
              Description
            </h2>

            {typedGym.description ? (
              <p className="mt-5 whitespace-pre-line text-[14px] leading-relaxed text-[#666]">
                {typedGym.description
                  .split(/(https:\/\/rangeathletic\.com\/gyms\?gym=[a-z0-9-]+)/g)
                  .map((part, index) =>
                    part.startsWith("https://rangeathletic.com/gyms?gym=") ? (
                      <a
                        key={index}
                        href={part}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="text-blue-600 underline hover:text-blue-800"
                      >
                        View workout guide
                      </a>
                    ) : (
                      part
                    )
                  )}
              </p>
            ) : (
              <p className="mt-5 text-[14px] text-[#999]">
                We're gradually adding descriptions and extra information for all gyms.
              </p>
            )}
          </div>
        </div>

        <aside className="space-y-6">
          {typedGym.lat !== null && typedGym.lng !== null && (
            <div className="rounded-[16px] border border-[#EBEBEB] bg-white p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">
                Location
              </p>

              <h2 className="mt-1 text-[22px] font-extrabold tracking-[-0.5px] text-[#0C0C0C]">
                Find this gym
              </h2>

              <iframe
                className="mt-5 h-[260px] w-full rounded-[12px]"
                loading="lazy"
                src={`https://maps.google.com/maps?q=${typedGym.lat},${typedGym.lng}&z=15&output=embed`}
              />

              <TrackedOutboundLink
                href={
                  typedGym.google_maps_url ||
                  `https://www.google.com/maps?q=${typedGym.lat},${typedGym.lng}`
                }
                spotId={typedGym.id}
                eventType="google_maps"
                className="mt-4 block rounded-[10px] bg-[#0C0C0C] px-5 py-3 text-center text-[13px] font-bold text-white transition hover:bg-[#222]"
              >
                <span className="flex items-center justify-center gap-2">
                  <SiGooglemaps className="text-[16px]" />
                  Open in Google Maps
                </span>
              </TrackedOutboundLink>

              {typedGym.website_url && (
                <TrackedOutboundLink
                  href={typedGym.website_url}
                  spotId={typedGym.id}
                  eventType="website"
                  className="mt-3 block rounded-[10px] border border-[#EBEBEB] bg-white px-5 py-3 text-center text-[13px] font-bold text-[#111] hover:bg-[#F2F2F0]"
                >
                  <span className="flex items-center justify-center gap-2">
                    <FaGlobe className="text-[15px]" />
                    Visit website
                  </span>
                </TrackedOutboundLink>
              )}

              {typedGym.instagram_url && (
                <TrackedOutboundLink
                  href={typedGym.instagram_url}
                  spotId={typedGym.id}
                  eventType="instagram"
                  className="mt-3 block rounded-[10px] border border-[#EBEBEB] bg-white px-5 py-3 text-center text-[13px] font-bold text-[#111] hover:bg-[#F2F2F0]"
                >
                  <span className="flex items-center justify-center gap-2">
                    <FaInstagram className="text-[16px]" />
                    View Instagram
                  </span>
                </TrackedOutboundLink>
              )}

              {typedGym.facebook_url && (
                <a
                  href={typedGym.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 block rounded-[10px] border border-[#EBEBEB] bg-white px-5 py-3 text-center text-[13px] font-bold text-[#0C0C0C]"
                >
                  <span className="flex items-center justify-center gap-2">
                    <FaFacebook className="text-[15px]" />
                    View Facebook
                  </span>
                </a>
              )}

              {typedGym.phone && (
                <TrackedOutboundLink
                  href={`tel:${typedGym.phone.replace(/\s/g, "")}`}
                  spotId={typedGym.id}
                  eventType="phone"
                  className="mt-3 block rounded-[10px] border border-[#EBEBEB] bg-white px-5 py-3 text-center text-[13px] font-bold text-[#0C0C0C]"
                >
                  <span className="flex items-center justify-center gap-2">
                    <FaPhone className="text-[14px]" />
                    Call gym
                  </span>
                </TrackedOutboundLink>
              )}

              <div className="mt-5 rounded-[12px] border border-[#E4E4E1] bg-[#F7F7F5] p-5">
                <p className="text-[14px] font-extrabold text-[#0C0C0C]">
                  See something outdated?
                </p>

                <p className="mt-1 text-[12px] leading-5 text-[#777]">
                  Help us keep this gym information accurate for travelers.
                </p>

                <Link
                  href={{
                    pathname: "/suggest",
                    query: {
                      type: "update",
                      spot_id: typedGym.id,
                      gym: typedGym.name,
                      city: typedGym.city || "",
                      country: typedGym.country_full || typedGym.country || "",
                    },
                  }}
                  rel="nofollow"
                  className="mt-4 inline-flex text-[13px] font-bold text-[#6F8700] hover:underline"
                >
                  Suggest an update →
                </Link>
              </div>
            </div>
          )}

          <div className="rounded-[16px] border border-[#0C0C0C] bg-[#0C0C0C] p-6 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">
              Gym owners
            </p>

            <h3 className="mt-3 text-[24px] font-extrabold">
              Own or manage this gym?
            </h3>

            <p className="mt-4 text-[13px] leading-relaxed text-[#999]">
              Claim this listing, correct information, add facilities, social links or photos,
              and help travelers find accurate day-pass information.
            </p>

            <Link
              href={{
                pathname: "/suggest",
                query: {
                  type: "owner",
                  spot_id: typedGym.id,
                  gym: typedGym.name,
                  city: typedGym.city || "",
                  country:
                    typedGym.country_full ||
                    typedGym.country ||
                    "",
                },
              }}
              rel="nofollow"
              className="mt-5 inline-flex rounded-[10px] bg-[#C8F135] px-5 py-3 text-[13px] font-bold text-[#0C0C0C] transition hover:opacity-90"
            >
              Claim or update this listing →
            </Link>
          </div>
        </aside>
      </section>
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