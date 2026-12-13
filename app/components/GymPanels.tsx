import type { ReactNode } from "react";
import {
  FaUsers, FaShower, FaLock, FaWifi, FaSwimmingPool,
  FaCheckCircle, FaTimesCircle, FaQuestionCircle,
  FaGlobe, FaPhone, FaInstagram, FaFacebook,
} from "react-icons/fa";
import TrackedOutboundLink from "@/app/components/TrackedOutboundLink";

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

const panel = "rounded-[16px] border border-[#DDDDD6] bg-white p-5 sm:p-6";
const contactLink = "flex items-center gap-3 rounded-[10px] border border-[#E5E5E1] px-4 py-3 text-[13px] font-bold text-[#111] transition hover:bg-[#F2F2F0]";

function FeatureTile({ label, value, icon }: { label: string; value: boolean | null | undefined; icon: ReactNode }) {
  const status = value === true ? "Available" : value === false ? "Not available" : "Not confirmed";
  const statusClass = value === true ? "text-[#286438]" : value === false ? "text-[#9B4339]" : "text-[#666]";
  const tileClass = value === true ? "bg-[#F0F6ED] border-[#DDE9D8]" : value === false ? "bg-[#FBF2F0] border-[#F0DFDB]" : "bg-[#F5F5F3] border-[#E8E8E4]";
  return (
    <div className={`min-w-0 rounded-xl border p-4 ${tileClass}`}>
      <div className="text-[22px] text-[#444]" aria-hidden="true">{icon}</div>
      <div className="mt-3 text-sm font-bold text-[#111]">{label}</div>
      <div className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${statusClass}`}>
        {value === true ? <FaCheckCircle aria-hidden="true" /> : value === false ? <FaTimesCircle aria-hidden="true" /> : <FaQuestionCircle aria-hidden="true" />}
        <span>{status}</span>
      </div>
    </div>
  );
}

export function GymFeatures({ gym }: { gym: Features }) {
  const gender = gym.access_gender?.trim().toLowerCase();
  const known = gender === "mixed" || gender === "women" || gender === "men";
  const genderLabel = gender === "mixed" ? "Mixed gym" : gender === "women" ? "Women only" : gender === "men" ? "Men only" : "Not confirmed";
  const verified = gym.price_verified_at ? new Date(`${gym.price_verified_at.slice(0, 10)}T00:00:00Z`) : null;
  return (
    <section className={panel}>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#657B00]">Access &amp; facilities</p>
      <h2 className="mt-1 text-[24px] font-extrabold tracking-[-0.5px] text-[#111]">Train with confidence</h2>
      <div className={`mt-5 flex items-center gap-4 rounded-xl border p-4 ${known ? "border-[#E3E8CB] bg-[#F5F7E9]" : "border-[#E8E8E4] bg-[#F5F5F3]"}`}>
        <FaUsers className="shrink-0 text-[26px] text-[#555]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-[#555]">Gym access</p>
          <p className="mt-1 text-base font-extrabold text-[#111]">{genderLabel}</p>
        </div>
        {known ? <FaCheckCircle className="text-[#657B00]" aria-hidden="true" /> : <FaQuestionCircle className="text-[#777]" aria-hidden="true" />}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <FeatureTile label="Showers" value={gym.shower} icon={<FaShower />} />
        <FeatureTile label="Lockers" value={gym.locker} icon={<FaLock />} />
        <FeatureTile label="Wi-Fi" value={gym.wifi} icon={<FaWifi />} />
        <FeatureTile label="Swimming pool" value={gym.pool} icon={<FaSwimmingPool />} />
      </div>
      <div className="mt-5 border-t border-[#E8E8E4] pt-4">
        {verified && !Number.isNaN(verified.getTime()) && (
          <p className="text-xs font-bold text-[#555]">Price last verified {verified.toLocaleDateString("en-US", {year: "numeric", month: "long", day: "numeric", timeZone: "UTC"})}</p>
        )}
        <p className="mt-1 text-xs leading-relaxed text-[#666]">Not confirmed means the information has not been verified. Prices and access conditions may change; confirm with the gym before visiting.</p>
      </div>
    </section>
  );
}

export function GymContact({ gym }: { gym: Contact }) {
  const hasContact = Boolean(gym.website_url || gym.phone || gym.instagram_url || gym.facebook_url);
  return (
    <section className={panel}>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#657B00]">Contact</p>
      <h2 className="mt-1 text-[22px] font-extrabold tracking-[-0.5px] text-[#111]">Get in touch</h2>
      <div className="mt-5 space-y-3">
        {gym.website_url && <TrackedOutboundLink href={gym.website_url} spotId={gym.id} eventType="website" className={contactLink}><FaGlobe aria-hidden="true" className="shrink-0" /><span>Visit website</span><span className="ml-auto" aria-hidden="true">↗</span></TrackedOutboundLink>}
        {gym.phone && <TrackedOutboundLink href={`tel:${gym.phone.replace(/\s/g, "")}`} spotId={gym.id} eventType="phone" className={contactLink}><FaPhone aria-hidden="true" className="shrink-0" /><span className="min-w-0 break-words">{gym.phone}</span></TrackedOutboundLink>}
        {gym.instagram_url && <TrackedOutboundLink href={gym.instagram_url} spotId={gym.id} eventType="instagram" className={contactLink}><FaInstagram aria-hidden="true" className="shrink-0" /><span>Instagram</span><span className="ml-auto" aria-hidden="true">↗</span></TrackedOutboundLink>}
        {gym.facebook_url && <a href={gym.facebook_url} target="_blank" rel="noopener noreferrer" className={contactLink}><FaFacebook aria-hidden="true" className="shrink-0" /><span>Facebook</span><span className="ml-auto" aria-hidden="true">↗</span></a>}
        {!hasContact && <p className="text-sm leading-relaxed text-[#666]">Contact details have not been confirmed for this gym.</p>}
      </div>
    </section>
  );
}
