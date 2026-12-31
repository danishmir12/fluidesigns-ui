"use client";

import { useEffect, useRef, useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { CHAT_PERSON, CHAT_QUESTIONS, CHAT_SETTINGS, CHAT_START, CHAT_TITLE, cutBlocks, replyTo } from "@/lib/chat-samples";
import { CHAT_INTERFACE_BASE_TOKENS, CHAT_INTERFACE_SIZES, CHAT_INTERFACE_VARIANTS, ChatInterface, chatInterfaceTokensToStyle, resolveChatInterfaceTokens } from "./chat-interface";
import type { ChatAnswer, ChatInterfaceStatus, ChatInterfaceVariant, ChatMessage, ChatQuestion } from "./types";

/** What was said before, for each state. */
const messagesFor = (state: string): ChatMessage[] => {
  if (state === "empty") return [];
  if (state === "broken") return [CHAT_START[0], { id: "a1", from: "assistant", status: "error", blocks: [] }];
  return CHAT_START;
};

/** The chat with a sample assistant that writes its answers out: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string) => void } & Pick<React.ComponentProps<typeof ChatInterface>, "variant" | "size" | "tokens">) {
  const [messages, setMessages] = useState(() => messagesFor(state));
  const [status, setStatus] = useState<ChatInterfaceStatus>(state === "loading" || state === "error" ? state : "ready");
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const made = useRef(0);
  useEffect(() => () => clearInterval(timer.current), []);

  /** Reads for half a second, then writes. */
  const answer = (before: ChatMessage[], question: string) => {
    clearInterval(timer.current);
    const id = `a_${++made.current}`;
    const reply = replyTo(question);
    const from = Date.now();
    const start: ChatAnswer = { id, from: "assistant", status: "writing", blocks: [], note: "Reading the emails" };
    setMessages([...before, start]);
    timer.current = setInterval(() => {
      const { blocks, done } = cutBlocks(reply.blocks, Math.floor((Date.now() - from - 600) * 0.18));
      if (done) clearInterval(timer.current);
      setMessages([...before, done ? { ...start, status: "done", ...reply } : { ...start, blocks }]);
    }, 50);
  };
  const ask = (before: ChatMessage[], text: string, files: string[] = []) => {
    const q: ChatQuestion = { id: `q_${++made.current}`, from: "person", by: CHAT_PERSON, text, ...(files.length ? { files } : {}) };
    answer([...before, q], text);
  };
  const asked = messages.flatMap((m) => (m.from === "person" ? [m.text] : []));

  return (
    <ChatInterface
      {...props}
      messages={messages}
      title={CHAT_TITLE}
      welcome="Ask about your data"
      suggestions={CHAT_QUESTIONS.filter((q) => !asked.includes(q)).slice(0, messages.length ? 2 : 4)}
      settings={CHAT_SETTINGS}
      placeholder={messages.length ? "Ask something else" : "Ask a question"}
      files
      status={status}
      onSend={({ text, files }) => ask(messages, text, files.map((f) => f.name))}
      onStop={() => {
        clearInterval(timer.current);
        setMessages((l) => l.map((m) => (m.from === "assistant" && m.status === "writing" ? { ...m, status: "stopped" } : m)));
      }}
      onEdit={(q, text) => ask(messages.slice(0, messages.indexOf(q)), text, q.files)}
      onAskAgain={(a) => {
        const before = messages.slice(0, messages.indexOf(a));
        const q = before.at(-1);
        if (q?.from === "person") answer(before, q.text);
      }}
      onOpenSource={(s) => onDone(`This is where ${s.name} would open.`)}
      onNew={() => {
        clearInterval(timer.current);
        setMessages([]);
      }}
      onReload={() => setStatus("ready")}
    />
  );
}

export const chatInterfaceDefinition = kitDefinition({
  slug: "chat-interface",
  name: "Chat interface",
  description: "Ask about your own data in plain words. The words an answer rests on are underlined, and open the sentence they come from.",
  file: "chat-interface",
  component: "ChatInterface",
  selector: ".fdch",
  resolve: resolveChatInterfaceTokens,
  toStyle: chatInterfaceTokensToStyle,
  baseTokens: CHAT_INTERFACE_BASE_TOKENS,
  sizes: CHAT_INTERFACE_SIZES,
  variants: CHAT_INTERFACE_VARIANTS,
  defaultVariant: "lines",
  readyLabel: "Ready",
  states: [
    { value: "empty", label: "New chat", description: "Before the first question" },
    { value: "broken", label: "Answer broke off", description: "The model couldn't finish" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "error", label: "Didn't load", description: "The chat couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "loading" || s === "error" ? s : "ready"),
  options: {},
  contentControls: [],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 12, max: 32, unit: "px" },
        { type: "slider", key: "panelRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "threadHeight", label: "Most height", min: 240, max: 900, step: 10, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "quoteColor", label: "Quoted", swatches: ["#fae08a", "#c1e7bb", "#bce3f8"] },
        { type: "color", key: "problemColor", label: "Problem", swatches: ["#c8321f", "#be185d", "#7a3b00"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, info }) {
    const [note, setNote] = useState<string | null>(null);
    return (
      <>
        <Example key={status} state={status} variant={c.variant as ChatInterfaceVariant} size={c.size} tokens={tokens} onDone={setNote} />
        {info(<p>{note ?? "Press an underlined part to see what it is based on, or ask one of the questions below the answer. The emails and answers are made up."}</p>)}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["ChatMessage"],
    imports: 'import { useState } from "react";',
    data: `const start: ChatMessage[] = ${ts(messagesFor(status))};`,
    hooks: "  const [messages, setMessages] = useState(start);",
    props: {
      messages: raw("messages"),
      title: CHAT_TITLE,
      welcome: "Ask about your data",
      suggestions: raw(JSON.stringify(CHAT_QUESTIONS.slice(messagesFor(status).length ? 1 : 0, 3))),
      settings: raw(JSON.stringify(CHAT_SETTINGS)),
      files: true,
      onSend: raw('({ text }) =>\n    // Send the question to your model here, and let the blocks of the answer grow.\n    setMessages((list) => [\n      ...list,\n      { id: `q${list.length}`, from: "person", text },\n      { id: `a${list.length}`, from: "assistant", status: "writing", blocks: [] },\n    ])'),
      onStop: raw('() => setMessages((list) => list.map((m) => (m.from === "assistant" && m.status === "writing" ? { ...m, status: "stopped" } : m)))'),
      onNew: raw("() => setMessages([])"),
      onAskAgain: raw("(answer) => console.log(\"again\", answer.id)"),
      onEdit: raw("(question, text) => console.log(\"change\", question.id, text)"),
      onOpenSource: raw("(source) => console.log(\"open\", source.id)"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react", "radix-ui"],
  reactNote: "Interactive client component. It doesn't call a model itself: onSend hands you the question, and you pass the answer back as it is written.",
  installNotes: ["Answers are blocks of text, lists and tables, not HTML, so nothing a model writes can run on your page."],
  props: [
    { name: "messages", type: "ChatMessage[]", description: "Questions and answers, oldest first. An answer has blocks of text, lists and tables, the sources they rest on, and whether it is still being written." },
    { name: "onSend", type: "({ text, files, settings }) => void", description: "Send, Enter or a suggested question. Shift with Enter starts a new line." },
    { name: "onStop", type: "() => void", description: "Turns Send into Stop while an answer is being written." },
    { name: "title / welcome", type: "string", description: "The heading of the chat, and the one before the first question." },
    { name: "suggestions", type: "string[]", description: "Questions to start or go on with. One press asks them." },
    { name: "settings", type: "ChatSetting[]", description: "Menus under the question, such as where to look. What is chosen comes with onSend." },
    { name: "files / accept", type: "boolean / string", description: "Lets people add files to a question, and which kinds." },
    { name: "onEdit", type: "(question, text) => void", description: "Lets people change a question. What came after it should go." },
    { name: "onAskAgain", type: "(answer) => void", description: "Adds Ask again under the last answer, or Try again when it broke off." },
    { name: "onOpenSource", type: "(source) => void", description: "Adds an Open link to a source." },
    { name: "onNew", type: "() => void", description: "Adds a New chat button." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the chat didn't load." },
    { name: "placeholder", type: "string", default: '"Ask a question"', description: "In the empty field." },
    { name: "variant", type: '"lines" | "bubbles"', default: '"lines"', description: "Questions as headings, or at the right." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding and how tall it gets before it scrolls." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<ChatInterfaceTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Questions about documents, emails or tables that people would otherwise search by hand.",
      "Underlining the words that carry the answer, such as a number or a promise.",
      "Two or three suggested questions that are worth asking next.",
    ],
    avoid: [
      "An answer without a source when it states a fact. Say that nothing was found instead.",
      "Underlining whole paragraphs. People can't tell which part is backed up.",
      "Bubbles on a wide page. Lines are easier to read there.",
    ],
    accessibility: [
      "The conversation is a log, so new answers are read out.",
      "Underlined words are buttons that say whether their source is open.",
      "Enter sends, Shift with Enter starts a new line, and Escape leaves a question unchanged.",
      "It stays at the newest words while an answer is written, unless you scroll away.",
    ],
  },
  features: [
    { title: "Shows where it comes from", items: ["Underlined words open their source", "The sentence itself, highlighted", "Every source named under the answer"] },
    { title: "Answers in the right shape", items: ["Text, lists and tables", "Written out as it arrives", "Stop it, copy it or ask again"] },
    { title: "Keeps going", items: ["Questions worth asking next", "Change an earlier question", "Add files, choose where to look"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "An answer, with what it rests on", hold: 1600 },
      { action: "click", target: byText(".fdch-cite", "five working days"), label: "Open the source", hold: 2200 },
      { action: "click", target: byText(".fdch-next button", "waiting emails"), label: "Ask the next question", hold: 4200 },
    ],
  },
});
