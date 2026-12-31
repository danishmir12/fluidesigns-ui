/** "full": a heading and the main button. "compact": the grid alone, for a page that has its own heading. */
export type DocumentReviewGridVariant = "full" | "compact";
export type DocumentReviewGridSize = "sm" | "md" | "lg";
export type DocumentReviewGridStatus = "ready" | "loading" | "error";

/** A column: the same question for every document. */
export interface GridQuestion {
  id: string;
  /** Short, over the column, e.g. "Notice". */
  label: string;
  /** The whole question, shown where an answer is checked. */
  ask?: string;
}

/** The place in the document an answer comes from. */
export interface GridQuote {
  page: number;
  before?: string;
  text: string;
  after?: string;
}

export interface GridAnswer {
  /** Null when the document doesn't say. */
  text: string | null;
  quote?: GridQuote;
  /** Why someone should check it, in a sentence. Leave out when it is clear. */
  check?: string;
  /** Who checked it, and when (ISO date). */
  checked?: { by: string; at: string };
  /** What it said before someone changed it. Keep this, so it can be put back. */
  before?: string | null;
}

export interface GridDocument {
  id: string;
  name: string;
  pages?: number;
  /** By question id. One that is missing is still being read. */
  answers: Record<string, GridAnswer | undefined>;
}

export interface GridPlace {
  document: string;
  question: string;
}

export interface DocumentReviewGridTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  /** The least a column of answers takes before the grid scrolls sideways. */
  columnWidth: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and the picked answer. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** Behind an answer someone should check. */
  checkColor: string;
  /** Behind the sentence an answer comes from. */
  quoteColor: string;
  attentionColor: string;
  problemColor: string;
}

export interface DocumentReviewGridProps {
  documents: GridDocument[];
  questions: GridQuestion[];
  /** What the documents are, for one and for more. */
  noun?: [one: string, many: string];
  /** What time it is now, as an ISO date. Writes Today and Yesterday. */
  now?: string;
  /** The open answer. Leave out to let the grid keep it. */
  open?: GridPlace | null;
  defaultOpen?: GridPlace | null;
  onOpenChange?: (place: GridPlace | null) => void;
  /** Someone says an answer is right, or writes a better one. Null for "it doesn't say". */
  onCheck?: (document: GridDocument, question: GridQuestion, text: string | null) => void;
  /** Takes a check back. */
  onUndo?: (document: GridDocument, question: GridQuestion) => void;
  /** Adds an Add question button. Gets what people typed. */
  onAddQuestion?: (ask: string) => void;
  /** Adds an Open page link beside the quote. */
  onOpenDocument?: (document: GridDocument, page?: number) => void;
  /** Adds a Download link. */
  onDownload?: () => void;
  /** Adds an Add documents button when there are none. */
  onAddDocuments?: () => void;
  /** Adds Try again when the documents didn't load. */
  onReload?: () => void;
  variant?: DocumentReviewGridVariant;
  size?: DocumentReviewGridSize;
  status?: DocumentReviewGridStatus;
  tokens?: Partial<DocumentReviewGridTokens>;
  className?: string;
}
