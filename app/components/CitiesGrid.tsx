"use client";

import { useMemo, useState } from "react";
import { useDirectorySearchAnalytics } from "./useDirectorySearchAnalytics";
import Link from "next/link";
import { MapPin } from "lucide-react";
import CitySearch from "./CitySearch";
import { ActivitySelect, hasActivityOptions, useCountryActivity } from "./CountryActivityFilter";
import { formatGymType } from "@/lib/gymType";
import { slugify } from "@/lib/slugify";
import { resolveCitySlug, formatCityPageName } from "@/lib/cityAliases";

type CityEntry = [string, number];

type Props = {
  cities: CityEntry[];
  countryName: string;
  countrySlug: string;
  countryCode: string;
};

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function CitiesGrid({
  cities,
  countryName,
  countrySlug,
  countryCode,
}: Props) {
  const [query, setQuery] = useState("");
  const activity = useCountryActivity();
  const selected = activity?.selected ?? "";

  // Sort a new array by the displayed city name; preserve the original
  // count-based ordering for the most-listed-cities section.
  const sortedCities = useMemo(
    () =>
      cities
        .map(([city, count]) => {
          const slug = resolveCitySlug(countryCode, slugify(city));
          const name = formatCityPageName(countryCode, slug, city);
          return { city, count, slug, name };
        })
        .sort((a, b) =>
          a.name.localeCompare(b.name, "en", {
            sensitivity: "base",
            numeric: true,
          })
        ),
    [cities, countryCode]
  );

  const normalizedQuery = normalizeSearch(query);
  const activityCities = selected
    ? sortedCities.map((city) => ({
        ...city, count: activity?.cityCounts[city.slug]?.[selected] ?? 0,
      })).filter(({ count }) => count > 0)
    : sortedCities;
  const filteredCities = activityCities.filter(({ name }) =>
    normalizeSearch(name).includes(normalizedQuery)
  );

  useDirectorySearchAnalytics("city", query, filteredCities.length);

  return (
    <>
      <div className="mb-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h2
            className="text-[26px] font-extrabold leading-tight tracking-[-0.7px] text-[#0C0C0C]"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Cities in {countryName}
          </h2>
          <p aria-live="polite" className="mt-2 text-sm text-[#55594F]">
            {normalizedQuery
              ? `${filteredCities.length} of ${activityCities.length} cities`
              : `${activityCities.length} ${activityCities.length === 1 ? "city" : "cities"} · A–Z`}
            {selected && ` · ${formatGymType(selected)}`}
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-end md:w-auto">
          {activity && hasActivityOptions(activity.counts) && (
            <div className="shrink-0">
              <ActivitySelect selected={selected} onChange={activity.setSelected} counts={activity.counts} />
            </div>
          )}
          <div className="w-full sm:min-w-[220px] md:w-[340px]">
            <CitySearch value={query} onChange={setQuery} />
          </div>
        </div>
      </div>

      <div
        className="grid gap-2.5"
        style={{
          gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 210px), 1fr))",
        }}
      >
        {filteredCities.map(({ city, count, slug, name }) => (
          <Link
            key={city}
            href={`/gyms/${countrySlug}/${slug}${selected ? `?activity=${selected}` : ""}`}
            aria-label={`${name}, ${count} ${count === 1 ? "gym" : "gyms"}`}
            className="group relative flex min-h-[74px] items-center gap-2.5 rounded-[14px] border border-[#DADDD2] bg-white px-3 py-2.5 shadow-[0_2px_5px_rgba(18,25,12,0.04)] transition-[border-color,background-color,box-shadow,transform] duration-200 hover:border-[#93AB39] hover:bg-[#FCFDF7] hover:shadow-[0_5px_16px_rgba(28,38,10,0.09)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#536500] motion-safe:hover:-translate-y-0.5"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#ECF5CE] text-[#3D5110] transition-colors group-hover:bg-[#C8F135] group-hover:text-[#111]"
            >
              <MapPin size={17} strokeWidth={2.2} />
            </span>

            <div className="min-w-0 flex-1">
              <div
                className="break-words text-[15px] font-bold leading-tight tracking-[-0.3px] text-[#10140D]"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                {name}
              </div>

              <span className="mt-1 block text-xs font-medium text-[#55594F]">
                <strong className="font-bold text-[#22271C] tabular-nums">
                  {count}
                </strong>{" "}
                {count === 1 ? "gym" : "gyms"}
              </span>
            </div>

            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#20261B] text-base font-medium text-white transition-colors group-hover:bg-[#C8F135] group-hover:text-[#111]"
            >
              →
            </span>
          </Link>
        ))}
      </div>

      {filteredCities.length === 0 && (
        <div className="rounded-[14px] border border-[#D6D8D0] bg-white p-6 text-sm text-[#55594F]">
          No cities found{normalizedQuery ? ` for “${query.trim()}”` : ""}{selected ? ` with ${formatGymType(selected)}` : ""}.
        </div>
      )}
    </>
  );
}
