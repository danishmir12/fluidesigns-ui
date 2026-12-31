/** "lines": each question is a heading over its answer. "bubbles": questions stand at the right, for a narrow side panel. */
export type ChatInterfaceVariant = "lines" | "bubbles";
export type ChatInterfaceSize = "sm" | "md" | "lg";
export type ChatInterfaceStatus = "ready" | "loading" | "error";

export interface ChatPerson {
  name: string;
  avatarUrl?: string;
}

/** Something an answer is based on. */
export interface ChatSource {
  id: string;
  name: string;
  /** Where in it, e.g. "Page 3". */
  where?: string;
  /** The sentence the answer rests on, with a little of what stands around it. */
  before?: string;
  quote: string;
  after?: string;
}

/** Plain text, or words that open their source when pressed. */
export type ChatText = string | { text: string; source: string };

export type ChatBlock =
  | { type: "text"; text: ChatText[] }
  | { type: "list"; items: ChatText[][] }
  | { type: "table"; columns: string[]; rows: string[][] };

export interface ChatQuestion {
  id: string;
  from: "person";
  by?: ChatPerson;
  text: string;
  /** Names of the files that came with it. */
  files?: string[];
}

export interface ChatAnswer {
  id: string;
  from: "assistant";
  /** "stopped" keeps what was written until then. */
  status: "writing" | "done" | "stopped" | "error";
  /** Let these grow while the answer is being written. */
  blocks: ChatBlock[];
  sources?: ChatSource[];
  /** What it is doing before the first words, or what went wrong. */
  note?: string;
}

export type ChatMessage = ChatQuestion | ChatAnswer;

export interface ChatSetting {
  id: string;
  label: string;
  options: string[];
  /** Starts on this one. Leave out for the first. */
  defaultValue?: string;
}

export interface ChatSend {
  text: string;
  files: File[];
  settings: Record<string, string>;
}

export interface ChatInterfaceTokens {
  radius: number;
  padding: number;
  fontSize: number;
  panelRadius: number;
  /** The most the conversation takes before it scrolls. */
  threadHeight: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** Send, links, and words that open a source. */
  primaryColor: string;
  /** On Send. */
  primaryTextColor: string;
  /** Behind the sentence an answer rests on. */
  quoteColor: string;
  problemColor: string;
}

export interface ChatInterfaceProps {
  messages: ChatMessage[];
  /** What the conversation is about. */
  title?: string;
  /** Before the first question. */
  welcome?: string;
  /** Questions to start with, or to go on with. */
  suggestions?: string[];
  /** Menus under the question, such as where to look. */
  settings?: ChatSetting[];
  placeholder?: string;
  onSend: (message: ChatSend) => void;
  /** Turns Send into Stop while an answer is being written. */
  onStop?: () => void;
  /** Lets people change a question. What came after it should go. */
  onEdit?: (question: ChatQuestion, text: string) => void;
  /** Adds Ask again under the last answer. */
  onAskAgain?: (answer: ChatAnswer) => void;
  /** Adds an Open link to an open source. */
  onOpenSource?: (source: ChatSource) => void;
  /** Adds a New chat button. */
  onNew?: () => void;
  /** Lets people add files to a question. */
  files?: boolean;
  /** Which files they can add, e.g. ".csv,.pdf". */
  accept?: string;
  /** Adds Try again when the conversation didn't load. */
  onReload?: () => void;
  variant?: ChatInterfaceVariant;
  size?: ChatInterfaceSize;
  status?: ChatInterfaceStatus;
  tokens?: Partial<ChatInterfaceTokens>;
  className?: string;
}
