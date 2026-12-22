"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Activity, Bot, ChevronDown, Database, LayoutGrid, Menu, PanelLeftClose, PanelLeftOpen, Play, Search, ShieldCheck, X } from "lucide-react";
import { LAYER_COLOR, childrenOf, layerSections, topLevel } from "@/registry/navigation";
import { CommandPalette, openCommandPalette } from "@/components/shell/command-palette";
import { cn } from "@/lib/cn";
import { WipTag } from "@/components/shell/wip-tag";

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
      <rect x="1" y="1" width="20" height="20" rx="6" fill="#6b82f7" />
      <path d="M7 15.5V6.5h8" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M7 11h5.5" stroke="#dfe5ff" strokeWidth="1.8" strokeLinecap="round" />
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


function NavLink({ href, active, onNavigate, children, className }: { href: string; active: boolean; onNavigate?: () => void; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-8 items-center justify-between rounded-md px-2.5 text-[13px] transition-colors",
        active ? "bg-surface-3 font-medium text-ink" : "text-muted hover:bg-surface-2 hover:text-ink",
        className,
      )}
    >
      {active && <span aria-hidden className="absolute top-1.5 bottom-1.5 -left-3 w-[2px] rounded-full bg-accent" />}
      {children}
    </Link>
  );
}

function NavContent({ onNavigate, onCollapse }: { onNavigate?: () => void; onCollapse?: () => void }) {
  const pathname = usePathname();
  const [closed, setClosed] = useState<Record<string, boolean>>({});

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
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openCommandPalette();
          }}
          data-open-palette
          className="flex h-8 w-full items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-[13px] text-subtle transition-colors hover:border-line-strong hover:text-muted"
        >
          <Search size={13} />
          <span className="flex-1 text-left">Find anything</span>
          <kbd className="rounded border border-line px-1 font-sans text-[10.5px]">⌘K</kbd>
        </button>
      </div>
      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-6" aria-label="Library">
        <ul className="mt-2 flex flex-col gap-px">
          <li>
            <NavLink href="/" active={pathname === "/"} onNavigate={onNavigate}>
              <span className="flex items-center gap-2.5"><LayoutGrid size={14} className="text-subtle" />Overview</span>
            </NavLink>
          </li>
          <li>
            <NavLink href="/previews" active={pathname.startsWith("/previews")} onNavigate={onNavigate}>
              <span className="flex items-center gap-2.5"><Play size={14} className="text-subtle" />Previews</span>
            </NavLink>
          </li>
        </ul>
        {layerSections().map((section) => {
          const isClosed = closed[section.base];
          return (
            <div key={section.title} className="mt-5" data-nav-level={section.base.slice(1)}>
              <div className="mb-1 flex items-center justify-between pr-1">
                <Link
                  href={section.base}
                  onClick={onNavigate}
                  aria-current={pathname === section.base ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.06em] uppercase transition-colors hover:text-ink",
                    pathname === section.base ? "text-ink" : "text-subtle",
                  )}
                >
                  <span className="h-1.5 w-1.5 flex-none rounded-full" style={{ background: LAYER_COLOR[section.base] }} aria-hidden />
                  {section.title}
                </Link>
                <button
                  type="button"
                  aria-label={`${isClosed ? "Show" : "Hide"} ${section.title.toLowerCase()}`}
                  aria-expanded={!isClosed}
                  onClick={() => setClosed((c) => ({ ...c, [section.base]: !c[section.base] }))}
                  className="grid h-5 w-5 place-items-center rounded text-faint hover:bg-surface-2 hover:text-muted"
                >
                  <ChevronDown size={12} className={cn("transition-transform", isClosed && "-rotate-90")} />
                </button>
              </div>
              {!isClosed && (
                <ul className="flex flex-col gap-px">
                  {topLevel(section).map((item) => {
                    const href = `${section.base}/${item.slug}`;
                    const kids = childrenOf(section, item.slug);
                    return (
                      <li key={item.slug}>
                        <NavLink href={href} active={pathname === href} onNavigate={onNavigate}>
                          <span className={cn("truncate", item.status === "planned" && "text-faint group-hover:text-muted")}>{item.title}</span>
                          {item.status === "planned" ? (
                            <span className="rounded px-1.5 text-[10.5px] font-medium text-faint">Soon</span>
                          ) : kids.length ? (
                            <span className="rounded px-1.5 font-mono text-[10.5px] text-subtle">{kids.length}</span>
                          ) : item.tag ? (
                            <WipTag>{item.tag}</WipTag>
                          ) : null}
                        </NavLink>
                        {kids.length > 0 && (
                          <ul data-nav-kit={item.slug} className="mt-px mb-1 ml-3.5 flex flex-col gap-px border-l border-line pl-2">
                            {kids.map((kid) => {
                              const kidHref = `${section.base}/${kid.slug}`;
                              return (
                                <li key={kid.slug}>
                                  <NavLink href={kidHref} active={pathname === kidHref} onNavigate={onNavigate} className="h-7 text-[12.5px]">
                                    <span className="truncate">{kid.title}</span>
                                  </NavLink>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
      <div className="flex-none border-t border-line px-4 py-3 text-[11.5px] text-subtle">v0.3 · AI screen library</div>
    </div>
  );
}

function Rail({ onExpand }: { onExpand: () => void }) {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Overview", icon: LayoutGrid, active: pathname === "/" },
    { href: "/previews", label: "Previews", icon: Play, active: pathname.startsWith("/previews") },
    { href: "/data", label: "Data for AI", icon: Database, active: pathname.startsWith("/data") },
    { href: "/private-ai", label: "Private AI and deployment", icon: ShieldCheck, active: pathname.startsWith("/private-ai") },
    { href: "/evals", label: "Testing and monitoring", icon: Activity, active: pathname.startsWith("/evals") },
    { href: "/agents", label: "Agents and decisions", icon: Bot, active: pathname.startsWith("/agents") },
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
        <button
          type="button"
          aria-label="Find anything"
          title="Find anything (⌘K)"
          onClick={openCommandPalette}
          className="mb-2 grid h-9 w-9 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <Search size={16} />
        </button>
        {items.map(({ href, label, icon: Icon, active }) => (
          <Link
            key={href}
            href={href}
            aria-label={label}
            title={label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "grid h-9 w-9 place-items-center rounded-md transition-colors",
              active ? "bg-surface-3 text-ink" : "text-muted hover:bg-surface-2 hover:text-ink",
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
      <CommandPalette />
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
          <div className="absolute inset-0 bg-canvas/70 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden />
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
