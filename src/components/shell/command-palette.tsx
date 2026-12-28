"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { CornerDownLeft, Search } from "lucide-react";
import { hrefFor, layerSections } from "@/registry/navigation";
import { cn } from "@/lib/cn";

type Entry = { href: string; title: string; group: string; summary?: string; keywords: string };

function entries(): Entry[] {
  const out: Entry[] = [
    { href: "/", title: "Home", group: "Go to", keywords: "overview start" },
    { href: "/components", title: "Components", group: "Go to", keywords: "library all" },
    { href: "/screens", title: "Screens", group: "Go to", keywords: "examples kits" },
    { href: "/previews", title: "Previews", group: "Go to", keywords: "demos motion clips" },
  ];
  for (const s of layerSections()) out.push({ href: s.base, title: s.title, group: "Go to", keywords: `layer ${s.description}` });
  // Screens first, then components, so each group has one heading.
  for (const screens of [true, false]) for (const s of layerSections()) {
    for (const i of s.items.filter((x) => !x.parent === screens))
      out.push({ href: hrefFor(i.slug)!, title: i.title, group: i.parent ? "Components" : "Screens", summary: i.summary, keywords: `${i.slug} ${s.title} ${i.summary}` });
  }
  return out;
}

/* Open state is shared so the sidebar button, the rail and ⌘K all drive one palette. */
const listeners = new Set<(open: boolean) => void>();
export function openCommandPalette() {
  listeners.forEach((l) => l(true));
}

/** ⌘K / Ctrl+K: jump to any layer or screen from anywhere. */
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const all = useMemo(() => entries(), []);

  useEffect(() => {
    const l = (v: boolean) => setOpen(v);
    listeners.add(l);
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      listeners.delete(l);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const query = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!query) return all;
    return all
      .map((e) => {
        const t = e.title.toLowerCase();
        const score = t.startsWith(query) ? 3 : t.includes(query) ? 2 : `${e.group} ${e.keywords}`.toLowerCase().includes(query) ? 1 : 0;
        return { e, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.e);
  }, [all, query]);

  // Prefetch the highlighted destination so Enter feels instant.
  const highlighted = results[Math.min(active, results.length - 1)];
  useEffect(() => {
    if (open && highlighted) router.prefetch(highlighted.href);
  }, [open, highlighted, router]);

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (e?: Entry) => {
    if (!e) return;
    setOpen(false);
    router.push(e.href);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          setQ("");
          setActive(0);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fd-fade fixed inset-0 z-[60] bg-ink/20" />
        <Dialog.Content
          data-command-palette
          aria-describedby={undefined}
          className="fd-pop fixed top-[14vh] left-1/2 z-[61] flex max-h-[min(560px,72vh)] w-[min(620px,calc(100vw-24px))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl bg-surface shadow-overlay"
        >
          <Dialog.Title className="sr-only">Go to a component or page</Dialog.Title>
          <label className="flex h-13 flex-none items-center gap-3 border-b border-line px-4">
            <Search size={16} className="text-subtle" aria-hidden />
            <input
              autoFocus
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((a) => Math.min(results.length - 1, a + 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(0, a - 1));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  go(highlighted);
                }
              }}
              placeholder="Jump to a screen or component…"
              aria-label="Search the library"
              role="combobox"
              aria-expanded
              aria-controls="fd-palette-list"
              aria-activedescendant={highlighted ? `fd-pal-${highlighted.href}` : undefined}
              className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-subtle"
            />
            <kbd className="rounded-md border border-line px-1.5 py-0.5 font-sans text-[11px] text-subtle">Esc</kbd>
          </label>
          <div ref={listRef} id="fd-palette-list" role="listbox" className="scrollbar-thin flex-1 overflow-y-auto p-2">
            {results.length === 0 && <div className="px-3 py-10 text-center text-[13px] text-subtle">Nothing matches “{q}”.</div>}
            {results.map((e, i) => {
              const header = i === 0 || results[i - 1].group !== e.group ? e.group : null;
              const isActive = i === active;
              return (
                <div key={e.href}>
                  {header && <div className="px-3 pt-3 pb-1.5 text-[12px] text-subtle">{header}</div>}
                  <div
                    id={`fd-pal-${e.href}`}
                    role="option"
                    aria-selected={isActive}
                    data-active={isActive}
                    onMouseMove={() => setActive(i)}
                    onClick={() => go(e)}
                    className={cn(
                      "flex h-9 cursor-pointer items-center gap-3 rounded-lg px-3 text-[13.5px] transition-colors",
                      isActive ? "bg-surface-2 text-ink" : "text-ink-2",
                    )}
                  >
                    <span className="flex-none font-medium">{e.title}</span>
                    {e.summary && <span className="min-w-0 truncate text-[12.5px] text-subtle">{e.summary}</span>}
                    {isActive && <CornerDownLeft size={13} className="ml-auto flex-none text-subtle" aria-hidden />}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-none items-center gap-4 border-t border-line px-4 py-2.5 text-[11.5px] text-subtle">
            <span><kbd className="font-sans">↑ ↓</kbd> to move</span>
            <span><kbd className="font-sans">↵</kbd> to open</span>
            <span className="ml-auto">
              <kbd className="font-sans">⌘K</kbd> anywhere
            </span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
