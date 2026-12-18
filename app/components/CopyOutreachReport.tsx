"use client";

import { useState } from "react";

export default function CopyOutreachReport({ text }: { text: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="space-y-3">
      <textarea readOnly value={text} aria-label="Outreach report text"
        className="min-h-64 w-full resize-y rounded-xl border border-[#D6D6D0] bg-[#F7F7F5] p-4 text-sm leading-6 text-[#111]" />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} className="min-h-11 rounded-lg bg-[#C8F135] px-5 py-2 text-sm font-extrabold text-[#111]">Copy report</button>
        <p role="status" className="text-sm text-[#555]">
          {status === "copied" ? "Copied to clipboard." : status === "error" ? "Could not copy automatically. Select and copy the text above." : "Ready to paste into an email."}
        </p>
      </div>
    </div>
  );
}
