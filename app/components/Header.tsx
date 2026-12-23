"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

const navigation = [
  { href: "/gyms", label: "Gym day passes" },
  { href: "/chains", label: "Gym chains" },
  { href: "/map", label: "Map" },
  { href: "/#how", label: "How it works" },
  { href: "/blog", label: "Blog" },
  { href: "/for-gym-owners", label: "For gym owners" },
  { href: "/partnerships", label: "Partnerships" },
  { href: "/faq", label: "FAQ & Help" },
  { href: "/about", label: "About" },
];

export default function Header({ standalone = false }: { standalone?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }

    function handleResize(event: MediaQueryListEvent) {
      if (event.matches) setMenuOpen(false);
    }

    const desktop = window.matchMedia("(min-width: 1280px)");
    window.addEventListener("keydown", handleEscape);
    desktop.addEventListener("change", handleResize);
    return () => {
      window.removeEventListener("keydown", handleEscape);
      desktop.removeEventListener("change", handleResize);
    };
  }, [menuOpen]);

  return (
    <nav
      aria-label="Main navigation"
      className={standalone ? "bg-[#0C0C0C]" : ""}
    >
      <div className={standalone ? "mx-auto max-w-7xl px-6 py-5" : ""}>
        <div className="flex items-center justify-between gap-2 xl:gap-4">
          <Link href="/" onClick={() => setMenuOpen(false)} className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#C8F135] text-lg" aria-hidden="true">
              🏋️
            </span>
            <span className="whitespace-nowrap text-xs font-bold tracking-[-0.3px] text-white sm:text-sm">
              DayPassGyms
            </span>
          </Link>

          <div className="hidden flex-1 items-center justify-center gap-3 text-[13px] text-[#BBB] xl:flex 2xl:gap-5">
            {navigation.map(({ href, label }) => (
              <Link key={href} href={href} className="whitespace-nowrap transition hover:text-white focus-visible:outline-2 focus-visible:outline-[#C8F135]">
                {label}
              </Link>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/gyms"
              onClick={() => setMenuOpen(false)}
              className="hidden min-h-11 items-center whitespace-nowrap rounded-[8px] bg-[#C8F135] px-3 text-xs font-bold text-[#0C0C0C] transition hover:opacity-90 min-[360px]:inline-flex sm:px-4 sm:text-[13px]"
            >
              Browse gyms
            </Link>
            <button
              ref={menuButton}
              type="button"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              onClick={() => setMenuOpen((open) => !open)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[#444] bg-[#181818] text-white transition hover:border-[#C8F135] focus-visible:outline-2 focus-visible:outline-[#C8F135] xl:hidden"
            >
              {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div
          id={menuId}
          hidden={!menuOpen}
          className="mt-4 rounded-xl border border-[#333] bg-[#151515] p-2 xl:hidden"
        >
          <div className="grid gap-1 sm:grid-cols-2">
            {navigation.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium text-[#E5E5E5] transition hover:bg-[#262626] hover:text-[#C8F135] focus-visible:outline-2 focus-visible:outline-[#C8F135]"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
