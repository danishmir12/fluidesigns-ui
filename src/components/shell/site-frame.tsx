"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { Logo, Sidebar } from "@/components/shell/sidebar";
import { openCommandPalette } from "@/components/shell/command-palette";
import { allComponents, allScreens, layerSections } from "@/registry/navigation";

const TOP = [
  { href: "/components", label: "Components" },
  { href: "/screens", label: "Screens" },
  { href: "/previews", label: "Previews" },
];

function HomeBar() {
  return (
    <div className="mx-auto flex h-16 w-full max-w-[1096px] items-center gap-8 px-5 md:px-10">
      <Logo />
      <nav aria-label="Main" className="hidden items-center gap-6 text-[13px] text-muted sm:flex">
        {TOP.map((t) => (
          <Link key={t.href} href={t.href} className="transition-colors hover:text-ink">
            {t.label}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        onClick={openCommandPalette}
        data-open-palette
        className="ml-auto inline-flex h-[30px] items-center gap-2 rounded-full bg-surface-3/70 px-3 text-[13px] text-muted transition-colors hover:text-ink"
      >
        <Search size={13} /> Search
      </button>
    </div>
  );
}

function Footer() {
  const columns = [
    { title: "Library", links: TOP },
    { title: "Categories", links: layerSections().map((s) => ({ href: s.base as string, label: s.title })) },
    { title: "Design system", links: ["Colours", "Typography", "Spacing", "Icons"].map((l) => ({ href: `/foundations/${l.toLowerCase()}`, label: l })) },
  ];
  return (
    <footer className="flex flex-wrap justify-between gap-x-16 gap-y-10 px-6 py-12 text-[13px] text-muted md:px-8">
      <div>
        <Logo />
        <p className="mt-3">
          {allComponents().length} components, {allScreens().length} screens
        </p>
      </div>
      <div className="flex flex-wrap gap-x-14 gap-y-8">
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title} className="flex flex-col gap-2">
            <span className="font-medium text-ink">{c.title}</span>
            {c.links.map((l) => (
              <Link key={l.href} href={l.href} className="transition-colors hover:text-ink">
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
    </footer>
  );
}

/** Home: a top bar and a white page. Everywhere else: the sidebar beside a rounded panel. */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  const home = usePathname() === "/";
  return (
    <div className={home ? "min-h-dvh bg-surface" : "flex min-h-dvh flex-col lg:flex-row"}>
      <Sidebar />
      <div className={home ? undefined : "flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2"}>
        {home && <HomeBar />}
        <div className={home ? undefined : "flex min-w-0 flex-1 flex-col bg-panel lg:min-h-[calc(100dvh-16px)] lg:rounded-2xl lg:shadow-sm"}>{children}</div>
        <div className={home ? "bg-canvas" : undefined}>
          <Footer />
        </div>
      </div>
    </div>
  );
}
