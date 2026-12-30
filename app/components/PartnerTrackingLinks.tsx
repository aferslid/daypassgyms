"use client";

import { useState } from "react";
import { partnerTrackingLinks, partnerTrackingUrl } from "@/lib/partnerLinks";

export default function PartnerTrackingLinks() {
  const [feedback, setFeedback] = useState<{ key: string; success: boolean } | null>(null);

  async function copy(key: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback({ key, success: true });
    } catch {
      setFeedback({ key, success: false });
    }
  }

  return (
    <section className="rounded-xl border border-[#E3E3DD] bg-white p-5">
      <h2 className="text-lg font-black">Tracking links</h2>
      <p className="mt-2 text-sm text-[#555]">Copy a link to send to a partner. All tagged referrals with an explicit campaign name appear automatically in the GA4 report above, once measured. Links listed here do not imply recorded traffic.</p>
      <div className="mt-4 divide-y divide-[#E3E3DD]">
        {partnerTrackingLinks.map(link => {
          const key = link.source + ":" + link.campaign;
          const url = partnerTrackingUrl(link);
          const copied = feedback?.key === key && feedback.success;
          return (
            <div key={key} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="text-sm font-extrabold">{link.partner} · {link.label}</h3>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${link.status === "Shared" || link.status === "Campaign observed" ? "bg-[#E4F6AF] text-[#3E5100]" : "bg-[#F3F3F0] text-[#555]"}`}>{link.status}</span>
              </div>
              <p className="mt-1 text-xs text-[#555]">{link.note}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <input aria-label={`Tracking URL for ${link.partner}, ${link.label}`} className="min-w-0 flex-1 rounded-lg border border-[#D6D6D0] bg-[#F7F7F5] px-3 py-2 text-xs text-[#333]" readOnly value={url} onFocus={event => event.currentTarget.select()} />
                <button type="button" onClick={() => copy(key, url)} className="shrink-0 rounded-lg border border-[#D6D6D0] bg-white px-3 py-2 text-sm font-bold hover:bg-[#E4F6AF] focus-visible:outline-2 focus-visible:outline-[#657B00]">{copied ? "Copied" : "Copy link"}</button>
              </div>
              {feedback?.key === key && <p role="status" className="mt-1 text-xs text-[#555]">{feedback.success ? "Link copied to clipboard." : "Could not copy automatically. Select and copy the URL above."}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
