"use client";

import { useId, useState, type CSSProperties } from "react";
import { DropdownMenu } from "radix-ui";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import type { PlaygroundModel, ModelPlaygroundProps, ModelPlaygroundSize, ModelPlaygroundTokens, ModelPlaygroundVariant } from "./types";
import "./model-playground.css";

export const MODEL_PLAYGROUND_BASE_TOKENS: ModelPlaygroundTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  panelRadius: 7,
  logoSize: 18,
  answerHeight: 96,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  problemColor: "#c8321f",
};

export const MODEL_PLAYGROUND_SIZES: Record<ModelPlaygroundSize, Partial<ModelPlaygroundTokens>> = {
  sm: { padding: 14, fontSize: 12, answerHeight: 88 },
  md: { padding: 18, fontSize: 13, answerHeight: 96 },
  lg: { padding: 22, fontSize: 14.5, answerHeight: 112 },
};

export const MODEL_PLAYGROUND_VARIANTS: Record<ModelPlaygroundVariant, { label: string; description: string }> = {
  columns: { label: "Side by side", description: "An answer in each column, to compare short ones" },
  rows: { label: "Stacked", description: "One answer under another, for long ones and narrow places" },
};

export function resolveModelPlaygroundTokens(size: ModelPlaygroundSize = "md", overrides?: Partial<ModelPlaygroundTokens>): ModelPlaygroundTokens {
  return { ...MODEL_PLAYGROUND_BASE_TOKENS, ...MODEL_PLAYGROUND_SIZES[size], ...overrides };
}

export function modelPlaygroundTokensToStyle(t: Partial<ModelPlaygroundTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdmp-radius": px(t.radius),
    "--fdmp-pad": px(t.padding),
    "--fdmp-font": px(t.fontSize),
    "--fdmp-panel": px(t.panelRadius),
    "--fdmp-bg": t.background,
    "--fdmp-border": t.borderColor,
    "--fdmp-text": t.textColor,
    "--fdmp-muted": t.mutedColor,
    "--fdmp-primary": t.primaryColor,
    "--fdmp-on-primary": t.primaryTextColor,
    "--fdmp-logo": px(t.logoSize),
    "--fdmp-answer": px(t.answerHeight),
    "--fdmp-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

type Option = { value: string; label: string; disabled?: boolean };

function Options({ value, options, onChange }: { value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <DropdownMenu.Content className="fdmp-menu" align="start" sideOffset={4} collisionPadding={8}>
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

const money = (n: number) => `$${n.toFixed(2)}`;
function Logo({ model }: { model: PlaygroundModel }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (model.logoUrl) return <img className="fdmp-logo" src={model.logoUrl} alt="" />;
  return (
    <i className="fdmp-logo" aria-hidden>
      {model.maker.slice(0, 1)}
    </i>
  );
}

/** A few words in the strip over the question, with a menu under them. */
function StripMenu({ text, label, value, options, onChange }: { text: string; label: string; value: string; options: Option[]; onChange: (v: string) => void }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="fdmp-pick" aria-label={label}>
        <span>{text}</span>
        <ChevronDown aria-hidden />
      </DropdownMenu.Trigger>
      <Options value={value} options={options} onChange={onChange} />
    </DropdownMenu.Root>
  );
}

export function ModelPlayground({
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
  variant = "columns",
  size = "md",
  status = "ready",
  tokens,
  className,
}: ModelPlaygroundProps) {
  const uid = useId();
  const [own, setOwn] = useState(defaultPicked);
  const [question, setQuestion] = useState(defaultQuestion);
  const [chosen, setChosen] = useState<Record<string, string>>({});

  const ready = status === "ready";
  const message = status === "error" ? "error" : null;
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

  const answerOf = (m: PlaygroundModel) => {
    const a = answers[m.id];
    const used = usedId === m.id;
    return (
      <article key={m.id} className="fdmp-panel fdmp-answer" aria-label={m.name} aria-busy={a?.status === "writing" || undefined}>
        <header>
          <Logo model={m} />
          <b title={`${m.name}, ${m.maker}`}>{m.name}</b>
          <button type="button" className="fdmp-icon" aria-label={`Take ${m.name} out`} title="Take out" onClick={() => toggle(m.id)}>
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
            <span className="fdmp-used">
              <Check aria-hidden />
              In use
            </span>
          ) : (
            onUse && (
              <button type="button" className="fdmp-btn" disabled={a?.status !== "done"} onClick={() => onUse(m)}>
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
      className={className ? `fdmp ${className}` : "fdmp"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={modelPlaygroundTokensToStyle(resolveModelPlaygroundTokens(size, tokens))}
      aria-label="Model playground"
      aria-busy={status === "loading" || undefined}
    >
      {!message && (
        <header className="fdmp-head">
          <p>{ready ? <strong>{asked.length ? `${asked.length === 1 ? "1 model" : `${asked.length} models`}, one question` : "No model picked"}</strong> : <span className="fdmp-title-wait" />}</p>
          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger className="fdmp-btn" disabled={!ready || asked.length >= max || asked.length === models.length} title={asked.length >= max ? `${max} at a time. Take one out first.` : undefined}>
              <Plus aria-hidden />
              Add model
            </DropdownMenu.Trigger>
            <DropdownMenu.Content className="fdmp-menu" align="end" sideOffset={4} collisionPadding={8}>
              {models
                .filter((m) => !ids.includes(m.id))
                .map((m) => (
                  <DropdownMenu.Item key={m.id} onSelect={() => toggle(m.id)}>
                    <Logo model={m} />
                    <span>{m.name}</span>
                  </DropdownMenu.Item>
                ))}
            </DropdownMenu.Content>
          </DropdownMenu.Root>
          {onRun && (
            <button type="button" className="fdmp-btn" data-kind="primary" disabled={!canRun || (writing && !onStop)} onClick={writing ? onStop : run}>
              {writing && onStop ? "Stop" : asked.length > 1 ? `Ask ${asked.length} models` : "Ask model"}
            </button>
          )}
        </header>
      )}

      {message && (
        <div className="fdmp-message" role="alert">
          <p>
            <strong>The models didn’t load</strong>
            Check your connection and try again.
          </p>
          {onReload && (
            <button type="button" className="fdmp-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
        </div>
      )}

      {ready && asked.length > 0 && (
        <div className="fdmp-play">
          <div className="fdmp-panel fdmp-question">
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
          <div className="fdmp-answers" style={{ "--n": asked.length } as CSSProperties}>
            {asked.map(answerOf)}
          </div>
        </div>
      )}
      {ready && !asked.length && (
        <div className="fdmp-play">
          <p data-quiet>Add a model to ask it something.</p>
        </div>
      )}
      {status === "loading" && (
        <div className="fdmp-wait fdmp-play">
          <span />
        </div>
      )}
    </section>
  );
}
