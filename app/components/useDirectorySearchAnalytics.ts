"use client";

import { useEffect } from "react";
import { sendGAEvent } from "@next/third-parties/google";

export function useDirectorySearchAnalytics(
  scope: "city" | "country",
  query: string,
  resultCount: number,
) {
  useEffect(() => {
    if (!query.trim()) return;

    // Measure intentional search activity, not each keystroke.
    // Do not transmit free-text queries or visitor identifiers.
    const timer = window.setTimeout(() => {
      sendGAEvent("event", "directory_search", {
        search_scope: scope,
        result_count: resultCount,
        has_results: resultCount > 0 ? 1 : 0,
      });
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [scope, query, resultCount]);
}
