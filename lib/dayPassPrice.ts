export type DayPassPrice = {
  dayPassPrice?: number | null;
  currency?: string | null;
};

// A listed, positive single-visit price is distinct from a free trial or week pass.
export function getKnownDayPass(gym: DayPassPrice) {
  const price = gym.dayPassPrice;
  const currency = gym.currency?.trim().toUpperCase();
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0 ||
      !currency || !/^[A-Z]{3}$/.test(currency)) return null;
  return { price, currency };
}

// Default to the most common currency among known day passes; never compare
// amounts in different currencies as if they were equivalent.
export function getDayPassCurrencies(gyms: readonly DayPassPrice[]): string[] {
  const counts = new Map<string, number>();
  for (const gym of gyms) {
    const known = getKnownDayPass(gym);
    if (known) counts.set(known.currency, (counts.get(known.currency) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([a, ac], [b, bc]) => bc - ac || a.localeCompare(b))
    .map(([currency]) => currency);
}

export function parseMaxDayPassPrice(value: string): number | null {
  if (!value.trim()) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

export function matchesDayPassBudget(gym: DayPassPrice, currency: string, maximum: number): boolean {
  const known = getKnownDayPass(gym);
  return known !== null && known.currency === currency && known.price <= maximum;
}

export type PassPeriod = "day" | "week" | "month";
export type PeriodPassPrices = DayPassPrice & { weekPassPrice?: number | null; monthPassPrice?: number | null };
export function passForPeriod(gym: PeriodPassPrices, period: PassPeriod): DayPassPrice {
  return { currency: gym.currency, dayPassPrice: period === "day" ? gym.dayPassPrice : period === "week" ? gym.weekPassPrice : gym.monthPassPrice };
}
export function getPassCurrencies(gyms: readonly PeriodPassPrices[], period: PassPeriod): string[] {
  return getDayPassCurrencies(gyms.map(gym => passForPeriod(gym, period)));
}
export function matchesPassBudget(gym: PeriodPassPrices, period: PassPeriod, currency: string, maximum: number | null): boolean {
  const known = getKnownDayPass(passForPeriod(gym, period));
  return known !== null && known.currency === currency && (maximum === null || known.price <= maximum);
}
