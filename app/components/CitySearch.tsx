"use client";

import { useId } from "react";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export default function CitySearch({ value, onChange }: Props) {
  const inputId = useId();

  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-bold text-[#111]">
        Find a city
      </label>
      <div className="flex min-h-[48px] items-center gap-3 rounded-[12px] border-2 border-[#85897C] bg-white px-3.5 text-[#41483A] transition focus-within:border-[#536500] focus-within:ring-2 focus-within:ring-[#C8F135]">
        <svg
          aria-hidden="true"
          className="shrink-0"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>

        <input
          id={inputId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search cities..."
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-[#111] outline-none placeholder:text-[#56594F]"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear city search"
            className="shrink-0 rounded px-1.5 py-1 text-xs font-semibold text-[#41483A] hover:bg-[#EFF1E8] focus-visible:outline-2 focus-visible:outline-[#536500]"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
