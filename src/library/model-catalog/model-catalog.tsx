"use client";

import { useId, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { DropdownMenu } from "radix-ui";
import { ArrowDown, ArrowUp, Check, ChevronDown, Search, X } from "lucide-react";
import type { CatalogModel, ModelCatalogProps, ModelCatalogSize, ModelCatalogTokens, ModelCatalogVariant, ModelSortKey } from "./types";
import "./model-catalog.css";

export const MODEL_CATALOG_BASE_TOKENS: ModelCatalogTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 48,
  panelRadius: 7,
  logoSize: 24,
  answerHeight: 96,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  problemColor: "#c8321f",
};

export const MODEL_CATALOG_SIZES: Record<ModelCatalogSize, Partial<ModelCatalogTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 42, logoSize: 22, answerHeight: 88 },
  md: { padding: 18, fontSize: 13, rowHeight: 48, logoSize: 24, answerHeight: 96 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 54, logoSize: 28, answerHeight: 112 },
};

export const MODEL_CATALOG_VARIANTS: Record<ModelCatalogVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "Every model, and the picked ones side by side" },
  catalog: { label: "Models only", description: "The list, to pick from" },
  playground: { label: "Playground only", description: "The picked ones, side by side" },
};

export function resolveModelCatalogTokens(size: ModelCatalogSize = "md", overrides?: Partial<ModelCatalogTokens>): ModelCatalogTokens {
  return { ...MODEL_CATALOG_BASE_TOKENS, ...MODEL_CATALOG_SIZES[size], ...overrides };
}

export function modelCatalogTokensToStyle(t: Partial<ModelCatalogTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdmc-radius": px(t.radius),
    "--fdmc-pad": px(t.padding),
    "--fdmc-font": px(t.fontSize),
    "--fdmc-row": px(t.rowHeight),
    "--fdmc-panel": px(t.panelRadius),
    "--fdmc-bg": t.background,
    "--fdmc-border": t.borderColor,
    "--fdmc-text": t.textColor,
    "--fdmc-muted": t.mutedColor,
    "--fdmc-primary": t.primaryColor,
    "--fdmc-on-primary": t.primaryTextColor,
    "--fdmc-logo": px(t.logoSize),
    "--fdmc-answer": px(t.answerHeight),
    "--fdmc-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Wider than their heading: a logo with a name, a button. */
const ROOM: Record<string, number> = { name: 170, action: 96 };

/* --------------------------------- Resizing -------------------------------- */

const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Follows the pointer from a press on a handle until it is let go. */
function follow(e: PointerEvent<HTMLElement>, along: "x" | "y", move: (by: number) => void, end?: () => void) {
  // A finger on the edge of a row is scrolling.
  if (e.button || (along === "y" && e.pointerType === "touch")) return;
  e.preventDefault();
  const el = e.currentTarget;
  const at = (ev: { clientX: number; clientY: number }) => (along === "x" ? ev.clientX : ev.clientY);
  const from = at(e);
  const on = (ev: globalThis.PointerEvent) => move(at(ev) - from);
  const off = () => {
    el.removeEventListener("pointermove", on);
    el.removeEventListener("lostpointercapture", off);
    delete el.dataset.held;
    end?.();
  };
  el.setPointerCapture(e.pointerId);
  el.dataset.held = "";
  el.addEventListener("pointermove", on);
  el.addEventListener("lostpointercapture", off);
}

/** The edge people drag. The same is done from the keyboard with Shift and the arrows, on the button beside it. */
function Edge({ along, onStart, onReset }: { along: "x" | "y"; onStart: (el: HTMLElement) => (by: number) => void; onReset: () => void }) {
  return <span className="fdmc-edge" data-along={along} aria-hidden onPointerDown={(e) => follow(e, along, onStart(e.currentTarget))} onDoubleClick={onReset} onClick={(e) => e.stopPropagation()} />;
}

/** The narrowest a column goes: the first four letters of its heading stay readable, and a short one stays whole. */
function leastOf(th: HTMLElement) {
  const text = th.querySelector("button > span")?.firstChild;
  if (!text) return 64;
  const long = text.textContent!.length > 5;
  const range = document.createRange();
  range.setStart(text, 0);
  range.setEnd(text, long ? 4 : text.textContent!.length);
  const { paddingLeft, paddingRight, fontSize } = getComputedStyle(th);
  // Beside the letters: the dots, the arrow and its gap.
  return Math.ceil(range.getBoundingClientRect().width + (long ? parseFloat(fontSize) : 0) + 17 + parseFloat(paddingLeft) + parseFloat(paddingRight));
}

/** Widths of a table that always fills its frame: what one column gains, the next one gives. In percent, so they keep when the frame changes. */
function shareWidths(el: HTMLElement, set: (w: Record<string, number>) => void) {
  const th = el.closest("th")!;
  const cells = [...th.parentElement!.children] as HTMLElement[];
  const from = cells.map((c) => c.getBoundingClientRect().width);
  const total = th.parentElement!.getBoundingClientRect().width;
  const i = cells.indexOf(th);
  if (i + 1 >= cells.length) return () => {};
  const least = [cells[i], cells[i + 1]].map((c) => Math.max(leastOf(c), ROOM[c.dataset.col!] ?? 0));
  return (by: number) => {
    const d = between(by, Math.min(0, least[0] - from[i]), Math.max(0, from[i + 1] - least[1]));
    set(Object.fromEntries(cells.map((c, n) => [c.dataset.col, ((from[n] + (n === i ? d : n === i + 1 ? -d : 0)) / total) * 100])));
  };
}

/** Column widths and row heights people chose. A double-click on an edge puts it back. */
function useSizes() {
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [heights, setHeights] = useState<Record<string, number>>({});
  const pull = (el: HTMLElement, id: string) => {
    const from = el.closest("tr")!.getBoundingClientRect().height;
    return (by: number) => setHeights((h) => ({ ...h, [id]: between(from + by, 34, 200) }));
  };
  return {
    widthOf: (col: string) => (widths[col] ? ({ "--w": `${widths[col]}%` } as CSSProperties) : undefined),
    heightOf: (id: string) => (heights[id] ? ({ "--fdmc-row": `${heights[id]}px` } as CSSProperties) : undefined),
    colEdge: <Edge along="x" onStart={(el) => shareWidths(el, setWidths)} onReset={() => setWidths({})} />,
    rowEdge: (id: string) => <Edge along="y" onStart={(el) => pull(el, id)} onReset={() => setHeights((h) => ({ ...h, [id]: 0 }))} />,
    onHeadKey: (e: KeyboardEvent<HTMLElement>) => {
      if (!e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      shareWidths(e.currentTarget, setWidths)(e.key === "ArrowRight" ? 16 : -16);
    },
    onRowKey: (e: KeyboardEvent<HTMLElement>, id: string) => {
      if (!e.shiftKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      e.preventDefault();
      pull(e.currentTarget, id)(e.key === "ArrowDown" ? 8 : -8);
    },
  };
}

function SearchField({ value, label, disabled, onChange }: { value: string; label: string; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <label className="fdmc-search">
      <Search aria-hidden />
      <input
        type="text"
        value={value}
        placeholder={label}
        aria-label={label}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange("")}>
          <X aria-hidden />
        </button>
      )}
    </label>
  );
}

type Option = { value: string; label: string; disabled?: boolean };

function Options({ value, options, onChange }: { value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <DropdownMenu.Content className="fdmc-menu" align="start" sideOffset={4} collisionPadding={8}>
      <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
        {options.map((o) => (
          <DropdownMenu.RadioItem key={o.value} value={o.value} disabled={o.disabled}>
            <span>{o.label}</span>
            <DropdownMenu.ItemIndicator>
              <Check aria-hidden />
            </DropdownMenu.ItemIndicator>
          </DropdownMenu.RadioItem>
        ))}
      </DropdownMenu.RadioGroup>
    </DropdownMenu.Content>
  );
}

type SortState<K> = { key: K; direction: "asc" | "desc" };
/** Words start from A, numbers and dates from the most. */
const nextSort = <K extends string>(s: SortState<K>, key: K, words: boolean): SortState<K> => (s.key === key ? { key, direction: s.direction === "asc" ? "desc" : "asc" } : { key, direction: words ? "asc" : "desc" });

const money = (n: number) => `$${n.toFixed(2)}`;
/** 200000 is written 200K, 1000000 is 1M. */
const tokensOf = (n: number) => (n >= 1e6 ? `${Math.round(n / 1e5) / 10}M` : `${Math.round(n / 1e3)}K`);

const COLUMNS: { key: ModelSortKey; label: string; about?: string }[] = [
  { key: "name", label: "Model" },
  { key: "good", label: "Good at" },
  { key: "context", label: "Reads", about: "The most tokens it can read at once" },
  { key: "input", label: "Price in", about: "Per million tokens it reads" },
  { key: "output", label: "Price out", about: "Per million tokens it writes" },
  { key: "speed", label: "Speed", about: "Tokens it writes in a second" },
];

function compare(a: CatalogModel, b: CatalogModel, key: ModelSortKey) {
  if (key === "name") return a.name.localeCompare(b.name, "en", { numeric: true });
  if (key === "good") return a.goodAt.localeCompare(b.goodAt, "en");
  return a[key] - b[key];
}

function Logo({ model }: { model: CatalogModel }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (model.logoUrl) return <img className="fdmc-logo" src={model.logoUrl} alt="" />;
  return (
    <i className="fdmc-logo" aria-hidden>
      {model.maker.slice(0, 1)}
    </i>
  );
}

/** A few words in the strip over the question, with a menu under them. */
function StripMenu({ text, label, value, options, onChange }: { text: string; label: string; value: string; options: Option[]; onChange: (v: string) => void }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="fdmc-pick" aria-label={label}>
        <span>{text}</span>
        <ChevronDown aria-hidden />
      </DropdownMenu.Trigger>
      <Options value={value} options={options} onChange={onChange} />
    </DropdownMenu.Root>
  );
}

export function ModelCatalog({
  models,
  picked,
  defaultPicked = [],
  onPickedChange,
  max = 3,
  defaultQuestion = "",
  examples = [],
  settings = [],
  answers = {},
  onRun,
  onStop,
  usedId = null,
  onUse,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: ModelCatalogProps) {
  const uid = useId();
  const [own, setOwn] = useState(defaultPicked);
  const [question, setQuestion] = useState(defaultQuestion);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState<ModelSortKey>>({ key: "name", direction: "asc" });
  const sizes = useSizes();

  const ready = status === "ready";
  const message = status === "error" ? "error" : ready && !models.length ? "empty" : null;
  const ids = (picked ?? own).filter((id) => models.some((m) => m.id === id));
  // In the order they were picked, so an answer never changes place.
  const asked = ids.map((id) => models.find((m) => m.id === id)!);
  const writing = asked.some((m) => answers[m.id]?.status === "writing");
  const values = Object.fromEntries(settings.map((s) => [s.id, chosen[s.id] ?? s.defaultValue ?? s.options[0]]));

  const set = (next: string[]) => {
    setOwn(next);
    onPickedChange?.(next);
  };
  const toggle = (id: string) => {
    if (ids.includes(id)) set(ids.filter((x) => x !== id));
    else if (ids.length < max) set([...ids, id]);
  };
  const canRun = ready && asked.length > 0 && question.trim() !== "";
  const run = () => {
    if (canRun && !writing) onRun?.({ question: question.trim(), models: asked, settings: values });
  };

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = models
    .filter((m) => words.every((w) => `${m.name} ${m.maker} ${m.goodAt}`.toLowerCase().includes(w)))
    .sort((a, b) => compare(a, b, sort.key) * (sort.direction === "asc" ? 1 : -1) || a.name.localeCompare(b.name, "en"));

  const plays = variant !== "catalog" && ready && !message && asked.length > 0;
  const lists = variant !== "playground";
  const count = models.length === 1 ? "1 model" : `${models.length} models`;

  const answerOf = (m: CatalogModel) => {
    const a = answers[m.id];
    const used = usedId === m.id;
    return (
      <article key={m.id} className="fdmc-panel fdmc-answer" aria-label={m.name} aria-busy={a?.status === "writing" || undefined}>
        <header>
          <Logo model={m} />
          <b title={`${m.name}, ${m.maker}`}>{m.name}</b>
          <button type="button" className="fdmc-icon" aria-label={`Take ${m.name} out`} title="Take out" onClick={() => toggle(m.id)}>
            <X aria-hidden />
          </button>
        </header>
        <p data-problem={a?.status === "error" || undefined} data-quiet={!a?.text || undefined} data-writing={a?.status === "writing" || undefined}>
          {a?.text || (a ? "Thinking" : "Not asked yet")}
        </p>
        <footer>
          <span>
            {a?.status === "done" && (
              <>
                {a.seconds !== undefined && <span>{a.seconds.toFixed(1)} seconds</span>}
                {a.cost !== undefined && <span>{money(a.cost * 1000)} per 1,000</span>}
              </>
            )}
          </span>
          {used ? (
            <span className="fdmc-used">
              <Check aria-hidden />
              In use
            </span>
          ) : (
            onUse && (
              <button type="button" className="fdmc-btn" disabled={a?.status !== "done"} onClick={() => onUse(m)}>
                Use this model
              </button>
            )
          )}
        </footer>
      </article>
    );
  };

  return (
    <section
      className={className ? `fdmc ${className}` : "fdmc"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={modelCatalogTokensToStyle(resolveModelCatalogTokens(size, tokens))}
      aria-label="Models"
      aria-busy={status === "loading" || undefined}
    >
      {!message && (
        <header className="fdmc-head">
          <p>{ready ? <strong>{lists ? (asked.length ? `${asked.length} of ${count} picked` : count) : asked.length === 1 ? "1 model" : `${asked.length} models side by side`}</strong> : <span className="fdmc-title-wait" />}{lists && ready && "Prices are per million tokens"}</p>
          {lists && <SearchField value={query} label="Search models" disabled={!ready} onChange={setQuery} />}
          {onRun && variant !== "catalog" && (
            <button type="button" className="fdmc-btn" data-kind="primary" disabled={!canRun || (writing && !onStop)} onClick={writing ? onStop : run}>
              {writing && onStop ? "Stop" : asked.length > 1 ? `Ask ${asked.length} models` : "Ask model"}
            </button>
          )}
        </header>
      )}

      {message && (
        <div className="fdmc-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? "The models didn’t load" : "No models yet"}</strong>
            {message === "error" ? "Check your connection and try again." : "Models your team may use show up here."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fdmc-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
        </div>
      )}

      {plays && (
        <div className="fdmc-play">
          <div className="fdmc-panel fdmc-question">
            <header>
              <h4 id={`${uid}-q`}>Question</h4>
              <div>
                {examples.length > 0 && (
                  <StripMenu text="Examples" label="Example questions" value={question} options={examples.map((x) => ({ value: x.text, label: x.name }))} onChange={setQuestion} />
                )}
                {settings.map((s) => (
                  <StripMenu key={s.id} text={`${s.label}: ${values[s.id]}`} label={`${s.label}: ${values[s.id]}`} value={values[s.id]} options={s.options.map((o) => ({ value: o, label: o }))} onChange={(v) => setChosen((c) => ({ ...c, [s.id]: v }))} />
                ))}
              </div>
            </header>
            <textarea
              value={question}
              rows={2}
              placeholder="Ask all of them the same thing"
              aria-labelledby={`${uid}-q`}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  run();
                }
              }}
            />
          </div>
          <div className="fdmc-answers" style={{ "--n": asked.length } as CSSProperties}>
            {asked.map(answerOf)}
          </div>
        </div>
      )}
      {variant === "playground" && ready && !message && !asked.length && (
        <div className="fdmc-play">
          <p data-quiet>Pick a model to ask it something.</p>
        </div>
      )}
      {!lists && status === "loading" && (
        <div className="fdmc-wait fdmc-play">
          <span />
        </div>
      )}

      {lists && !message && (
        <table className="fdmc-table">
          <thead>
            <tr>
              {COLUMNS.map((c) => {
                const on = sort.key === c.key;
                const Arrow = on && sort.direction === "desc" ? ArrowDown : ArrowUp;
                return (
                  <th key={c.key} scope="col" data-col={c.key} style={sizes.widthOf(c.key)} aria-sort={on ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                    <button type="button" data-on={on || undefined} disabled={!ready} title={c.about} onClick={() => setSort((s) => nextSort(s, c.key, c.key !== "speed" && c.key !== "context"))} onKeyDown={sizes.onHeadKey}>
                      <span>{c.label}</span>
                      <Arrow aria-hidden />
                    </button>
                    {sizes.colEdge}
                  </th>
                );
              })}
              <th scope="col" data-col="action" style={sizes.widthOf("action")}>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {status === "loading" &&
              [0, 1, 2, 3, 4, 5].map((i) => (
                <tr key={i} className="fdmc-wait">
                  <td colSpan={7}>
                    <span />
                  </td>
                </tr>
              ))}
            {ready &&
              shown.map((m) => {
                const on = ids.includes(m.id);
                const full = !on && ids.length >= max;
                return (
                  <tr
                    key={m.id}
                    className="fdmc-row"
                    data-model={m.id}
                    data-open={on || undefined}
                    data-full={full || undefined}
                    style={sizes.heightOf(m.id)}
                    onClick={(e) => {
                      if (!(e.target as HTMLElement).closest("button")) toggle(m.id);
                    }}
                  >
                    <td data-col="name">
                      <div>
                        <Logo model={m} />
                        <span className="fdmc-name">
                          <span title={`${m.name}, ${m.maker}`}>{m.name}</span>
                        </span>
                        {usedId === m.id && <span data-quiet>In use</span>}
                      </div>
                      {sizes.rowEdge(m.id)}
                    </td>
                    <td data-col="good">
                      <div data-quiet title={m.goodAt}>
                        {m.goodAt}
                      </div>
                    </td>
                    <td data-col="context">
                      <div>{tokensOf(m.context)}</div>
                    </td>
                    <td data-col="input">
                      <div>{money(m.input)}</div>
                    </td>
                    <td data-col="output">
                      <div>{money(m.output)}</div>
                    </td>
                    <td data-col="speed">
                      <div>{m.speed} a second</div>
                    </td>
                    <td data-col="action">
                      <button
                        type="button"
                        className="fdmc-btn"
                        aria-pressed={on}
                        aria-label={on ? `Take ${m.name} out` : `Try ${m.name}`}
                        disabled={full}
                        title={full ? `${max} at a time. Take one out first.` : undefined}
                        onClick={() => toggle(m.id)}
                        onKeyDown={(e) => sizes.onRowKey(e, m.id)}
                      >
                        {on ? "Take out" : "Try"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            {ready && !shown.length && (
              <tr className="fdmc-none">
                <td colSpan={7}>
                  <p>Nothing matches “{query.trim()}”.</p>
                  <button type="button" className="fdmc-btn" data-kind="link" onClick={() => setQuery("")}>
                    Show all models
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      <span className="fdmc-hidden" role="status">
        {ready && words.length > 0 ? `${shown.length} ${shown.length === 1 ? "model" : "models"}` : ""}
      </span>
    </section>
  );
}
