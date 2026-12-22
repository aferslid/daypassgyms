"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { formatGymType, GYM_TYPES, isGymType, type GymType } from "@/lib/gymType";

export type ActivityCounts = Partial<Record<GymType, number>>;
export type CityActivityCounts = Record<string, ActivityCounts>;

type CountryActivity = {
  selected: GymType | "";
  setSelected: (value: GymType | "") => void;
  counts: ActivityCounts;
  cityCounts: CityActivityCounts;
};

const CountryActivityContext = createContext<CountryActivity | null>(null);

export function useCountryActivity() {
  return useContext(CountryActivityContext);
}

export default function CountryActivityFilter({
  counts, cityCounts, children,
}: {
  counts: ActivityCounts;
  cityCounts: CityActivityCounts;
  children: ReactNode;
}) {
  const [selected, setSelected] = useState<GymType | "">("");
  return (
    <CountryActivityContext.Provider value={{ selected, setSelected, counts, cityCounts }}>
      {children}
    </CountryActivityContext.Provider>
  );
}

export function hasActivityOptions(counts: ActivityCounts) {
  return GYM_TYPES.filter((type) => (counts[type] ?? 0) > 0).length > 1;
}

export function ActivitySelect({ selected, onChange, counts }: {
  selected: GymType | "";
  onChange: (value: GymType | "") => void;
  counts: ActivityCounts;
}) {
  const options = GYM_TYPES.filter((type) => (counts[type] ?? 0) > 0);
  if (options.length <= 1) return null;
  return (
    <label className="block text-xs font-bold text-[#555]">
      Activity
      <select
        value={selected}
        onChange={(event) => {
          const value = event.target.value;
          onChange(isGymType(value) ? value : "");
        }}
        className="mt-1 block min-h-11 w-full rounded-[10px] border border-[#DDDDD6] bg-white px-3 text-sm text-[#111]"
      >
        <option value="">All activities</option>
        {options.map((type) => <option key={type} value={type}>{formatGymType(type)} ({counts[type]})</option>)}
      </select>
    </label>
  );
}
