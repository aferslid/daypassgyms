"use client";

import { useEffect, useRef } from "react";

// Run only after an actual gym profile is mounted and visible. Next.js
// prefetches and server rendering never execute this effect.
export default function GymProfileView({ spotId }: { spotId: number }) {
  const recordedSpot = useRef<number | null>(null);

  useEffect(() => {
    // Preview deployments must not contribute to production statistics.
    if (!["www.daypassgyms.com", "daypassgyms.com"].includes(window.location.hostname)) return;

    function record() {
      if (document.visibilityState !== "visible" || recordedSpot.current === spotId) return;
      recordedSpot.current = spotId;
      fetch("/api/gym-view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spot_id: spotId }),
        keepalive: true,
      }).catch(() => {
        // Analytics must never interfere with visiting a gym page.
      });
    }

    record();
    document.addEventListener("visibilitychange", record);
    return () => document.removeEventListener("visibilitychange", record);
  }, [spotId]);

  return null;
}
