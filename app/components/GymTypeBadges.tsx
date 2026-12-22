import { formatGymType, getGymTypeBadgeClass, getGymTypes } from "@/lib/gymType";

export default function GymTypeBadges({
  type, secondaryTypes, className = "px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em]",
}: {
  type: string | null;
  secondaryTypes?: readonly string[] | null;
  className?: string;
}) {
  const categories = getGymTypes(type, secondaryTypes);
  if (!categories.length) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {categories.map((category) => (
        <span key={category} className={`inline-flex rounded-full ${className} ${getGymTypeBadgeClass(category)}`}>
          {formatGymType(category)}
        </span>
      ))}
    </span>
  );
}
