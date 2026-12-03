// Shared by the city page and the sitemap, so both always agree on the canonical city slug.

export const CITY_SLUG_ALIASES: Record<string, Record<string, string>> = {
  IT: {
    roma: "rome",
    milano: "milan",
    napoli: "naples",
  },

  SE: {
    goteborg: "gothenburg",
    goeteborg: "gothenburg",
  },

  NO: {
    troms: "tromso",
    "mosj-en": "mosjoen",
    "kv-fjord": "kvaefjord",
    "b-rum": "baerum",
    "s-rreisa": "sorreisa",
    "sandnessj-en": "sandnessjoen",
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
  },

  ES: {
    "m-laga": "malaga",
  },

  FR: {
    chirolles: "echirolles",
  },

  GT: {
    "santiago-atitl-n": "santiago-atitlan",
  },

  EC: {
    "ba-os-de-agua-santa": "banos-de-agua-santa",
    "monta-ita": "montanita",
  },

  NI: {
    "le-n": "leon",
  },
};

export function resolveCitySlug(countryCode: string, citySlug: string) {
  const normalizedCitySlug = citySlug
    .toLowerCase()
    .replace(/-3$/, "");

  return (
    CITY_SLUG_ALIASES[countryCode]?.[normalizedCitySlug] ||
    normalizedCitySlug
  );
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
