import type { ReactNode } from "react";
import Link from "next/link";
import {
  FaUsers, FaShower, FaLock, FaWifi, FaSwimmingPool,
  FaCheckCircle, FaTimesCircle, FaQuestionCircle,
  FaGlobe, FaPhone, FaInstagram, FaFacebook,
  FaMapMarkerAlt, FaBuilding, FaFlag, FaTicketAlt, FaCalendarAlt,
} from "react-icons/fa";
import TrackedOutboundLink from "@/app/components/TrackedOutboundLink";
import { monthPrice, formatPassAmount, noDayPass } from "@/lib/visitorPass";

type Features = {
  access_gender: string | null;
  shower: boolean | null;
  locker: boolean | null;
  wifi: boolean | null;
  pool: boolean | null;
  price_verified_at: string | null;
};
type Contact = {
  id: number;
  website_url: string | null;
  phone: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
};
type VisitGym = Features & Contact & {
  type: string | null;
  secondary_types?: string[] | null;
  name: string;
  address: string | null;
  city: string | null;
  country: string | null;
  country_full: string | null;
  google_name: string | null;
  google_maps_url: string | null;
  lat: number | null;
  lng: number | null;
  description: string | null;
  day_pass_price: number | null;
  day_pass_note: string | null;
  week_pass_price: number | null;
  month_pass_price: number | null;
  currency: string | null;
  free_trial: boolean | null;
  free_trial_duration: string | null;
};

const panel = "rounded-[16px] border border-[#DDDDD6] bg-white p-5 sm:p-6";
const eyebrow = "text-[11px] font-bold uppercase tracking-[0.12em] text-[#657B00]";
const contactLink = "flex min-h-11 items-center gap-3 rounded-[10px] border border-[#E5E5E1] px-4 py-3 text-[13px] font-bold text-[#111] transition hover:bg-[#F2F2F0]";
const amount = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);

function httpUrl(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch { return null; }
}
function validCoords(gym: VisitGym) {
  return gym.lat !== null && gym.lng !== null && Number.isFinite(gym.lat) && Number.isFinite(gym.lng) && Math.abs(gym.lat) <= 90 && Math.abs(gym.lng) <= 180 && !(gym.lat === 0 && gym.lng === 0);
}
function getMapsUrl(gym: VisitGym) {
  return httpUrl(gym.google_maps_url) || (validCoords(gym) ? `https://www.google.com/maps?q=${gym.lat},${gym.lng}` : null);
}

function FeatureTile({ label, value, icon }: { label: string; value: boolean | null | undefined; icon: ReactNode }) {
  const status = value === true ? "Available" : value === false ? "Not available" : "Not confirmed";
  const statusClass = value === true ? "text-[#286438]" : value === false ? "text-[#9B4339]" : "text-[#666]";
  const tileClass = value === true ? "bg-[#F0F6ED] border-[#DDE9D8]" : value === false ? "bg-[#FBF2F0] border-[#F0DFDB]" : "bg-[#F5F5F3] border-[#E8E8E4]";
  return (
    <div className={`min-w-0 rounded-xl border p-4 ${tileClass}`}>
      <div className="text-[22px] text-[#444]" aria-hidden="true">{icon}</div>
      <div className="mt-3 text-sm font-bold text-[#111]">{label}</div>
      <div className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${statusClass}`}>
        {value === true ? <FaCheckCircle aria-hidden="true" className="shrink-0" /> : value === false ? <FaTimesCircle aria-hidden="true" className="shrink-0" /> : <FaQuestionCircle aria-hidden="true" className="shrink-0" />}
        <span>{status}</span>
      </div>
    </div>
  );
}

export function GymFeatures({ gym }: { gym: Features }) {
  const gender = gym.access_gender?.trim().toLowerCase();
  const known = gender === "mixed" || gender === "women" || gender === "men";
  const genderLabel = gender === "mixed" ? "Mixed gym" : gender === "women" ? "Women only" : gender === "men" ? "Men only" : "Not confirmed";
  return (
    <section className={panel}>
      <p className={eyebrow}>Access &amp; facilities</p>
      <h2 className="mt-1 text-[24px] font-extrabold tracking-[-0.5px] text-[#111]">Train with confidence</h2>
      <div className={`mt-5 flex items-center gap-4 rounded-xl border p-4 ${known ? "border-[#E3E8CB] bg-[#F5F7E9]" : "border-[#E8E8E4] bg-[#F5F5F3]"}`}>
        <FaUsers className="shrink-0 text-[26px] text-[#555]" aria-hidden="true" />
        <div className="min-w-0 flex-1"><p className="text-xs text-[#555]">Gym access</p><p className="mt-1 text-base font-extrabold text-[#111]">{genderLabel}</p></div>
        {known ? <FaCheckCircle className="text-[#657B00]" aria-hidden="true" /> : <FaQuestionCircle className="text-[#777]" aria-hidden="true" />}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <FeatureTile label="Showers" value={gym.shower} icon={<FaShower />} />
        <FeatureTile label="Lockers" value={gym.locker} icon={<FaLock />} />
        <FeatureTile label="Wi-Fi" value={gym.wifi} icon={<FaWifi />} />
        <FeatureTile label="Swimming pool" value={gym.pool} icon={<FaSwimmingPool />} />
      </div>
      <p className="mt-5 border-t border-[#E8E8E4] pt-4 text-xs leading-relaxed text-[#666]">Not confirmed means the information has not been verified. Lockers may require your own padlock, key deposit or an extra fee. <Link href="/faq#facilities" className="font-bold text-[#657B00] underline">About facility information</Link>.</p>
    </section>
  );
}

function GymPricing({ gym, dayPassLabel, isFreeTrialOnly }: { gym: VisitGym; dayPassLabel: string; isFreeTrialOnly: boolean }) {
  const currency = gym.currency?.trim() || "";
  const week = gym.week_pass_price === null || gym.week_pass_price === undefined ? null : Number(gym.week_pass_price);
  const weekKnown = week !== null && Number.isFinite(week) && week > 0 && Boolean(currency);
  const weekLabel = weekKnown ? `${amount(week!)} ${currency}` : "Not confirmed";
  const month = monthPrice(gym);
  const trialLabel = gym.free_trial === true ? (gym.free_trial_duration?.trim() || "Available") : gym.free_trial === false ? "Not available" : "Not confirmed";
  const hasDay = Number(gym.day_pass_price) > 0 && Boolean(currency);
  const verified = gym.price_verified_at ? new Date(`${gym.price_verified_at.slice(0, 10)}T00:00:00Z`) : null;
  return (
    <section id="visit-prices" className={`${panel} scroll-mt-6`}>
      <p className={eyebrow}>Visitor passes</p>
      <h2 className="mt-1 text-[24px] font-extrabold tracking-[-0.5px] text-[#111]">Prices &amp; access</h2>
      <div className={`mt-5 grid gap-3 ${month !== null ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3"}`}>
        <div className={`rounded-xl border p-4 ${hasDay ? "border-[#DDE6B0] bg-[#F2F8D9]" : "border-[#E8E8E4] bg-[#F5F5F3]"}`}>
          <div className="flex items-center gap-2 text-xs font-bold text-[#4C5919]"><FaTicketAlt aria-hidden="true" /> Day pass</div>
          <p className={`mt-3 break-words font-extrabold leading-tight text-[#111] ${hasDay ? "text-[28px] tracking-[-0.8px]" : "text-sm"}`}>{noDayPass(gym) ? "Not available" : isFreeTrialOnly ? "Free trial only" : !hasDay && weekKnown ? "Not confirmed" : dayPassLabel === "Price unknown" ? "Not confirmed" : dayPassLabel}</p>
        </div>
        <div className={`rounded-xl border p-4 ${!hasDay && weekKnown ? "border-[#DDE6B0] bg-[#F2F8D9]" : "border-[#E8E8E4] bg-[#F5F5F3]"}`}>
          <div className="flex items-center gap-2 text-xs font-bold text-[#555]"><FaCalendarAlt aria-hidden="true" /> Week pass</div>
          <p className={`mt-3 break-words font-extrabold text-[#111] ${weekKnown ? "text-xl" : "text-sm text-[#666]"}`}>{weekLabel}</p>
        </div>
        {month !== null && <div className="rounded-xl border border-[#E8E8E4] bg-[#F5F5F3] p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#555]"><FaCalendarAlt aria-hidden="true" /> Month pass</div>
          <p className="mt-3 break-words text-xl font-extrabold text-[#111]">{formatPassAmount(month, gym.currency)}</p>
        </div>}
        <div className="rounded-xl border border-[#E8E8E4] bg-[#F5F5F3] p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#555]"><FaTicketAlt aria-hidden="true" /> Free trial</div>
          <p className={`mt-3 break-words font-extrabold ${gym.free_trial === true ? "text-base text-[#286438]" : "text-sm text-[#666]"}`}>{trialLabel}</p>
        </div>
      </div>
      <div className="mt-5 border-t border-[#E8E8E4] pt-4">
        {gym.day_pass_note?.trim() && gym.day_pass_note !== "Free trial only" && (hasDay || weekKnown || noDayPass(gym)) && <p className="mb-3 text-sm leading-relaxed text-[#555]">{gym.day_pass_note}</p>}
        {verified && !Number.isNaN(verified.getTime()) && <p className="text-xs font-bold text-[#555]">Price last verified {verified.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</p>}
        <p className="mt-1 text-xs leading-relaxed text-[#666]">Prices and access conditions may change. Confirm the current offer and visitor eligibility before training. <Link href="/faq#passes" className="font-bold text-[#657B00] underline">How visitor passes work</Link>.</p>
      </div>
    </section>
  );
}

function GymLocationBanner({ gym, countryName }: { gym: VisitGym; countryName: string }) {
  const items = [
    { label: "Address", value: gym.address?.trim() || "Not confirmed", icon: <FaBuilding /> },
    { label: "City", value: gym.city?.trim() || "Not confirmed", icon: <FaMapMarkerAlt /> },
    { label: "Country", value: countryName || "Not confirmed", icon: <FaFlag /> },
  ];
  return (
    <section aria-label="Gym address" className="overflow-hidden rounded-[16px] border border-[#62732B] bg-gradient-to-br from-[#171B10] via-[#222B13] to-[#35441B] p-4 text-white sm:p-5">
      <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#C8F135]"><FaMapMarkerAlt aria-hidden="true" className="text-lg" /> Location</div>
      <div className="mt-4 grid gap-2 md:grid-cols-[2fr_1fr_1fr]">
        {items.map(({label,value,icon}) => <div key={label} className="flex min-w-0 items-start gap-3 rounded-[10px] border border-white/15 bg-white/5 px-3 py-3"><span aria-hidden="true" className="mt-0.5 shrink-0 text-[#C8F135]">{icon}</span><div className="min-w-0"><p className="text-[11px] font-medium text-[#C1C9AD]">{label}</p><p className="mt-1 break-words text-sm font-bold leading-snug text-white">{value}</p></div></div>)}
      </div>
    </section>
  );
}

export function GymContact({ gym, mapsUrl = null }: { gym: Contact; mapsUrl?: string | null }) {
  const website = httpUrl(gym.website_url), instagram = httpUrl(gym.instagram_url), facebook = httpUrl(gym.facebook_url);
  const phone = gym.phone?.trim();
  const hasContact = Boolean(website || phone || instagram || facebook);
  return (
    <section id="gym-contact" className={`${panel} scroll-mt-6`}>
      <p className={eyebrow}>Contact &amp; directions</p>
      <h2 className="mt-1 text-[22px] font-extrabold tracking-[-0.5px] text-[#111]">Get in touch</h2>
      <div className="mt-5 space-y-3">
        {website && <TrackedOutboundLink href={website} spotId={gym.id} eventType="website" className={contactLink}><FaGlobe aria-hidden="true" className="shrink-0" /><span>Official website</span><span className="ml-auto" aria-hidden="true">↗</span></TrackedOutboundLink>}
        {phone && <TrackedOutboundLink href={`tel:${phone.replace(/\s/g, "")}`} spotId={gym.id} eventType="phone" className={contactLink}><FaPhone aria-hidden="true" className="shrink-0" /><span className="min-w-0 break-words">{phone}</span></TrackedOutboundLink>}
        {instagram && <TrackedOutboundLink href={instagram} spotId={gym.id} eventType="instagram" className={contactLink}><FaInstagram aria-hidden="true" className="shrink-0 text-[#BD3478]" /><span>Instagram</span><span className="ml-auto" aria-hidden="true">↗</span></TrackedOutboundLink>}
        {facebook && <TrackedOutboundLink href={facebook} spotId={gym.id} eventType="facebook" className={contactLink}><FaFacebook aria-hidden="true" className="shrink-0 text-[#1877F2]" /><span>Facebook</span><span className="ml-auto" aria-hidden="true">↗</span></TrackedOutboundLink>}
        {!hasContact && <p className="text-sm leading-relaxed text-[#666]">Contact details have not been confirmed for this gym.</p>}
        {mapsUrl && <TrackedOutboundLink href={mapsUrl} spotId={gym.id} eventType="google_maps" className="flex min-h-11 items-center gap-3 rounded-[10px] bg-[#C8F135] px-4 py-3 text-[13px] font-extrabold text-[#111] transition hover:opacity-85"><FaMapMarkerAlt aria-hidden="true" className="shrink-0 text-lg" /><span>Open in Google Maps</span><span className="ml-auto" aria-hidden="true">↗</span></TrackedOutboundLink>}
      </div>
    </section>
  );
}

function GymDescription({ gym }: { gym: VisitGym }) {
  if (!gym.description?.trim()) return null;

  return (
    <section className={panel}>
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F2F8D9] text-xl font-extrabold text-[#657B00]">
          i
        </div>

        <div>
          <p className={eyebrow}>Good to know</p>
          <h2 className="mt-1 text-[24px] font-extrabold tracking-[-0.5px] text-[#111]">
            About this gym
          </h2>
        </div>
      </div>

      <div className="mt-5 space-y-3 border-t border-[#E8E8E4] pt-5">
        {gym.description
          .trim()
          .replace(/\r\n?/g, "\n")
          .replace(
            /^((?:Opening hours|Notes|Access|Payment|Facilities|Requirements|Important|Day pass):)[ \t]*\n(?:[ \t]*\n)+/gim,
            "$1\n"
          )
          .split(/\n[ \t]*\n+/)
          .map((paragraph, pIndex) => (
            <p
              key={pIndex}
              className="whitespace-pre-line text-[14px] leading-[1.75] text-[#444]"
            >
              {paragraph
                .split(
                  /(https:\/\/rangeathletic\.com\/gyms\?gym=[a-z0-9-]+|^(?:Opening hours|Notes|Access|Payment|Facilities|Requirements|Important|Day pass):)/gim
                )
                .map((part, index) =>
                  part.startsWith("https://rangeathletic.com/gyms?gym=") ? (
                    <TrackedOutboundLink
                      key={index}
                      href={part}
                      spotId={gym.id}
                      eventType="partner"
                      rel="noopener noreferrer nofollow"
                      className="font-bold text-[#657B00] underline"
                    >
                      View gym details
                    </TrackedOutboundLink>
                  ) : /^(Opening hours|Notes|Access|Payment|Facilities|Requirements|Important|Day pass):$/i.test(part) ? (
                    <strong key={index} className="font-bold text-[#222]">
                      {part}
                    </strong>
                  ) : (
                    part
                  )
                )}
            </p>
          ))}
      </div>

      <div className="mt-5 rounded-xl bg-[#F7F7F5] px-4 py-3 text-xs leading-relaxed text-[#666]">
        Check any specific access conditions before your visit.
      </div>
    </section>
  );
}

export function GymPageContent({ gym, countryName, dayPassLabel, isFreeTrialOnly }: { gym: VisitGym; countryName: string; dayPassLabel: string; isFreeTrialOnly: boolean }) {
  const suggestion = { spot_id: gym.id, gym: gym.name, city: gym.city || "", country: gym.country_full || gym.country || "", gym_type: gym.type || "", secondary_types: (gym.secondary_types || []).join(",") };
  const mapsUrl = getMapsUrl(gym);
  return (
    <div className="mx-auto max-w-7xl px-6 pb-12 pt-6">
      <GymLocationBanner gym={gym} countryName={countryName} />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <GymPricing gym={gym} dayPassLabel={dayPassLabel} isFreeTrialOnly={isFreeTrialOnly} />
          <GymFeatures gym={gym} />
          <GymDescription gym={gym} />
        </div>
        <aside className="min-w-0 space-y-6">
          <section className={panel}>
            <p className={eyebrow}>Location</p>
            <h2 className="mt-1 text-[22px] font-extrabold tracking-[-0.5px] text-[#111]">Find this gym</h2>
            {gym.google_name && gym.google_name !== gym.name && <p className="mt-2 text-xs text-[#666]">Maps listing: {gym.google_name}</p>}
            {validCoords(gym) ? (
              <div className="relative mt-4">
                <iframe
                  title={`Map of ${gym.name}`}
                  className="h-[230px] w-full rounded-[12px] border-0"
                  loading="lazy"
                  src={`https://maps.google.com/maps?q=${gym.lat},${gym.lng}&z=15&output=embed`}
                />

                {mapsUrl && (
                  <TrackedOutboundLink
                    href={mapsUrl}
                    spotId={gym.id}
                    eventType="google_maps"
                    className="absolute right-3 top-3 z-10 inline-flex items-center gap-2 rounded-lg bg-[#C8F135] px-3 py-2 text-[12px] font-extrabold text-[#111] shadow-md transition hover:bg-[#B8E125]"
                  >
                    <FaMapMarkerAlt />
                    Open in Google Maps ↗
                  </TrackedOutboundLink>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-[#666]">
                Map coordinates have not been confirmed.
              </p>
            )}
          </section>
          <GymContact
            gym={gym}
            mapsUrl={validCoords(gym) ? null : mapsUrl}
          />
          <section className={panel}>
            <h3 className="text-sm font-extrabold text-[#111]">See something outdated?</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#666]">Help us keep this gym information accurate for travelers.</p>
            <Link href={{ pathname: "/suggest", query: { type: "update", ...suggestion } }} rel="nofollow" className="mt-3 inline-flex text-[13px] font-bold text-[#657B00] hover:underline">Suggest an update →</Link>
          </section>
          <section className="rounded-[16px] border border-[#0C0C0C] bg-[#0C0C0C] p-6 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#C8F135]">Gym owners</p>
            <h3 className="mt-3 text-[24px] font-extrabold">Own or manage this gym?</h3>
            <p className="mt-4 text-[13px] leading-relaxed text-[#999]">Claim this listing, correct information, add facilities, social links or photos, and help travelers find accurate day-pass information.</p>
            <Link href={{ pathname: "/suggest", query: { type: "owner", ...suggestion } }} rel="nofollow" className="mt-5 inline-flex rounded-[10px] bg-[#C8F135] px-5 py-3 text-[13px] font-bold text-[#0C0C0C] transition hover:opacity-90">Claim or update this listing →</Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
