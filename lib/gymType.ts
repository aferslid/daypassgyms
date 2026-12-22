export function formatGymType(type: string | null) {
  if (!type) return "Gym";

  const normalized = type.trim().toLowerCase();

  const labels: Record<string, string> = {
    gym: "Gym",
    crossfit: "CrossFit",
    hyrox: "HYROX",
    functional: "Functional training",
    boxing: "Boxing",
    yoga: "Yoga",
    pilates: "Pilates",
    calisthenics: "Calisthenics",
    martial_arts: "Martial arts",
  };

  return (
    labels[normalized] ||
    type
      .replace(/[_-]/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase())
  );
}

export function getGymTypeBadgeClass(type: string | null) {
  const normalized = (type || "gym").trim().toLowerCase();

  const styles: Record<string, string> = {
    gym: "bg-[#EEF6C8] text-[#536600]",
    crossfit: "bg-[#FFE1DC] text-[#A52A1A]",
    hyrox: "bg-[#DCEBFF] text-[#1556A8]",
    functional: "bg-[#EDE3FF] text-[#6941A5]",
    boxing: "bg-[#FFE7C2] text-[#9A5200]",
    yoga: "bg-[#FFE2F1] text-[#9B2C64]",
    pilates: "bg-[#F3E8FF] text-[#7E22CE]",
    calisthenics: "bg-[#D9F7F2] text-[#0F766E]",
    martial_arts: "bg-[#F1E7D3] text-[#72521F]",
  };

  return styles[normalized] || styles.gym;
}
export const GYM_TYPES = [
  "gym", "crossfit", "hyrox", "functional", "boxing",
  "martial_arts", "yoga", "calisthenics", "pilates",
] as const;

export type GymType = (typeof GYM_TYPES)[number];

export function isGymType(value: unknown): value is GymType {
  return typeof value === "string" && GYM_TYPES.some((type) => type === value);
}

export type GymCategories = {
  type: string | null;
  secondary_types?: readonly string[] | null;
};

export function getGymTypes(
  primary: string | null | undefined,
  secondary?: readonly string[] | null,
): string[] {
  const main = primary?.trim().toLowerCase();
  const extra = Array.isArray(secondary) ? secondary.filter(isGymType) : [];
  return [...new Set([...(main ? [main] : []), ...extra])];
}

export function matchesGymType(gym: GymCategories, selected: GymType | ""): boolean {
  return selected === "" || getGymTypes(gym.type, gym.secondary_types).includes(selected);
}

export function countGymTypes(gyms: readonly GymCategories[]): Partial<Record<GymType, number>> {
  const counts: Partial<Record<GymType, number>> = {};
  for (const gym of gyms) {
    for (const type of getGymTypes(gym.type, gym.secondary_types)) {
      if (isGymType(type)) counts[type] = (counts[type] || 0) + 1;
    }
  }
  return counts;
}
