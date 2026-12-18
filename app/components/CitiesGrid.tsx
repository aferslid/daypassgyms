"use client";

import { useMemo, useState } from "react";
import { useDirectorySearchAnalytics } from "./useDirectorySearchAnalytics";
import Link from "next/link";
import CitySearch from "./CitySearch";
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
  const filteredCities = sortedCities.filter(({ name }) =>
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
              ? `${filteredCities.length} of ${cities.length} cities`
              : `${cities.length} ${cities.length === 1 ? "city" : "cities"} · A–Z`}
          </p>
        </div>

        <div className="w-full md:w-[340px]">
          <CitySearch value={query} onChange={setQuery} />
        </div>
      </div>

      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 210px), 1fr))",
        }}
      >
        {filteredCities.map(({ city, count, slug, name }) => (
          <Link
            key={city}
            href={`/gyms/${countrySlug}/${slug}`}
            className="group flex min-h-[82px] items-center justify-between gap-3 rounded-[14px] border border-[#D6D8D0] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:border-[#536500] hover:shadow-[0_3px_10px_rgba(0,0,0,0.07)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#536500]"
          >
            <div className="min-w-0 flex-1">
              <div className="break-words text-[14px] font-bold leading-snug text-[#111]">
                {name}
              </div>

              <span className="mt-2 inline-flex rounded-full bg-[#EFF1E8] px-2.5 py-0.5 text-xs font-semibold text-[#41483A]">
                {count} {count === 1 ? "gym" : "gyms"}
              </span>
            </div>

            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F0F1EC] text-lg font-bold text-[#3D4630] transition group-hover:translate-x-0.5 group-hover:bg-[#C8F135] group-hover:text-[#111]"
            >
              →
            </span>
          </Link>
        ))}
      </div>

      {filteredCities.length === 0 && (
        <div className="rounded-[14px] border border-[#D6D8D0] bg-white p-6 text-sm text-[#55594F]">
          No cities found{normalizedQuery ? ` for “${query.trim()}”` : ""}.
        </div>
      )}
    </>
  );
}
