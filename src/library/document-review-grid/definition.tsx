"use client";

import { useEffect, useRef, useState } from "react";
import { kitDefinition, SWATCH } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { KNOWN_ANSWERS, KNOWN_QUESTION, NOT_IN_IT, REVIEW_DOCUMENTS, REVIEW_NOW, REVIEW_QUESTIONS } from "@/lib/document-samples";
import {
  DOCUMENT_REVIEW_GRID_BASE_TOKENS,
  DOCUMENT_REVIEW_GRID_SIZES,
  DOCUMENT_REVIEW_GRID_VARIANTS,
  DocumentReviewGrid,
  documentReviewGridTokensToStyle,
  resolveDocumentReviewGridTokens,
} from "./document-review-grid";
import type { DocumentReviewGridStatus, DocumentReviewGridVariant, GridAnswer, GridDocument, GridPlace } from "./types";

const OPENS_ON: GridPlace = { document: "brightwell", question: "notice" };
const NOUN: [string, string] = ["contract", "contracts"];

/** The documents of each state. */
const documentsFor = (state: string): GridDocument[] => {
  if (state === "empty") return [];
  if (state !== "checked") return REVIEW_DOCUMENTS;
  const done = (a: GridAnswer): GridAnswer => (a.check && !a.checked ? { ...a, checked: { by: "Amara", at: REVIEW_NOW } } : a);
  return REVIEW_DOCUMENTS.map((d) => ({ ...d, answers: Object.fromEntries(Object.entries(d.answers).map(([q, a]) => [q, a && done(a)])) }));
};

/** The grid with working buttons: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string) => void } & Pick<React.ComponentProps<typeof DocumentReviewGrid>, "variant" | "size" | "tokens">) {
  const [documents, setDocuments] = useState(() => documentsFor(state));
  const [questions, setQuestions] = useState(REVIEW_QUESTIONS);
  const [status, setStatus] = useState<DocumentReviewGridStatus>(state === "loading" || state === "error" ? state : "ready");
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);

  const write = (document: string, question: string, change: (a: GridAnswer) => GridAnswer) =>
    setDocuments((l) => l.map((d) => (d.id === document ? { ...d, answers: { ...d.answers, [question]: change(d.answers[question] ?? { text: null }) } } : d)));

  return (
    <DocumentReviewGrid
      {...props}
      documents={documents}
      questions={questions}
      noun={NOUN}
      now={REVIEW_NOW}
      status={status}
      defaultOpen={OPENS_ON}
      onCheck={(d, q, text) => write(d.id, q.id, (a) => ({ ...a, text, checked: { by: "You", at: REVIEW_NOW }, ...(text !== a.text ? { before: a.text } : {}) }))}
      onUndo={(d, q) =>
        write(d.id, q.id, ({ checked, before, ...a }) => {
          void checked;
          return before === undefined ? a : { ...a, text: before };
        })
      }
      onAddQuestion={(ask) => {
        const id = `own_${questions.length}`;
        const known = ask.toLowerCase().replace(/\W/g, "") === KNOWN_QUESTION.toLowerCase().replace(/\W/g, "");
        setQuestions((l) => [...l, { id, label: known ? "Pays for delivery" : ask.length > 22 ? `${ask.slice(0, 20).trim()}…` : ask, ask }]);
        // One contract after another.
        documents.forEach((d, i) => {
          const timer = setTimeout(() => {
            timers.current.delete(timer);
            write(d.id, id, () => (known ? (KNOWN_ANSWERS[d.id] ?? NOT_IN_IT) : NOT_IN_IT));
          }, 700 + i * 350);
          timers.current.add(timer);
        });
        onDone(known ? "Each contract is read for the new question." : `The sample contracts only have an answer to “${KNOWN_QUESTION}”. Your own would be read here.`);
      }}
      onOpenDocument={(d, page) => onDone(`This is where ${page ? `page ${page} of ` : ""}${d.name} would open.`)}
      onDownload={() => onDone("This is where the answers would download as a table.")}
      onAddDocuments={() => setDocuments(REVIEW_DOCUMENTS)}
      onReload={() => setStatus("ready")}
    />
  );
}

/** Sample data with a line for every answer. */
const lines = (documents: GridDocument[]) =>
  documents.length
    ? `[\n${documents.map((d) => `  {\n    id: ${JSON.stringify(d.id)},\n    name: ${JSON.stringify(d.name)},\n    pages: ${d.pages},\n    answers: {\n${Object.entries(d.answers).map(([q, a]) => `      ${q}: ${JSON.stringify(a)},\n`).join("")}    },\n  },`).join("\n")}\n]`
    : "[]";

export const documentReviewGridDefinition = kitDefinition({
  slug: "document-review-grid",
  name: "Document review grid",
  description: "The same questions for a whole pile of documents, a row for each. What isn't clear is marked, and opens beside the sentence it came from.",
  file: "document-review-grid",
  component: "DocumentReviewGrid",
  selector: ".fddg",
  resolve: resolveDocumentReviewGridTokens,
  toStyle: documentReviewGridTokensToStyle,
  baseTokens: DOCUMENT_REVIEW_GRID_BASE_TOKENS,
  sizes: DOCUMENT_REVIEW_GRID_SIZES,
  variants: DOCUMENT_REVIEW_GRID_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "checked", label: "All checked", description: "Nothing left to look at" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "No documents yet", description: "Before the first one is added" },
    { value: "error", label: "Didn't load", description: "The documents couldn't be fetched" },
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
        { type: "slider", key: "rowHeight", label: "Row height", min: 34, max: 88, unit: "px" },
        { type: "slider", key: "columnWidth", label: "Least column width", min: 80, max: 240, unit: "px" },
        { type: "slider", key: "panelRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "checkColor", label: "To check", swatches: ["#f6a273", "#fae08a", "#fab9d3"] },
        { type: "color", key: "quoteColor", label: "Quoted", swatches: ["#fae08a", "#c1e7bb", "#bce3f8"] },
        { type: "color", key: "attentionColor", label: "Why to check", swatches: ["#a94a14", "#8a5a00"] },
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
        <Example key={status} state={status} variant={c.variant as DocumentReviewGridVariant} size={c.size} tokens={tokens} onDone={setNote} />
        {info(<p>{note ?? `Press any answer to see where it came from, or add a question, such as “${KNOWN_QUESTION}” The contracts are made up.`}</p>)}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["GridDocument", "GridQuestion"],
    data: `const questions: GridQuestion[] = [\n${REVIEW_QUESTIONS.map((q) => `  ${JSON.stringify(q)},\n`).join("")}];\n\nconst documents: GridDocument[] = ${lines(documentsFor(status))};`,
    props: {
      documents: raw("documents"),
      questions: raw("questions"),
      noun: raw(JSON.stringify(NOUN)),
      now: REVIEW_NOW,
      defaultOpen: status === "empty" ? undefined : raw(JSON.stringify(OPENS_ON)),
      onCheck: raw("(document, question, text) => console.log(document.id, question.id, text)"),
      onUndo: raw("(document, question) => console.log(\"undo\", document.id, question.id)"),
      onAddQuestion: raw("(ask) => console.log(\"ask\", ask)"),
      onOpenDocument: raw("(document, page) => console.log(\"open\", document.id, page)"),
      onDownload: raw("() => console.log(\"download\")"),
      onAddDocuments: raw("() => console.log(\"add\")"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react"],
  reactNote: "Interactive client component. It doesn't read documents itself: pass the answers, and leave one out while it is still being read.",
  props: [
    { name: "documents", type: "GridDocument[]", description: "A row each: name, number of pages, and an answer by question id. An answer that is missing shows as Reading." },
    { name: "questions", type: "GridQuestion[]", description: "A column each: a short heading, and the whole question." },
    { name: "noun", type: "[string, string]", default: '["document", "documents"]', description: "What the documents are, for one and for more." },
    { name: "open / defaultOpen / onOpenChange", type: "GridPlace | null / (place) => void", description: "The answer that is open, by document and question." },
    { name: "onCheck", type: "(document, question, text) => void", description: "Someone says it is right, or writes a better answer. Null means the document doesn't say." },
    { name: "onUndo", type: "(document, question) => void", description: "Takes a check back. Keep the first answer in `before`, so it can return." },
    { name: "onAddQuestion", type: "(ask: string) => void", description: "Adds an Add question button. Add a column, then fill in the answers as they come." },
    { name: "onOpenDocument", type: "(document, page?) => void", description: "Adds a link to the page an answer came from." },
    { name: "onDownload / onAddDocuments", type: "() => void", description: "Adds a Download answers link, and a button for when there are no documents." },
    { name: "now", type: "string", description: "What time it is, as an ISO date. Writes Today and Yesterday." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the documents didn't load." },
    { name: "variant", type: '"full" | "compact"', default: '"full"', description: "With a heading and the main button, or the grid alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding, row height and column width." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<DocumentReviewGridTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Contracts, invoices, CVs or reports that all have to be read for the same few things.",
      "One plain sentence on why an answer needs a look, such as: page 14 says 90 days, but Schedule B says 60.",
      "Short answers. The sentence they come from is one press away.",
    ],
    avoid: [
      "Marking every answer. If all of them need a look, none of them stands out.",
      "Hiding what a model said once someone corrects it. It stays under the new answer.",
      "Guessing when a document doesn't say. Leave the answer null.",
    ],
    accessibility: [
      "It is a real table. The answers are one stop for Tab, and the arrow keys move between them.",
      "An answer to check says so in words to a screen reader, not only by its colour.",
      "Escape puts a changed answer back, then closes the row and returns to its cell.",
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on a name changes the height of its row.",
    ],
  },
  features: [
    { title: "Reads the pile for you", items: ["The same questions for every document", "Add a question, and each one is read again", "Says so when a document doesn't"] },
    { title: "Marks what to look at", items: ["Only the answers that aren't clear", "Why, in one sentence", "Check next goes from one to the other"] },
    { title: "Shows its evidence", items: ["The page and the sentence, highlighted", "Say it's right, or write a better answer", "The first answer is never lost"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "This one says two things", hold: 1900 },
      { action: "click", target: byText(".fddg-ask button", "Looks right"), label: "90 days looks right", hold: 1500 },
      { action: "click", target: byText(".fddg-head button", "Check next"), label: "On to the next", hold: 2000 },
      { action: "click", target: byText(".fddg-head button", "Check next"), label: "And the next", hold: 1800 },
    ],
  },
});
