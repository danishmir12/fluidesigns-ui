"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { House, LayoutGrid, Menu, Palette, PanelLeftClose, PanelLeftOpen, Play, Search, X } from "lucide-react";
import { NAVIGATION } from "@/registry/navigation";
import { cn } from "@/lib/cn";

/* Collapsed state lives in localStorage so it survives reloads and syncs across tabs. */
const STORAGE_KEY = "fd-sidebar-collapsed";
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
const getCollapsed = () => window.localStorage.getItem(STORAGE_KEY) === "1";
function setCollapsed(value: boolean) {
  window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  listeners.forEach((l) => l());
}

function LogoMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden className="flex-none">
      <rect x="1" y="1" width="20" height="20" rx="6" fill="#111318" />
      <path d="M7 15.5V6.5h8" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M7 11h5.5" stroke="#8ea2f2" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-md outline-offset-4">
      <LogoMark />
      <span className="text-[14px] font-semibold tracking-[-0.01em]">
        Fluidesigns <span className="font-normal text-subtle">UI</span>
      </span>
    </Link>
  );
}

const SHORTCUT_HINT = "Ctrl/⌘ + \\";

function NavContent({ onNavigate, onCollapse }: { onNavigate?: () => void; onCollapse?: () => void }) {
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 flex-none items-center justify-between pr-2 pl-4">
        <Logo />
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse sidebar"
            title={`Collapse sidebar (${SHORTCUT_HINT})`}
            className="grid h-8 w-8 place-items-center rounded-md text-subtle hover:bg-surface-2 hover:text-ink"
          >
            <PanelLeftClose size={16} />
          </button>
        )}
      </div>
      <div className="px-3 pb-2">
        <label className="flex h-8 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-subtle focus-within:border-accent">
          <Search size={13} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find a component"
            aria-label="Filter navigation"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-subtle"
          />
        </label>
      </div>
      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-6" aria-label="Library">
        <Link
          href="/"
          onClick={onNavigate}
          className={cn(
            "mt-2 flex h-8 items-center rounded-md px-2.5 text-[13px] transition-colors",
            pathname === "/" ? "bg-surface-2 font-medium text-ink" : "text-muted hover:bg-surface-2/70 hover:text-ink",
          )}
        >
          Overview
        </Link>
        <Link
          href="/previews"
          onClick={onNavigate}
          aria-current={pathname === "/previews" ? "page" : undefined}
          className={cn(
            "mt-px flex h-8 items-center rounded-md px-2.5 text-[13px] transition-colors",
            pathname === "/previews" ? "bg-surface-2 font-medium text-ink" : "text-muted hover:bg-surface-2/70 hover:text-ink",
          )}
        >
          Previews
        </Link>
        {NAVIGATION.map((section) => {
          const items = section.items.filter((i) => !query || i.title.toLowerCase().includes(query));
          if (!items.length) return null;
          return (
            <div key={section.title} className="mt-5">
              <div className="mb-1 px-2.5 text-[11px] font-semibold tracking-[0.06em] text-subtle uppercase">{section.title}</div>
              <ul className="flex flex-col gap-px">
                {items.map((item) => {
                  const href = `${section.base}/${item.slug}`;
                  const active = pathname === href;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group flex h-8 items-center justify-between rounded-md px-2.5 text-[13px] transition-colors",
                          active ? "bg-surface-2 font-medium text-ink" : "text-muted hover:bg-surface-2/70 hover:text-ink",
                        )}
                      >
                        <span className="truncate">{item.title}</span>
                        {item.status === "planned" ? (
                          <span className="rounded px-1.5 text-[10.5px] font-medium text-faint">Soon</span>
                        ) : section.base === "/components" ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-success/80" aria-label="Ready" />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="flex-none border-t border-line px-4 py-3 text-[11.5px] text-subtle">v0.1 · Internal library</div>
    </div>
  );
}

function Rail({ onExpand }: { onExpand: () => void }) {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Overview", icon: House, active: pathname === "/" },
    { href: "/previews", label: "Previews", icon: Play, active: pathname === "/previews" },
    { href: "/foundations/colours", label: "Foundations", icon: Palette, active: pathname.startsWith("/foundations") },
    { href: "/components/data-tables", label: "Components", icon: LayoutGrid, active: pathname.startsWith("/components") },
  ];
  return (
    <div className="flex h-full flex-col items-center">
      <Link href="/" aria-label="Fluidesigns UI home" className="grid h-14 w-full flex-none place-items-center">
        <LogoMark />
      </Link>
      <button
        type="button"
        onClick={onExpand}
        aria-label="Expand sidebar"
        title={`Expand sidebar (${SHORTCUT_HINT})`}
        className="mb-3 grid h-8 w-8 place-items-center rounded-md text-subtle hover:bg-surface-2 hover:text-ink"
      >
        <PanelLeftOpen size={16} />
      </button>
      <nav aria-label="Library" className="flex flex-col items-center gap-1">
        {items.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={href}
            href={href}
            aria-label={label}
            title={label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "grid h-9 w-9 place-items-center rounded-md transition-colors",
              active ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface-2/70 hover:text-ink",
            )}
          >
            <Icon size={16} />
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribe, getCollapsed, () => false);

  // Ctrl/⌘ + \ toggles the sidebar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        setCollapsed(!getCollapsed());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <aside
        data-collapsed={collapsed || undefined}
        className={cn(
          "sticky top-0 hidden h-dvh flex-none overflow-hidden border-r border-line bg-canvas transition-[width] duration-200 ease-out lg:block",
          collapsed ? "w-[56px]" : "w-[248px]",
        )}
      >
        {collapsed ? (
          <Rail onExpand={() => setCollapsed(false)} />
        ) : (
          <div className="h-full w-[248px]">
            <NavContent onCollapse={() => setCollapsed(true)} />
          </div>
        )}
      </aside>

      <div className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-line bg-canvas/90 px-4 backdrop-blur lg:hidden">
        <Logo />
        <button
          type="button"
          aria-label="Open navigation"
          onClick={() => setOpen(true)}
          className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-surface-2"
        >
          <Menu size={17} />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-[272px] max-w-[85vw] border-r border-line bg-canvas shadow-lg">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setOpen(false)}
              className="absolute top-3 right-3 grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-surface-2"
            >
              <X size={16} />
            </button>
            <NavContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
