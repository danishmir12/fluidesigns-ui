"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { DropdownMenu } from "radix-ui";
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Copy, Paperclip, Pencil, Plus, RotateCcw, X } from "lucide-react";
import type { ChatAnswer, ChatBlock, ChatInterfaceProps, ChatInterfaceSize, ChatInterfaceTokens, ChatInterfaceVariant, ChatPerson, ChatQuestion, ChatSetting, ChatSource, ChatText } from "./types";
import "./chat-interface.css";

export const CHAT_INTERFACE_BASE_TOKENS: ChatInterfaceTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  panelRadius: 7,
  threadHeight: 460,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  quoteColor: "#fae08a",
  problemColor: "#c8321f",
};

export const CHAT_INTERFACE_SIZES: Record<ChatInterfaceSize, Partial<ChatInterfaceTokens>> = {
  sm: { padding: 14, fontSize: 12, threadHeight: 380 },
  md: { padding: 18, fontSize: 13, threadHeight: 460 },
  lg: { padding: 22, fontSize: 14.5, threadHeight: 560 },
};

export const CHAT_INTERFACE_VARIANTS: Record<ChatInterfaceVariant, { label: string; description: string }> = {
  lines: { label: "Lines", description: "Each question is a heading over its answer" },
  bubbles: { label: "Bubbles", description: "Questions at the right, for a narrow side panel" },
};

export function resolveChatInterfaceTokens(size: ChatInterfaceSize = "md", overrides?: Partial<ChatInterfaceTokens>): ChatInterfaceTokens {
  return { ...CHAT_INTERFACE_BASE_TOKENS, ...CHAT_INTERFACE_SIZES[size], ...overrides };
}

export function chatInterfaceTokensToStyle(t: Partial<ChatInterfaceTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdch-radius": px(t.radius),
    "--fdch-pad": px(t.padding),
    "--fdch-font": px(t.fontSize),
    "--fdch-panel": px(t.panelRadius),
    "--fdch-height": px(t.threadHeight),
    "--fdch-bg": t.background,
    "--fdch-border": t.borderColor,
    "--fdch-text": t.textColor,
    "--fdch-muted": t.mutedColor,
    "--fdch-primary": t.primaryColor,
    "--fdch-on-primary": t.primaryTextColor,
    "--fdch-quote": t.quoteColor,
    "--fdch-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const plain = (text: ChatText[]) => text.map((t) => (typeof t === "string" ? t : t.text)).join("");
/** An answer as plain text, to copy. */
const textOf = (blocks: ChatBlock[]) =>
  blocks.map((b) => (b.type === "text" ? plain(b.text) : b.type === "list" ? b.items.map((i) => `- ${plain(i)}`).join("\n") : [b.columns, ...b.rows].map((r) => r.join("\t")).join("\n"))).join("\n\n");

function Face({ person }: { person?: ChatPerson }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (person?.avatarUrl) return <img className="fdch-face" src={person.avatarUrl} alt="" />;
  return (
    <i className="fdch-face" aria-hidden>
      {person?.name.slice(0, 1) ?? "?"}
    </i>
  );
}

/** The setting that is chosen, with a menu under it. */
function SettingMenu({ setting, value, onChange }: { setting: ChatSetting; value: string; onChange: (v: string) => void }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="fdch-pick" aria-label={`${setting.label}: ${value}`}>
        <span data-quiet>{setting.label}</span>
        <span>{value}</span>
        <ChevronDown aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content className="fdch-menu" align="start" side="top" sideOffset={4} collisionPadding={8}>
        <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
          {setting.options.map((o) => (
            <DropdownMenu.RadioItem key={o} value={o}>
              <span>{o}</span>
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

export function ChatInterface({
  messages,
  title = "New chat",
  welcome = "What would you like to know?",
  suggestions = [],
  settings = [],
  placeholder = "Ask a question",
  onSend,
  onStop,
  onEdit,
  onAskAgain,
  onOpenSource,
  onNew,
  files = false,
  accept,
  onReload,
  variant = "lines",
  size = "md",
  status = "ready",
  tokens,
  className,
}: ChatInterfaceProps) {
  const uid = useId();
  const [text, setText] = useState("");
  const [added, setAdded] = useState<File[]>([]);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  /** The source that is open, and the answer it is open in. */
  const [source, setSource] = useState<{ answer: string; id: string } | null>(null);
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [away, setAway] = useState(false);
  const thread = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  /** Whether the newest words are in view. Stays that way while an answer grows. */
  const atEnd = useRef(true);

  const ready = status === "ready";
  const last = messages.at(-1);
  const writing = last?.from === "assistant" && last.status === "writing";
  const values = Object.fromEntries(settings.map((s) => [s.id, chosen[s.id] ?? s.defaultValue ?? s.options[0]]));

  useEffect(() => {
    const el = thread.current;
    if (el && atEnd.current) el.scrollTop = el.scrollHeight;
  }, [messages, status]);
  // An opened source is brought into view, without moving the page.
  useEffect(() => {
    const el = thread.current;
    const panel = el?.querySelector(".fdch-source");
    if (!el || !panel || !source) return;
    const below = panel.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom;
    if (below > 0) el.scrollTop += below;
  }, [source]);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const toEnd = () => {
    atEnd.current = true;
    setAway(false);
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  };
  const send = (what = text) => {
    if (!ready || writing || !what.trim()) return;
    toEnd();
    onSend({ text: what.trim(), files: added, settings: values });
    setText("");
    setAdded([]);
    setSource(null);
  };
  const saveEdit = (q: ChatQuestion) => {
    if (!edit?.text.trim()) return;
    toEnd();
    setEdit(null);
    onEdit?.(q, edit.text.trim());
  };
  const copy = async (a: ChatAnswer) => {
    try {
      await navigator.clipboard.writeText(textOf(a.blocks));
      setCopied(a.id);
    } catch {
      // Not allowed to copy here.
    }
  };

  const words = (a: ChatAnswer, list: ChatText[]) =>
    list.map((t, i) => {
      if (typeof t === "string") return t;
      if (!a.sources?.some((s) => s.id === t.source)) return t.text;
      const open = source?.answer === a.id && source.id === t.source;
      return (
        // Not a <button>: that can't break over two lines like the words around it.
        <span
          key={i}
          role="button"
          tabIndex={0}
          className="fdch-cite"
          aria-expanded={open}
          aria-controls={open ? `${uid}-${a.id}` : undefined}
          title={a.sources.find((s) => s.id === t.source)!.name}
          onClick={() => setSource(open ? null : { answer: a.id, id: t.source })}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            setSource(open ? null : { answer: a.id, id: t.source });
          }}
        >
          {t.text}
        </span>
      );
    });

  const blockOf = (a: ChatAnswer, b: ChatBlock, i: number, end: boolean) => {
    if (b.type === "text")
      return (
        <p key={i} data-writing={end || undefined}>
          {words(a, b.text)}
        </p>
      );
    if (b.type === "list")
      return (
        <ul key={i} className="fdch-points">
          {b.items.map((item, n) => (
            <li key={n} data-writing={(end && n === b.items.length - 1) || undefined}>
              {words(a, item)}
            </li>
          ))}
        </ul>
      );
    return (
      <div key={i} className="fdch-panel fdch-facts" tabIndex={0} role="group" aria-label={b.columns.join(", ")}>
        <table>
          <thead>
            <tr>
              {b.columns.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.map((r, n) => (
              <tr key={n}>
                {r.map((c, m) => (
                  <td key={m}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const sourceOf = (a: ChatAnswer, s: ChatSource) => (
    <div className="fdch-source" id={`${uid}-${a.id}`}>
      <div className="fdch-panel">
        <header>
          <h4>
            <b>{s.name}</b>
            {s.where && <span>{s.where}</span>}
          </h4>
          <div>
            {onOpenSource && (
              <button type="button" className="fdch-btn" data-kind="link" onClick={() => onOpenSource(s)}>
                Open
                <ArrowUpRight aria-hidden />
              </button>
            )}
            <button type="button" className="fdch-icon" aria-label={`Close ${s.name}`} onClick={() => setSource(null)}>
              <X aria-hidden />
            </button>
          </div>
        </header>
        <blockquote>
          {s.before} <mark>{s.quote}</mark> {s.after}
        </blockquote>
      </div>
    </div>
  );

  const questionOf = (q: ChatQuestion) => {
    const editing = edit?.id === q.id;
    return (
      <div key={q.id} className="fdch-question" data-editing={editing || undefined}>
        <Face person={q.by} />
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveEdit(q);
            }}
          >
            <textarea
              autoFocus
              rows={1}
              value={edit.text}
              aria-label="Change the question"
              onChange={(e) => setEdit({ id: q.id, text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Escape") setEdit(null);
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  saveEdit(q);
                }
              }}
            />
            <button type="button" className="fdch-btn" onClick={() => setEdit(null)}>
              Cancel
            </button>
            <button type="submit" className="fdch-btn" disabled={!edit.text.trim()}>
              Ask this instead
            </button>
          </form>
        ) : (
          <>
            <div>
              <p>
                <span className="fdch-hidden">{q.by?.name ?? "You"}: </span>
                {q.text}
              </p>
              {q.files?.map((f) => (
                <span key={f} className="fdch-file">
                  <Paperclip aria-hidden />
                  {f}
                </span>
              ))}
            </div>
            {onEdit && !writing && (
              <button type="button" className="fdch-icon" aria-label="Change this question" title="Change this question" onClick={() => setEdit({ id: q.id, text: q.text })}>
                <Pencil aria-hidden />
              </button>
            )}
          </>
        )}
      </div>
    );
  };

  const answerOf = (a: ChatAnswer) => {
    const open = source?.answer === a.id ? a.sources?.find((s) => s.id === source.id) : undefined;
    const done = a.status !== "writing";
    const newest = a === last;
    return (
      <div key={a.id} className="fdch-answer" aria-busy={!done || undefined}>
        {a.blocks.map((b, i) => blockOf(a, b, i, !done && i === a.blocks.length - 1))}
        {!a.blocks.length && !done && (
          <p data-quiet data-writing>
            {a.note ?? "Reading"}
          </p>
        )}
        {a.status === "error" && <p data-problem>{a.note ?? "The answer broke off. Your question is still here."}</p>}
        {a.status === "stopped" && <p data-quiet>You stopped it here.</p>}
        {done && (
          <footer>
            {a.status !== "error" && a.blocks.length > 0 && (
              <button type="button" className="fdch-btn" data-kind="link" onClick={() => copy(a)}>
                {copied === a.id ? <Check aria-hidden /> : <Copy aria-hidden />}
                {copied === a.id ? "Copied" : "Copy"}
              </button>
            )}
            {newest && onAskAgain && (
              <button type="button" className="fdch-btn" data-kind={a.status === "error" ? undefined : "link"} onClick={() => onAskAgain(a)}>
                <RotateCcw aria-hidden />
                {a.status === "error" ? "Try again" : "Ask again"}
              </button>
            )}
            {Boolean(a.sources?.length) && (
              <p>
                <span data-quiet>From</span>
                {a.sources!.map((s) => (
                  <button key={s.id} type="button" className="fdch-from" aria-expanded={open === s} onClick={() => setSource(open === s ? null : { answer: a.id, id: s.id })}>
                    {s.name}
                  </button>
                ))}
              </p>
            )}
          </footer>
        )}
        {open && sourceOf(a, open)}
      </div>
    );
  };

  const suggest = (
    <ul className="fdch-next" aria-label="Questions to ask">
      {suggestions.map((s) => (
        <li key={s}>
          <button type="button" onClick={() => send(s)}>
            <span>{s}</span>
            <Plus aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <section
      className={className ? `fdch ${className}` : "fdch"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={chatInterfaceTokensToStyle(resolveChatInterfaceTokens(size, tokens))}
      aria-label={title}
      aria-busy={status === "loading" || undefined}
    >
      {status === "error" ? (
        <div className="fdch-message" role="alert">
          <p>
            <strong>This chat didn’t load</strong>
            Nothing is lost. Check your connection and try again.
          </p>
          {onReload && (
            <button type="button" className="fdch-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
        </div>
      ) : (
        <>
          <header className="fdch-head">
            <p>{ready ? <strong>{messages.length ? title : welcome}</strong> : <span className="fdch-title-wait" />}</p>
            {onNew && (messages.length > 0 || !ready) && (
              <button
                type="button"
                className="fdch-btn"
                disabled={!ready}
                onClick={() => {
                  setSource(null);
                  setEdit(null);
                  onNew();
                  field.current?.focus();
                }}
              >
                <Plus aria-hidden />
                New chat
              </button>
            )}
          </header>

          <div className="fdch-body">
            <div
              ref={thread}
              className="fdch-thread"
              role="log"
              aria-label="Conversation"
              tabIndex={0}
              onScroll={(e) => {
                const el = e.currentTarget;
                const left = el.scrollHeight - el.scrollTop - el.clientHeight;
                atEnd.current = left < 24;
                setAway(left > 180);
              }}
            >
              {ready ? (
                <>
                  {messages.map((m) => (m.from === "person" ? questionOf(m) : answerOf(m)))}
                  {suggestions.length > 0 && !writing && (!last || (last.from === "assistant" && last.status !== "error")) && suggest}
                </>
              ) : (
                <div className="fdch-wait">
                  <span />
                  <span />
                  <span />
                </div>
              )}
            </div>
            {away && (
              <button type="button" className="fdch-btn fdch-latest" onClick={toEnd}>
                <ArrowDown aria-hidden />
                Newest
              </button>
            )}
          </div>

          <form
            className="fdch-ask"
            onSubmit={(e) => {
              e.preventDefault();
              if (writing) onStop?.();
              else send();
            }}
          >
            {added.length > 0 && (
              <ul className="fdch-added">
                {added.map((f, i) => (
                  <li key={`${f.name}${i}`}>
                    <Paperclip aria-hidden />
                    <span>{f.name}</span>
                    <button type="button" aria-label={`Take ${f.name} out`} onClick={() => setAdded(added.filter((x) => x !== f))}>
                      <X aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <textarea
              ref={field}
              rows={1}
              value={text}
              placeholder={placeholder}
              aria-label={placeholder}
              disabled={!ready}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <div className="fdch-tools">
              {files && (
                <>
                  <input
                    ref={picker}
                    type="file"
                    multiple
                    hidden
                    accept={accept}
                    onChange={(e) => {
                      // Read the list now: clearing the field empties it.
                      const more = [...(e.target.files ?? [])];
                      setAdded((a) => [...a, ...more]);
                      e.target.value = "";
                    }}
                  />
                  <button type="button" className="fdch-icon" aria-label="Add a file" title="Add a file" disabled={!ready} onClick={() => picker.current?.click()}>
                    <Paperclip aria-hidden />
                  </button>
                </>
              )}
              {settings.map((s) => (
                <SettingMenu key={s.id} setting={s} value={values[s.id]} onChange={(v) => setChosen((c) => ({ ...c, [s.id]: v }))} />
              ))}
              {writing && onStop ? (
                <button type="button" className="fdch-btn" data-kind="primary" onClick={onStop}>
                  Stop
                </button>
              ) : (
                <button type="submit" className="fdch-btn" data-kind="primary" aria-disabled={!text.trim() || undefined} disabled={!ready || writing}>
                  Send
                </button>
              )}
            </div>
          </form>
        </>
      )}
    </section>
  );
}
