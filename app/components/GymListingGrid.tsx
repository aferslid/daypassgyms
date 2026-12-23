"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { slugify } from "@/lib/slugify";
import { countGymTypes, matchesGymType, isGymType, type GymCategories, type GymType } from "@/lib/gymType";
import GymTypeBadges from "./GymTypeBadges";
import { getPassCurrencies, matchesPassBudget, parseMaxDayPassPrice, getKnownDayPass, passForPeriod, type PeriodPassPrices, type PassPeriod } from "@/lib/dayPassPrice";
import { ActivitySelect, hasActivityOptions, useCountryActivity } from "./CountryActivityFilter";

// Read a city link’s filter on hydration without changing static page generation.
function subscribeToLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}
function getLocationSearch() { return window.location.search; }
function getServerSearch() { return ""; }

type Listing = GymCategories & PeriodPassPrices & {
  id: number;
  name: string;
  city: string | null;
  description?: string | null;
  priceLabel: string;
  showerLabel: string;
};

export default function GymListingGrid({
  gyms, defaultIds, counts, emptyMessage, sampleLimit, priceFilter = false,
}: {
  gyms: Listing[];
  defaultIds?: number[];
  counts?: Partial<Record<GymType, number>>;
  emptyMessage: string;
  sampleLimit?: number;
  priceFilter?: boolean;
}) {
  const countryActivity = useCountryActivity();
  const [localChoice, setLocalChoice] = useState<GymType | "" | null>(null);
  const [passPeriod, setPassPeriod] = useState<PassPeriod>("day");
  const [budgetInput, setBudgetInput] = useState("");
  const [currencyChoice, setCurrencyChoice] = useState<string | null>(null);
  const search = useSyncExternalStore(subscribeToLocation, getLocationSearch, getServerSearch);
  const totals = counts ?? countGymTypes(gyms);
  const requested = new URLSearchParams(search).get("activity");
  const inherited = isGymType(requested) && (totals[requested] ?? 0) > 0 ? requested : "";
  const selected = countryActivity?.selected ?? localChoice ?? inherited;
  const periods = (["day", "week", "month"] as const).filter(period => period === "day" || getPassCurrencies(gyms, period).length > 0);
  const currencies = priceFilter ? getPassCurrencies(gyms, passPeriod) : [];
  const periodFilter = priceFilter && passPeriod !== "day";
  const passLabel = passPeriod === "day" ? "day" : passPeriod === "week" ? "week" : "month";
  const currency = currencyChoice && currencies.includes(currencyChoice) ? currencyChoice : currencies[0];
  const budget = priceFilter && currency ? parseMaxDayPassPrice(budgetInput) : null;
  const hasBudget = budget !== null && !!currency;
  const invalidBudget = !!budgetInput.trim() && budget === null;
  const showActivity = !countryActivity && hasActivityOptions(totals);
  const showPrice = priceFilter && (currencies.length > 0 || periods.length > 1);
  const byId = new Map(gyms.map((gym) => [gym.id, gym]));
  const activityMatches = selected ? gyms.filter((gym) => matchesGymType(gym, selected)) : gyms;
  const matches = (hasBudget || periodFilter) && currency
    ? activityMatches.filter((gym) => matchesPassBudget(gym, passPeriod, currency, budget))
    : activityMatches;
  const shown = selected || hasBudget || periodFilter
    ? (sampleLimit ? matches.slice(0, sampleLimit) : matches)
    : defaultIds ? defaultIds.flatMap((id) => byId.get(id) ?? []) : matches;
  const total = hasBudget || periodFilter ? matches.length : selected ? totals[selected] ?? 0 : gyms.length;

  return (
    <>
      {(showActivity || showPrice) && (
        <div className="mb-4 flex flex-wrap items-end gap-3">
          {showActivity && <ActivitySelect selected={selected} onChange={setLocalChoice} counts={totals} />}
          {showPrice && (
            <>
              {periods.length > 1 && <label className="block text-xs font-bold text-[#555]">
                Pass duration
                <select value={passPeriod} onChange={(event) => { setPassPeriod(event.target.value as PassPeriod); setBudgetInput(""); setCurrencyChoice(null); }} className="mt-1 block min-h-11 rounded-[10px] border border-[#DDDDD6] bg-white px-3 text-sm text-[#111]">
                  {periods.map(period => <option key={period} value={period}>{period === "day" ? "Day pass" : period === "week" ? "Week pass" : "Month pass"}</option>)}
                </select>
              </label>}
              {currencies.length > 0 && <label className="block text-xs font-bold text-[#555]">
                Max {passLabel} pass price{currencies.length === 1 ? ` (${currency})` : ""}
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  placeholder="Any price"
                  value={budgetInput}
                  aria-invalid={invalidBudget}
                  onChange={(event) => setBudgetInput(event.target.value)}
                  className="mt-1 block min-h-11 w-40 rounded-[10px] border border-[#DDDDD6] bg-white px-3 text-sm text-[#111] placeholder:text-[#666] aria-invalid:border-red-600"
                />
              </label>}
              {currencies.length > 1 && (
                <label className="block text-xs font-bold text-[#555]">
                  Currency
                  <select
                    value={currency}
                    onChange={(event) => setCurrencyChoice(event.target.value)}
                    className="mt-1 block min-h-11 rounded-[10px] border border-[#DDDDD6] bg-white px-3 text-sm text-[#111]"
                  >
                    {currencies.map((code) => <option key={code} value={code}>{code}</option>)}
                  </select>
                </label>
              )}
              {budgetInput !== "" && (
                <button type="button" onClick={() => setBudgetInput("")} className="min-h-11 px-2 text-sm font-bold text-[#555] hover:text-[#111]">
                  Clear price
                </button>
              )}
            </>
          )}
        </div>
      )}
      {invalidBudget && showPrice && <p className="mb-4 text-sm text-red-700">Enter a non-negative price.</p>}
      {(selected || hasBudget || periodFilter) && (
        <p className="mb-4 text-sm text-[#555]" aria-live="polite">
          {shown.length < total ? `Showing ${shown.length} of ${total} matches. Choose a city to see more.` : `${total} matching ${total === 1 ? "gym" : "gyms"}`}{(hasBudget || periodFilter) && ` · Listed ${passLabel} pass prices in ${currency} only`}
        </p>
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
              {priceFilter && (["week", "month"] as const).map(period => {
                const known = getKnownDayPass(passForPeriod(gym, period));
                return known ? <span key={period} className={`rounded-full px-3 py-1 ${passPeriod === period ? "bg-[#F2F8D9] text-[#35441B] font-bold" : "bg-[#F2F2F0] text-[#555]"}`}>{period === "week" ? "Week" : "Month"}: {new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(known.price)} {known.currency}</span> : null;
              })}
              <span className="rounded-full bg-[#F2F2F0] px-3 py-1 text-[#555]">{gym.showerLabel}</span>
            </div>
            <div className="mt-5 text-[12px] font-bold text-[#0C0C0C] transition group-hover:text-[#C8F135]">View gym →</div>
          </Link>
        ))}
      </div>
      {shown.length === 0 && (
        <div className="rounded-[14px] border border-[#EBEBEB] bg-white p-6 text-[#555]">{hasBudget || periodFilter ? (selected ? "No gyms match this activity and price." : "No gyms match this price.") : selected ? "No gyms match this activity." : emptyMessage}</div>
      )}
    </>
  );
}
