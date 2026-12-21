/**
 * "numbered": Previous, page numbers with gaps, Next.
 * "compact": icon arrows around the page numbers.
 * "simple": arrows and "Page 3 of 12", for narrow spaces.
 */
export type PaginationVariant = "numbered" | "compact" | "simple";

export type PaginationSize = "sm" | "md" | "lg";

export interface PaginationTokens {
  /** Button height (and minimum width) in px. */
  height: number;
  fontSize: number;
  radius: number;
  textColor: string;
  mutedColor: string;
  /** Border of the current page and of the Previous / Next buttons. */
  borderColor: string;
  /** Fill of the current page. */
  activeBackground: string;
  hoverBackground: string;
  accent: string;
}

export interface PaginationProps {
  /** Current page, 1-based. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Pages shown on each side of the current one. Default 1. */
  siblingCount?: number;
  variant?: PaginationVariant;
  size?: PaginationSize;
  disabled?: boolean;
  /** Labels for the step buttons. */
  previousLabel?: string;
  nextLabel?: string;
  tokens?: Partial<PaginationTokens>;
  className?: string;
  "aria-label"?: string;
}
