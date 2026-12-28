"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { AppWindow, ChevronDown, LayoutGrid, Menu, Palette, PanelLeft, Play, Search, X, type LucideIcon } from "lucide-react";
import { NAVIGATION, allComponents, allScreens, hrefFor } from "@/registry/navigation";
import { CommandPalette, openCommandPalette } from "@/components/shell/command-palette";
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
    <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden className="flex-none">
      <rect x="1" y="1" width="20" height="20" rx="6" fill="#0d0d0e" />
      <path d="M7 15.5V6.5h8M7 11h5.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-md outline-offset-4">
      <LogoMark />
      <span className="text-[14px] font-medium tracking-[-0.01em]">
        Fluidesigns <span className="font-normal text-subtle">UI</span>
      </span>
    </Link>
  );
}

const SHORTCUT_HINT = "Ctrl/⌘ + \\";

const row = "group flex h-[30px] items-center rounded-lg text-[13px] transition-colors";

function NavLink({ href, active, icon: Icon, onNavigate, children }: { href: string; active: boolean; icon?: LucideIcon; onNavigate?: () => void; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        row,
        Icon ? "gap-2.5 px-2.5 font-medium text-ink" : "pr-2.5 pl-[34px]",
        active ? "bg-surface-3 text-ink" : cn("hover:bg-surface-3/60", !Icon && "text-muted hover:text-ink"),
      )}
    >
      {Icon && <Icon size={15} strokeWidth={1.75} className="flex-none text-subtle" />}
      <span className="truncate">{children}</span>
    </Link>
  );
}

/** A heading that links to its index and folds the list under it. */
function NavGroup({ id, title, count, href, icon: Icon, items, defaultOpen, onNavigate }: { id: string; title: string; count?: number; href?: string; icon: LucideIcon; items: { href: string; title: string }[]; defaultOpen: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const listId = `${useId()}-${id}`;
  const here = items.some((i) => i.href === pathname);
  const [open, setOpen] = useState(defaultOpen || here);
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (here) setOpen(true);
  }
  const label = (
    <>
      <Icon size={15} strokeWidth={1.75} className="flex-none text-subtle" />
      <span>{title}</span>
      {count !== undefined && <span className="-ml-1 font-normal text-subtle tabular-nums">{count}</span>}
    </>
  );
  return (
    <div data-nav-group={id}>
      <div className={cn(row, "relative font-medium text-ink", href && pathname === href ? "bg-surface-3" : "hover:bg-surface-3/60")}>
        {href ? (
          <Link href={href} onClick={onNavigate} aria-current={pathname === href ? "page" : undefined} className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5">
            {label}
          </Link>
        ) : (
          <button type="button" onClick={() => setOpen(!open)} tabIndex={-1} aria-hidden className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 text-left">
            {label}
          </button>
        )}
        <button
          type="button"
          data-nav-toggle={id}
          aria-label={`${title} list`}
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
          className="mr-1 grid h-6 w-6 flex-none place-items-center rounded-md text-subtle transition-colors hover:text-ink"
        >
          <ChevronDown size={13} className={cn("transition-transform", !open && "-rotate-90")} />
        </button>
      </div>
      <ul id={listId} hidden={!open} data-nav-list={id} className="mt-0.5 mb-3">
        {items.map((i) => (
          <li key={i.href}>
            <NavLink href={i.href} active={pathname === i.href} onNavigate={onNavigate}>
              {i.title}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Alphabetical, so a name is easy to find in a long list. */
const byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title);
const SCREENS = allScreens().map(({ item }) => ({ href: hrefFor(item.slug)!, title: item.title })).sort(byTitle);
const COMPONENT_LINKS = allComponents().map(({ item }) => ({ href: hrefFor(item.slug)!, title: item.title })).sort(byTitle);
const FOUNDATIONS = NAVIGATION.find((s) => s.base === "/foundations")!.items.map((i) => ({ href: `/foundations/${i.slug}`, title: i.title }));

function NavContent({ onNavigate, onCollapse }: { onNavigate?: () => void; onCollapse?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[54px] flex-none items-center justify-between pr-2.5 pl-4">
        <Logo />
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse sidebar"
            title={`Collapse sidebar (${SHORTCUT_HINT})`}
            className="grid h-7 w-7 place-items-center rounded-lg text-subtle hover:bg-surface-3 hover:text-ink"
          >
            <PanelLeft size={15} strokeWidth={1.75} />
          </button>
        )}
      </div>
      <div className="px-2.5 pb-3">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openCommandPalette();
          }}
          data-open-palette
          className="flex h-[33px] w-full items-center gap-2.5 rounded-[10px] bg-surface px-2.5 text-[13px] text-subtle shadow-sm transition-colors hover:text-ink"
        >
          <Search size={14} />
          <span className="flex-1 text-left">Search</span>
          <kbd className="rounded bg-surface-2 px-1.5 font-sans text-[11px] leading-[18px]">⌘K</kbd>
        </button>
      </div>
      <nav className="scrollbar-thin flex-1 overflow-y-auto px-2.5 pb-8" aria-label="Library">
        <NavLink href="/previews" icon={Play} active={pathname.startsWith("/previews")} onNavigate={onNavigate}>
          Previews
        </NavLink>
        <NavGroup id="foundations" title="Design system" icon={Palette} items={FOUNDATIONS} defaultOpen={false} onNavigate={onNavigate} />
        <div className="mt-6">
          <NavGroup id="screens" title="Screens" count={SCREENS.length} href="/screens" icon={AppWindow} items={SCREENS} defaultOpen={false} onNavigate={onNavigate} />
          <NavGroup id="components" title="Components" count={COMPONENT_LINKS.length} href="/components" icon={LayoutGrid} items={COMPONENT_LINKS} defaultOpen onNavigate={onNavigate} />
        </div>
      </nav>
    </div>
  );
}

function Rail({ onExpand }: { onExpand: () => void }) {
  const pathname = usePathname();
  const items = [
    { href: "/previews", label: "Previews", icon: Play, active: pathname.startsWith("/previews") },
    { href: "/screens", label: "Screens", icon: AppWindow, active: pathname.startsWith("/screens") },
    { href: "/components", label: "Components", icon: LayoutGrid, active: pathname.startsWith("/components") || pathname.startsWith("/category") },
  ];
  return (
    <div className="flex h-full flex-col items-center">
      <Link href="/" aria-label="Fluidesigns UI home" className="grid h-[54px] w-full flex-none place-items-center">
        <LogoMark />
      </Link>
      <button
        type="button"
        onClick={onExpand}
        aria-label="Expand sidebar"
        title={`Expand sidebar (${SHORTCUT_HINT})`}
        className="mb-3 grid h-8 w-8 place-items-center rounded-lg text-subtle hover:bg-surface-3 hover:text-ink"
      >
        <PanelLeft size={15} strokeWidth={1.75} />
      </button>
      <nav aria-label="Library" className="flex flex-col items-center gap-1">
        <button
          type="button"
          aria-label="Search"
          title="Search (⌘K)"
          onClick={openCommandPalette}
          className="mb-2 grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-ink"
        >
          <Search size={15} strokeWidth={1.75} />
        </button>
        {items.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={href}
            href={href}
            aria-label={label}
            title={label}
            aria-current={active ? "page" : undefined}
            className={cn("grid h-8 w-8 place-items-center rounded-lg transition-colors", active ? "bg-surface-3 text-ink" : "text-muted hover:bg-surface-3 hover:text-ink")}
          >
            <Icon size={15} strokeWidth={1.75} />
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const home = usePathname() === "/";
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

  // The home page has its own top bar and no sidebar (see SiteFrame).
  if (home) return <CommandPalette />;

  return (
    <>
      <CommandPalette />
      <aside
        data-collapsed={collapsed || undefined}
        className={cn(
          "sticky top-0 hidden h-dvh flex-none overflow-hidden bg-canvas transition-[width] duration-200 ease-out lg:block",
          collapsed ? "w-[56px]" : "w-[256px]",
        )}
      >
        {collapsed ? (
          <Rail onExpand={() => setCollapsed(false)} />
        ) : (
          <div className="h-full w-[256px]">
            <NavContent onCollapse={() => setCollapsed(true)} />
          </div>
        )}
      </aside>

      <div className="sticky top-0 z-30 flex h-12 items-center justify-between bg-canvas/95 px-4 backdrop-blur lg:hidden">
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
          <div className="absolute inset-0 bg-ink/20" onClick={() => setOpen(false)} aria-hidden />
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
