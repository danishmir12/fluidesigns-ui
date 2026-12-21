import type { CSSProperties } from "react";
import { Clock3, Sparkles } from "lucide-react";
import type { AnnotatorVotesProps, AnnotatorVotesSize, AnnotatorVotesTokens, AnnotatorVotesVariant, Vote, VoteLabel } from "./types";
import "./annotator-votes.css";

export const ANNOTATOR_VOTES_BASE_TOKENS: AnnotatorVotesTokens = {
  radius: 12,
  padding: 12,
  fontSize: 13,
  avatarSize: 28,
  background: "#ffffff",
  surface: "#f5f6f8",
  borderColor: "#e9e9eb",
  textColor: "#181d27",
  mutedColor: "#717680",
  flagColor: "#e0612f",
};

export const ANNOTATOR_VOTES_SIZES: Record<AnnotatorVotesSize, Partial<AnnotatorVotesTokens>> = {
  sm: { padding: 9, fontSize: 12, avatarSize: 22 },
  md: { padding: 12, fontSize: 13, avatarSize: 28 },
  lg: { padding: 16, fontSize: 14, avatarSize: 34 },
};

export const ANNOTATOR_VOTES_VARIANTS: Record<AnnotatorVotesVariant, { label: string; description: string }> = {
  list: { label: "List", description: "A row per person with confidence and time" },
  grouped: { label: "Grouped", description: "A bar per label, like poll results" },
  stack: { label: "Stack", description: "Avatars stacked on each label chip" },
};

export function resolveAnnotatorVotesTokens(size: AnnotatorVotesSize = "md", overrides?: Partial<AnnotatorVotesTokens>): AnnotatorVotesTokens {
  return { ...ANNOTATOR_VOTES_BASE_TOKENS, ...ANNOTATOR_VOTES_SIZES[size], ...overrides };
}

export function annotatorVotesTokensToStyle(t: Partial<AnnotatorVotesTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdav-radius": px(t.radius),
    "--fdav-pad": px(t.padding),
    "--fdav-font": px(t.fontSize),
    "--fdav-avatar": px(t.avatarSize),
    "--fdav-bg": t.background,
    "--fdav-surface": t.surface,
    "--fdav-border": t.borderColor,
    "--fdav-text": t.textColor,
    "--fdav-muted": t.mutedColor,
    "--fdav-flag": t.flagColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function Avatar({ vote }: { vote: Vote }) {
  return (
    <span className="fdav-avatar" data-kind={vote.kind ?? "person"} title={vote.name} aria-hidden>
      {vote.kind === "model" ? (
        <Sparkles />
      ) : vote.avatarUrl ? (
        // Plain <img>: the library stays framework-free.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={vote.avatarUrl} alt="" />
      ) : (
        initials(vote.name)
      )}
    </span>
  );
}

function Chip({ label }: { label?: VoteLabel }) {
  return label ? (
    <span className="fdav-chip" style={{ ["--seg" as string]: label.color }}>
      <i aria-hidden />
      {label.name}
    </span>
  ) : (
    <span className="fdav-chip" data-skipped>
      Skipped
    </span>
  );
}

export function AnnotatorVotes({
  votes,
  labels,
  consensus,
  title = "Votes",
  showConfidence = true,
  showTime = true,
  variant = "list",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AnnotatorVotesProps) {
  const t = resolveAnnotatorVotesTokens(size, tokens);
  const labelOf = (id: string | null) => labels.find((l) => l.id === id);
  const differs = (v: Vote) => !!consensus && !!v.label && v.label !== consensus;
  const loading = status === "loading";
  const voted = votes.filter((v) => v.label);
  const groups = labels
    .map((l) => ({ label: l, people: votes.filter((v) => v.label === l.id) }))
    .filter((g) => g.people.length)
    .sort((a, b) => b.people.length - a.people.length);
  const skipped = votes.filter((v) => !v.label);
  const summary = consensus ? `${votes.filter((v) => v.label === consensus).length} of ${votes.length} agree` : voted.length ? "No consensus" : "";

  return (
    <section
      className={className ? `fdav ${className}` : "fdav"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={annotatorVotesTokensToStyle(t)}
      aria-label={title}
      aria-busy={loading || undefined}
    >
      <header className="fdav-head">
        <h3 className="fdav-title">{title}</h3>
        {!loading && summary && (
          <span className="fdav-summary" data-split={!consensus || undefined}>
            {summary}
          </span>
        )}
      </header>

      {loading ? (
        <ul className="fdav-list">
          {[0, 1, 2].map((i) => (
            <li key={i} className="fdav-row">
              <span className="fdav-avatar fdav-skel" />
              <span className="fdav-skel fdav-skel--line" />
            </li>
          ))}
        </ul>
      ) : variant === "list" ? (
        <ul className="fdav-list">
          {votes.map((v) => (
            <li key={v.id} className="fdav-row" data-differs={differs(v) || undefined}>
              <Avatar vote={v} />
              <span className="fdav-who">
                <span className="fdav-name">{v.name}</span>
                {(v.role || (showTime && v.seconds !== undefined) || differs(v)) && (
                  <span className="fdav-sub">
                    {differs(v) && <span className="fdav-flag">differs</span>}
                    {v.role && <span className="fdav-role">{v.role}</span>}
                    {showTime && v.seconds !== undefined && (
                      <span className="fdav-time">
                        <Clock3 aria-hidden />
                        {v.seconds < 60 ? `${Math.round(v.seconds)}s` : `${Math.floor(v.seconds / 60)}m ${Math.round(v.seconds % 60)}s`}
                      </span>
                    )}
                  </span>
                )}
              </span>
              {showConfidence && v.confidence !== undefined && v.label && (
                <span className="fdav-conf" title={`${Math.round(v.confidence * 100)}% sure`}>
                  <span className="fdav-conf-bar" aria-hidden>
                    <span style={{ width: `${v.confidence * 100}%` }} />
                  </span>
                  {Math.round(v.confidence * 100)}%
                </span>
              )}
              <span className="fdav-vote">
                <Chip label={labelOf(v.label)} />
              </span>
            </li>
          ))}
        </ul>
      ) : variant === "grouped" ? (
        <ul className="fdav-groups">
          {groups.map((g) => (
            <li key={g.label.id} style={{ ["--seg" as string]: g.label.color }} data-consensus={g.label.id === consensus || undefined}>
              <div className="fdav-group-head">
                <Chip label={g.label} />
                <span className="fdav-avatars">
                  {g.people.map((p) => (
                    <Avatar key={p.id} vote={p} />
                  ))}
                </span>
                <span className="fdav-share">{Math.round((g.people.length / votes.length) * 100)}%</span>
              </div>
              <span className="fdav-bar" aria-hidden>
                <span style={{ width: `${(g.people.length / votes.length) * 100}%` }} />
              </span>
            </li>
          ))}
          {skipped.length > 0 && (
            <li className="fdav-skipped">
              {skipped.map((s) => s.name.split(" ")[0]).join(", ")} skipped
            </li>
          )}
        </ul>
      ) : (
        <div className="fdav-stack">
          {groups.map((g) => (
            <span key={g.label.id} className="fdav-stack-item" style={{ ["--seg" as string]: g.label.color }} data-consensus={g.label.id === consensus || undefined}>
              <span className="fdav-avatars">
                {g.people.map((p) => (
                  <Avatar key={p.id} vote={p} />
                ))}
              </span>
              <Chip label={g.label} />
            </span>
          ))}
          {skipped.length > 0 && (
            <span className="fdav-stack-item" data-skipped>
              <span className="fdav-avatars">
                {skipped.map((p) => (
                  <Avatar key={p.id} vote={p} />
                ))}
              </span>
              <Chip />
            </span>
          )}
        </div>
      )}
    </section>
  );
}
