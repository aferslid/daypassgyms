"use client";

import { useState } from "react";
import Link from "next/link";
import { slugify } from "@/lib/slugify";
import { countGymTypes, formatGymType, GYM_TYPES, matchesGymType, isGymType, type GymCategories, type GymType } from "@/lib/gymType";
import GymTypeBadges from "./GymTypeBadges";

type Listing = GymCategories & {
  id: number;
  name: string;
  city: string | null;
  description?: string | null;
  priceLabel: string;
  showerLabel: string;
};

export default function GymListingGrid({
  gyms, defaultIds, counts, emptyMessage, sampleLimit,
}: {
  gyms: Listing[];
  defaultIds?: number[];
  counts?: Partial<Record<GymType, number>>;
  emptyMessage: string;
  sampleLimit?: number;
}) {
  const [selected, setSelected] = useState<GymType | "">("");
  const totals = counts ?? countGymTypes(gyms);
  const options = GYM_TYPES.filter((type) => (totals[type] ?? 0) > 0);
  const byId = new Map(gyms.map((gym) => [gym.id, gym]));
  const matches = selected ? gyms.filter((gym) => matchesGymType(gym, selected)) : gyms;
  const shown = selected
    ? (sampleLimit ? matches.slice(0, sampleLimit) : matches)
    : defaultIds ? defaultIds.flatMap((id) => byId.get(id) ?? []) : matches;
  const total = selected ? totals[selected] ?? 0 : gyms.length;

  return (
    <>
      {options.length > 1 && (
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <label className="block text-xs font-bold text-[#555]">
            Activity
            <select
              value={selected}
              onChange={(event) => {
                const value = event.target.value;
                setSelected(isGymType(value) ? value : "");
              }}
              className="mt-1 block min-h-11 rounded-[10px] border border-[#DDDDD6] bg-white px-3 text-sm text-[#111]"
            >
              <option value="">All activities</option>
              {options.map((type) => <option key={type} value={type}>{formatGymType(type)} ({totals[type]})</option>)}
            </select>
          </label>
          {selected && (
            <p className="pb-2 text-sm text-[#555]" aria-live="polite">
              {shown.length < total ? `Showing ${shown.length} of ${total} matches. Choose a city to see more.` : `${total} matching ${total === 1 ? "gym" : "gyms"}`}
            </p>
          )}
        </div>
      )}
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
        {shown.map((gym) => (
          <Link
            key={gym.id}
            href={`/gym/${slugify(gym.name)}-${gym.id}`}
            className="group relative overflow-hidden rounded-[14px] border border-[#EBEBEB] bg-white p-4 transition duration-150 hover:-translate-y-0.5 hover:border-[#C8F135]"
          >
            <span className="absolute inset-y-0 left-0 w-[3px] bg-[#C8F135] opacity-0 transition-opacity group-hover:opacity-100" />
            <GymTypeBadges type={gym.type} secondaryTypes={gym.secondary_types} className="mb-2 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em]" />
            <h3 className="pr-10 text-[16px] font-extrabold tracking-[-0.4px] text-[#111]">{gym.name}</h3>
            {gym.city && <p className="mt-1 text-[12px] text-[#999]">📍 {gym.city}</p>}
            {gym.description && <p className="mt-3 line-clamp-2 text-[12px] leading-relaxed text-[#777]">{gym.description}</p>}
            <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
              <span className="rounded-full bg-[#F2F2F0] px-3 py-1 text-[#555]">💰 {gym.priceLabel}</span>
              <span className="rounded-full bg-[#F2F2F0] px-3 py-1 text-[#555]">{gym.showerLabel}</span>
            </div>
            <div className="mt-5 text-[12px] font-bold text-[#0C0C0C] transition group-hover:text-[#C8F135]">View gym →</div>
          </Link>
        ))}
      </div>
      {shown.length === 0 && (
        <div className="rounded-[14px] border border-[#EBEBEB] bg-white p-6 text-[#555]">{selected ? "No gyms match this activity." : emptyMessage}</div>
      )}
    </>
  );
}
