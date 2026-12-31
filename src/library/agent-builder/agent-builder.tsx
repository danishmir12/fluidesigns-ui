"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { DropdownMenu, Switch } from "radix-ui";
import { Check, ChevronDown, GripVertical, Plus } from "lucide-react";
import type { AgentBuilderProps, AgentBuilderSize, AgentBuilderTokens, AgentBuilderVariant, AgentPlan, AgentStep, AgentTool } from "./types";
import "./agent-builder.css";

export const AGENT_BUILDER_BASE_TOKENS: AgentBuilderTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 48,
  panelRadius: 7,
  settingsWidth: 46,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  attentionColor: "#a94a14",
  problemColor: "#c8321f",
};

export const AGENT_BUILDER_SIZES: Record<AgentBuilderSize, Partial<AgentBuilderTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 42 },
  md: { padding: 18, fontSize: 13, rowHeight: 48 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 56 },
};

export const AGENT_BUILDER_VARIANTS: Record<AgentBuilderVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "The steps, and the settings of the picked one" },
  steps: { label: "Steps only", description: "What the agent does, only to read" },
};

export function resolveAgentBuilderTokens(size: AgentBuilderSize = "md", overrides?: Partial<AgentBuilderTokens>): AgentBuilderTokens {
  return { ...AGENT_BUILDER_BASE_TOKENS, ...AGENT_BUILDER_SIZES[size], ...overrides };
}

export function agentBuilderTokensToStyle(t: Partial<AgentBuilderTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdab-radius": px(t.radius),
    "--fdab-pad": px(t.padding),
    "--fdab-font": px(t.fontSize),
    "--fdab-row": px(t.rowHeight),
    "--fdab-panel": px(t.panelRadius),
    "--fdab-side": t.settingsWidth === undefined ? undefined : `${t.settingsWidth}%`,
    "--fdab-bg": t.background,
    "--fdab-border": t.borderColor,
    "--fdab-text": t.textColor,
    "--fdab-muted": t.mutedColor,
    "--fdab-primary": t.primaryColor,
    "--fdab-on-primary": t.primaryTextColor,
    "--fdab-attention": t.attentionColor,
    "--fdab-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const TRIGGER = "trigger";
const sameStep = (a: AgentStep, b: AgentStep) => a.text === b.text && a.tool === b.tool && (a.onlyIf ?? "") === (b.onlyIf ?? "") && Boolean(a.asksFirst) === Boolean(b.asksFirst);
/** How many things differ from what is live: steps that are new, gone or changed, a new order, another start. */
function changesOf(live: AgentPlan, draft: AgentPlan) {
  const was = new Map(live.steps.map((s) => [s.id, s]));
  const is = new Set(draft.steps.map((s) => s.id));
  const edited = draft.steps.filter((s) => !was.has(s.id) || !sameStep(was.get(s.id)!, s)).length;
  const gone = live.steps.filter((s) => !is.has(s.id)).length;
  const order = (p: AgentPlan, other: (id: string) => boolean) => p.steps.filter((s) => other(s.id)).map((s) => s.id).join();
  const moved = order(live, (id) => is.has(id)) !== order(draft, (id) => was.has(id));
  return edited + gone + (moved ? 1 : 0) + (live.trigger !== draft.trigger ? 1 : 0);
}
/** What still has to be filled in. */
const missing = (s: AgentStep) => (!s.text.trim() ? "Say what it does" : !s.tool ? "Pick what it uses" : null);

function Logo({ tool }: { tool?: AgentTool }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (tool?.logoUrl) return <img className="fdab-logo" src={tool.logoUrl} alt="" />;
  return (
    <i className="fdab-logo" aria-hidden>
      {tool?.name.slice(0, 1) ?? "?"}
    </i>
  );
}

/** A field that holds one of a few values. */
function Field({ label, value, placeholder, icon, options, onChange }: { label: string; value: string | null; placeholder?: string; icon?: ReactNode; options: { value: string; label: string; icon?: ReactNode }[]; onChange: (value: string) => void }) {
  const chosen = options.find((o) => o.value === value);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="fdab-field" aria-label={`${label}: ${chosen?.label ?? placeholder}`}>
        {chosen && icon}
        <span data-quiet={!chosen || undefined}>{chosen?.label ?? placeholder}</span>
        <ChevronDown aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content className="fdab-menu" align="start" sideOffset={4} collisionPadding={8}>
        <DropdownMenu.RadioGroup value={value ?? ""} onValueChange={onChange}>
          {options.map((o) => (
            <DropdownMenu.RadioItem key={o.value} value={o.value}>
              {o.icon}
              <span>{o.label}</span>
              <DropdownMenu.ItemIndicator>
                <Check aria-hidden />
              </DropdownMenu.ItemIndicator>
            </DropdownMenu.RadioItem>
          ))}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

export function AgentBuilder({
  name,
  plan,
  defaultDraft,
  tools,
  triggers,
  onPublish,
  onTry,
  onStopTrying,
  trial = {},
  onDraftChange,
  defaultPicked = TRIGGER,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AgentBuilderProps) {
  const uid = useId();
  /** The changed plan, or null while it is the same as the live one. */
  const [own, setOwn] = useState<AgentPlan | null>(defaultDraft ?? null);
  const [picked, setPicked] = useState(defaultPicked);
  /** The step that is being dragged. */
  const [held, setHeld] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const words = useRef<HTMLTextAreaElement>(null);
  const made = useRef(0);
  /** A new step gets the focus in its words, a moved one on its handle. */
  const focus = useRef<string | null>(null);

  const full = variant === "full";
  const ready = status === "ready";
  const draft = own ?? plan;
  const changes = changesOf(plan, draft);
  const unfinished = draft.steps.filter(missing).length;
  const trying = draft.steps.some((s) => trial[s.id]?.status === "running");
  const at = draft.steps.findIndex((s) => s.id === picked);
  const step = draft.steps[at];
  const trigger = triggers.find((t) => t.id === draft.trigger);
  const toolOf = (s: AgentStep) => tools.find((t) => t.id === s.tool);

  useEffect(() => {
    if (!focus.current) return;
    if (focus.current === "words") words.current?.focus({ preventScroll: true });
    else list.current?.querySelector<HTMLElement>(`[data-step="${focus.current}"] .fdab-grip`)?.focus();
    focus.current = null;
  });

  const change = (next: AgentPlan) => {
    setOwn(next);
    onDraftChange?.(next);
  };
  const edit = (id: string, patch: Partial<AgentStep>) => change({ ...draft, steps: draft.steps.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const add = (index: number) => {
    let id: string;
    do id = `step_new_${++made.current}`;
    while (draft.steps.some((s) => s.id === id));
    change({ ...draft, steps: [...draft.steps.slice(0, index), { id, text: "", tool: null }, ...draft.steps.slice(index)] });
    setPicked(id);
    focus.current = "words";
  };
  const remove = (id: string) => {
    const i = draft.steps.findIndex((s) => s.id === id);
    const steps = draft.steps.filter((s) => s.id !== id);
    change({ ...draft, steps });
    setPicked(steps[Math.min(i, steps.length - 1)]?.id ?? TRIGGER);
  };
  const move = (id: string, to: number) => {
    const steps = draft.steps.filter((s) => s.id !== id);
    steps.splice(to, 0, draft.steps.find((s) => s.id === id)!);
    if (steps.some((s, i) => s !== draft.steps[i])) change({ ...draft, steps });
  };

  /** While it is dragged, a step changes places with the one whose middle it passes. */
  const drag = (e: PointerEvent<HTMLElement>, id: string) => {
    if (e.button) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    setHeld(id);
    setPicked(id);
  };
  const dragOver = (e: PointerEvent<HTMLElement>, id: string) => {
    if (held !== id) return;
    const rows = [...list.current!.querySelectorAll<HTMLElement>("[data-step]")];
    const others = rows.filter((r) => r.dataset.step !== id);
    move(id, others.filter((r) => { const b = r.getBoundingClientRect(); return b.top + b.height / 2 < e.clientY; }).length);
  };
  const gripKey = (e: KeyboardEvent<HTMLElement>, id: string, i: number) => {
    const by = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    if (!by) return;
    e.preventDefault();
    if (i + by < 0 || i + by >= draft.steps.length) return;
    move(id, i + by);
    focus.current = id;
  };

  const rowOf = (s: AgentStep, i: number) => {
    const did = trial[s.id];
    const lacks = full ? missing(s) : null;
    const text = (
      <>
        <span className="fdab-words" data-quiet={!s.text.trim() || undefined}>
          {s.text.trim() || "New step"}
        </span>
        {(s.onlyIf?.trim() || s.asksFirst) && <span className="fdab-when">{[s.onlyIf?.trim() && `Only if ${s.onlyIf.trim()}`, s.asksFirst && "Asks someone first"].filter(Boolean).join(". ")}</span>}
        {lacks && <span data-problem>{lacks}</span>}
        {did && !lacks && (
          <span className="fdab-did" data-problem={did.status === "error" || undefined} data-status={did.status}>
            {did.text}
          </span>
        )}
      </>
    );
    return (
      <li key={s.id} data-step={s.id} data-picked={(full && picked === s.id) || undefined} data-held={held === s.id || undefined}>
        <span className="fdab-count" aria-hidden>
          {i + 1}
        </span>
        {full ? (
          <button type="button" className="fdab-step" aria-pressed={picked === s.id} onClick={() => setPicked(s.id)}>
            {text}
          </button>
        ) : (
          <div className="fdab-step">{text}</div>
        )}
        <span className="fdab-uses" title={toolOf(s)?.name}>
          {s.tool && <Logo tool={toolOf(s)} />}
          <span>{toolOf(s)?.name}</span>
        </span>
        {full && (
          <>
            <button
              type="button"
              className="fdab-grip"
              aria-label={`Move step ${i + 1}. Use the arrow keys`}
              title="Drag to move"
              onPointerDown={(e) => drag(e, s.id)}
              onPointerMove={(e) => dragOver(e, s.id)}
              onLostPointerCapture={() => setHeld(null)}
              onKeyDown={(e) => gripKey(e, s.id, i)}
            >
              <GripVertical aria-hidden />
            </button>
            <button type="button" className="fdab-between" aria-label={`Add a step before step ${i + 1}`} title="Add a step here" onClick={() => add(i)}>
              <Plus aria-hidden />
            </button>
          </>
        )}
      </li>
    );
  };

  const settings = step ? (
    <>
      <header>
        <h4>Step {at + 1}</h4>
        <button type="button" className="fdab-btn" data-kind="link" onClick={() => remove(step.id)}>
          Remove step
        </button>
      </header>
      <div className="fdab-panel fdab-write">
        <header>
          <h4 id={`${uid}-what`}>What it does</h4>
        </header>
        <textarea ref={words} key={step.id} rows={3} value={step.text} placeholder="Say it the way you would to a new colleague" aria-labelledby={`${uid}-what`} onChange={(e) => edit(step.id, { text: e.target.value })} />
      </div>
      <div className="fdab-panel fdab-rows">
        <div>
          <span>Uses</span>
          <Field label="Uses" value={step.tool} placeholder="Pick one" icon={<Logo tool={toolOf(step)} />} options={tools.map((t) => ({ value: t.id, label: t.name, icon: <Logo tool={t} /> }))} onChange={(tool) => edit(step.id, { tool })} />
        </div>
        <label>
          <span>Only if</span>
          <input value={step.onlyIf ?? ""} placeholder="Always" onChange={(e) => edit(step.id, { onlyIf: e.target.value })} />
        </label>
        <label>
          <span>Ask someone first</span>
          <Switch.Root className="fdab-switch" checked={Boolean(step.asksFirst)} onCheckedChange={(asksFirst) => edit(step.id, { asksFirst })}>
            <Switch.Thumb />
          </Switch.Root>
        </label>
      </div>
      <p data-quiet>{step.asksFirst ? "It shows what it is about to do, and waits for a yes." : "It does this by itself."}</p>
    </>
  ) : (
    <>
      <header>
        <h4>Start</h4>
      </header>
      <div className="fdab-panel fdab-rows">
        <div>
          <span>Starts when</span>
          <Field label="Starts when" value={draft.trigger} placeholder="Pick one" options={triggers.map((t) => ({ value: t.id, label: t.label }))} onChange={(id) => change({ ...draft, trigger: id })} />
        </div>
      </div>
      <p data-quiet>Every time this happens, the agent goes through the steps from the top.</p>
    </>
  );

  return (
    <section
      className={className ? `fdab ${className}` : "fdab"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={agentBuilderTokensToStyle(resolveAgentBuilderTokens(size, tokens))}
      aria-label={name}
      aria-busy={status === "loading" || undefined}
    >
      {status === "error" ? (
        <div className="fdab-message" role="alert">
          <p>
            <strong>This agent didn’t load</strong>
            It keeps working in the meantime. Check your connection and try again.
          </p>
          {onReload && (
            <button type="button" className="fdab-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
        </div>
      ) : (
        <>
          <header className="fdab-head">
            <p>
              {ready ? (
                <>
                  <strong>{name}</strong>
                  <span aria-live="polite">{!full ? `${draft.steps.length} steps` : unfinished ? `${unfinished === 1 ? "1 step isn’t" : `${unfinished} steps aren’t`} finished` : changes ? `${changes === 1 ? "1 change" : `${changes} changes`} not live yet` : plan.steps.length ? "Live as you see it" : "Nothing to do yet"}</span>
                </>
              ) : (
                <span className="fdab-title-wait" />
              )}
            </p>
            {full && changes > 0 && (
              <button
                type="button"
                className="fdab-btn"
                data-kind="link"
                onClick={() => {
                  setOwn(null);
                  onDraftChange?.(plan);
                  if (picked !== TRIGGER && !plan.steps.some((s) => s.id === picked)) setPicked(plan.steps[0]?.id ?? TRIGGER);
                }}
              >
                Undo changes
              </button>
            )}
            {full && onTry && (
              <button type="button" className="fdab-btn" disabled={!ready || !draft.steps.length || unfinished > 0 || (trying && !onStopTrying)} onClick={() => (trying ? onStopTrying?.() : onTry(draft))}>
                {trying && onStopTrying ? "Stop" : "Try it"}
              </button>
            )}
            {full && (
              <button
                type="button"
                className="fdab-btn"
                data-kind="primary"
                disabled={!ready || !changes || !draft.steps.length || unfinished > 0}
                onClick={() => {
                  onPublish(draft);
                  setOwn(null);
                }}
              >
                Publish
              </button>
            )}
          </header>

          {ready ? (
            <div className="fdab-body">
              <div className="fdab-plan">
                <div className="fdab-cols" aria-hidden>
                  <span>What it does</span>
                  <span>Uses</span>
                </div>
                <div className="fdab-start" data-picked={(full && !step) || undefined}>
                  {full ? (
                    <button type="button" className="fdab-step" aria-pressed={!step} onClick={() => setPicked(TRIGGER)}>
                      <span className="fdab-words">Starts when {trigger?.label ?? "…"}</span>
                    </button>
                  ) : (
                    <div className="fdab-step">
                      <span className="fdab-words">Starts when {trigger?.label ?? "…"}</span>
                    </div>
                  )}
                </div>
                <ol ref={list} data-moving={held !== null || undefined}>
                  {draft.steps.map(rowOf)}
                </ol>
                {full && (
                  <div className="fdab-more">
                    <button type="button" className="fdab-btn" data-kind="link" onClick={() => add(draft.steps.length)}>
                      <Plus aria-hidden />
                      Add step
                    </button>
                  </div>
                )}
              </div>
              {full && (
                <div className="fdab-side" role="group" aria-label={step ? `Settings of step ${at + 1}` : "When it starts"}>
                  {settings}
                </div>
              )}
            </div>
          ) : (
            <div className="fdab-wait">
              {[0, 1, 2, 3].map((i) => (
                <span key={i}>
                  <i />
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
