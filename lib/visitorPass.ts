// Keep daily and weekly offers separate. Missing prices never imply unavailability.
export type VisitorPass = {
  day_pass_price?: number | string | null;
  week_pass_price?: number | string | null;
  month_pass_price?: number | string | null;
  currency?: string | null;
  free_trial?: boolean | null;
  day_pass_note?: string | null;
};
function validPrice(value: number | string | null | undefined, currency?: string | null): number | null {
  const price = Number(value);
  return Number.isFinite(price) && price > 0 && currency?.trim() ? price : null;
}
export const dayPrice = (gym: VisitorPass) => validPrice(gym.day_pass_price, gym.currency);
export const weekPrice = (gym: VisitorPass) => validPrice(gym.week_pass_price, gym.currency);
export const monthPrice = (gym: VisitorPass) => validPrice(gym.month_pass_price, gym.currency);
export function formatPassAmount(price: number, currency?: string | null): string {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(price)} ${currency?.trim() || ""}`.trim();
}
export function noDayPass(gym: VisitorPass): boolean {
  return dayPrice(gym) === null && /^(no day pass available\b|week pass only\b)/i.test(gym.day_pass_note?.trim() || "");
}
export function visitorPassLabel(gym: VisitorPass): string {
  const day = dayPrice(gym);
  const week = weekPrice(gym);
  if (day !== null) return formatPassAmount(day, gym.currency);
  if (week !== null) return `Week pass · ${formatPassAmount(week, gym.currency)}`;
  if (gym.free_trial === true) return "Free trial";
  if (noDayPass(gym)) return "No day pass available";
  return gym.day_pass_note?.trim() || "Price unknown";
}
