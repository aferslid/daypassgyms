export const partnerTrackingLinks = [
  { partner: "AVYXA", label: "Berlin pilot", path: "/gyms/germany/berlin", source: "avyxa", campaign: "berlin_pilot", status: "Shared", note: "Free pilot agreed." },
  { partner: "AllForNomads", label: "Directory listing", path: "/", source: "allfornomads", campaign: "listing", status: "Campaign observed", note: "Existing campaign detected in GA4. Homepage suggested; original landing URL not confirmed." },
  { partner: "NomadWay", label: "Community", path: "/", source: "nomadway", campaign: "community", status: "Ready to share", note: "Listed partner; tagged backlink not confirmed." },
  { partner: "Range Athletic", label: "Cleveland · One to One Fitness", path: "/gym/one-to-one-fitness-162371", source: "rangeathletic", campaign: "cleveland_guide", status: "Ready to share", note: "Proposed replacement for the existing backlink." },
  { partner: "Range Athletic", label: "Washington, DC · Shaw", path: "/gym/urban-athletic-club-161919", source: "rangeathletic", campaign: "shaw_guide", status: "Ready to share", note: "Proposed replacement for the existing backlink." },
  { partner: "Feel.Travel", label: "Partners & Perks", path: "/", source: "feeltravel", campaign: "perks", status: "Proposed", note: "Partnership discussions; link not confirmed as shared." },
] as const;

export function partnerTrackingUrl(link: Pick<(typeof partnerTrackingLinks)[number], "path" | "source" | "campaign">) {
  const url = new URL(link.path, "https://www.daypassgyms.com");
  url.searchParams.set("utm_source", link.source);
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", link.campaign);
  return url.toString();
}
