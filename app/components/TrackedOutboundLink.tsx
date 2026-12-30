"use client";

import { ReactNode } from "react";
import { sendGAEvent } from "@next/third-parties/google";
import { GYM_WEBSITE_CLICK_EVENT } from "@/lib/partnerTraffic";

type EventType = "google_maps" | "website" | "instagram" | "phone" | "facebook" | "partner";

type TrackedOutboundLinkProps = {
  href: string;
  spotId: number;
  eventType: EventType;
  className?: string;
  rel?: string;
  children: ReactNode;
};

function getVisitorId() {
  const storageKey = "dpg_visitor_id";

  try {
    let visitorId = localStorage.getItem(storageKey);

    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem(storageKey, visitorId);
    }

    return visitorId;
  } catch {
    return null;
  }
}

export default function TrackedOutboundLink({
  href,
  spotId,
  eventType,
  className,
  rel,
  children,
}: TrackedOutboundLinkProps) {
  function trackClick() {
    // Match profile views: never record preview deployment activity.
    if (!["www.daypassgyms.com", "daypassgyms.com"].includes(window.location.hostname)) return;
    // GA4 attributes this event to the tagged session. Keep the existing
    // Supabase click counter independent, even when GA is unavailable.
    if (eventType === "website") {
      try {
        sendGAEvent("event", GYM_WEBSITE_CLICK_EVENT, {});
      } catch {
        // Analytics must not interfere with navigation or the existing tracker.
      }
    }
    const visitorId = getVisitorId();

    fetch("/api/outbound-click", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        spot_id: spotId,
        event_type: eventType,
        visitor_id: visitorId,
      }),
      keepalive: true,
    }).catch(() => {
      // Never block the visitor if tracking fails
    });
  }

  const isPhoneLink = href.startsWith("tel:");

  return (
    <a
      href={href}
      target={isPhoneLink ? undefined : "_blank"}
      rel={isPhoneLink ? undefined : (rel ?? "noopener noreferrer")}
      className={className}
      onClick={trackClick}
      onAuxClick={(event) => {
        if (event.button === 1) trackClick();
      }}
    >
      {children}
    </a>
  );
}