"use client";

/**
 * An annotation review screen composed from the seven kit components. Every
 * piece shares one clock and one selection: pick a segment on the timeline
 * and the player seeks to it, the votes, decision and guideline follow, and
 * the queue bar counts the decision.
 */
import { useMemo, useState } from "react";
import { AgreementMeter } from "@/library/agreement-meter/agreement-meter";
import { AnnotationPlayer } from "@/library/annotation-player/annotation-player";
import { AnnotatorVotes } from "@/library/annotator-votes/annotator-votes";
import { GuidelineCard } from "@/library/guideline-card/guideline-card";
import { LabelTimeline, formatTimecode } from "@/library/label-timeline/label-timeline";
import { ReviewDecision } from "@/library/review-decision/review-decision";
import { ReviewQueueBar } from "@/library/review-queue-bar/review-queue-bar";
import type { ReviewDecisionValue } from "@/library/review-decision/types";
import type { TimelineSegment, TimelineTrack } from "@/library/label-timeline/types";
import { CLIP, GUIDELINES, LABELS, PEOPLE, REVIEWER, SPANS, majority } from "./sample-data";
import "./annotation-review-screen.css";

const colorOf = (id: string | null) => LABELS.find((l) => l.id === id)?.color ?? "#71768a";
const nameOf = (id: string | null) => LABELS.find((l) => l.id === id)?.name ?? "No consensus";

const TRACKS: TimelineTrack[] = [
  { id: "consensus", name: "Consensus", subtitle: "Majority of 3", kind: "consensus" },
  ...PEOPLE.map((p) => ({ id: p.id, name: p.name, subtitle: p.role, avatarUrl: p.avatarUrl })),
];

/** Agreement with the consensus over each person's last 200 items. */
const PEOPLE_AGREEMENT = [0.91, 0.58, 0.82];
const SECONDS: Record<string, number[]> = { ao: [12, 9, 38, 21, 16, 31, 8], kw: [6, 7, 11, 14, 9, 12, 5], lr: [15, 13, 44, 26, 19, 36, 10] };

export function AnnotationReviewScreen() {
  const [time, setTime] = useState(SPANS[2].start + 0.6);
  const [playing, setPlaying] = useState(false);
  const [selectedId, setSelectedId] = useState(SPANS[2].id);
  const [decisions, setDecisions] = useState<Record<string, ReviewDecisionValue>>({});
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [index, setIndex] = useState(CLIP.index);
  const [status, setStatus] = useState<"ready" | "submitting" | "submitted">("ready");

  const span = SPANS.find((s) => s.id === selectedId) ?? SPANS[0];
  const consensus = majority(span.votes);
  const decided = decisions[span.id];
  const guideLabel = decided?.label ?? consensus.label ?? Object.values(span.votes).find(Boolean) ?? "idle";
  const guide = GUIDELINES[guideLabel];

  const segments = useMemo<TimelineSegment[]>(
    () =>
      SPANS.flatMap((s) => {
        const m = majority(s.votes);
        const d = decisions[s.id];
        return [
          { id: s.id, trackId: "consensus", start: s.start, end: s.end, label: d?.label ?? m.label, flagged: m.agree < m.total && !d, status: d?.type },
          ...PEOPLE.map((p) => ({ id: `${s.id}:${p.id}`, trackId: p.id, start: s.start, end: s.end, label: s.votes[p.id], flagged: !!m.label && !!s.votes[p.id] && s.votes[p.id] !== m.label })),
        ];
      }),
    [decisions],
  );

  const counts = {
    accepted: Object.values(decisions).filter((d) => d.type === "accepted").length,
    fixed: Object.values(decisions).filter((d) => d.type === "fixed").length,
    rejected: Object.values(decisions).filter((d) => d.type === "rejected").length,
    total: SPANS.length,
  };
  const agreement = SPANS.reduce((a, s) => a + majority(s.votes).agree / majority(s.votes).total, 0) / SPANS.length;

  const select = (id: string) => {
    const s = SPANS.find((x) => x.id === id);
    if (!s) return;
    setSelectedId(id);
    setTime(s.start);
  };
  // While playing, the selection follows the playhead.
  const onTime = (t: number) => {
    setTime(t);
    const at = SPANS.find((s) => t >= s.start && t < s.end);
    if (playing && at && at.id !== selectedId) setSelectedId(at.id);
  };
  const decide = (d: ReviewDecisionValue) => {
    const next = { ...decisions, [span.id]: d };
    setDecisions(next);
    if (autoAdvance) {
      const after = SPANS.slice(SPANS.indexOf(span) + 1).concat(SPANS).find((s) => !next[s.id]);
      if (after) window.setTimeout(() => select(after.id), 450);
    }
  };
  const undo = () =>
    setDecisions((all) => {
      const rest = { ...all };
      delete rest[span.id];
      return rest;
    });
  const submit = () => {
    setStatus("submitting");
    window.setTimeout(() => setStatus("submitted"), 900);
  };
  const nextItem = () => {
    setIndex((i) => Math.min(CLIP.total, i + 1));
    setDecisions({});
    setStatus("ready");
    select(SPANS[0].id);
  };

  return (
    <div className="fdars">
      <ReviewQueueBar
        title={CLIP.title}
        meta={`${CLIP.dataset} · ${CLIP.meta}`}
        index={index}
        total={CLIP.total}
        counts={counts}
        reviewer={{ name: REVIEWER.name, avatarUrl: REVIEWER.avatarUrl }}
        elapsed={96}
        autoAdvance={autoAdvance}
        onAutoAdvanceChange={setAutoAdvance}
        onPrevious={() => setIndex((i) => Math.max(1, i - 1))}
        onNext={nextItem}
        onRequeue={nextItem}
        onSubmit={status === "submitted" ? nextItem : submit}
        status={status}
      />

      <div className="fdars-main">
        <div className="fdars-work">
          <AnnotationPlayer
            duration={CLIP.duration}
            poster={CLIP.poster}
            title={CLIP.title}
            boxes={SPANS.filter((s) => s.box).map((s, i) => {
              const l = decisions[s.id]?.label ?? majority(s.votes).label ?? Object.values(s.votes).find(Boolean) ?? "idle";
              return { id: s.id, label: nameOf(l), color: colorOf(l), ...s.box!, confidence: [0.94, 0.71, 0.97, 0.66][i % 4], from: s.start, to: s.end };
            })}
            selectedBoxId={span.id}
            markers={SPANS.map((s) => ({ start: s.start, end: s.end, color: colorOf(decisions[s.id]?.label ?? majority(s.votes).label) }))}
            currentTime={time}
            onTimeChange={onTime}
            playing={playing}
            onPlayingChange={setPlaying}
          />
          <LabelTimeline
            duration={CLIP.duration}
            labels={LABELS}
            tracks={TRACKS}
            segments={segments}
            currentTime={time}
            onSeek={onTime}
            selectedId={span.id}
            onSelect={(s) => select(s.id.split(":")[0])}
          />
        </div>

        <aside className="fdars-side" aria-label="Review">
          <div className="fdars-card">
            <div className="fdars-span">
              <span className="fdars-span-label" style={{ ["--seg" as string]: colorOf(consensus.label) }}>
                <i aria-hidden />
                {nameOf(consensus.label)}
              </span>
              <span className="fdars-span-time">
                {formatTimecode(span.start)} – {formatTimecode(span.end)}
              </span>
              <span className="fdars-span-index">
                {SPANS.indexOf(span) + 1} of {SPANS.length}
              </span>
            </div>
            <ReviewDecision
              key={span.id}
              labels={LABELS}
              currentLabel={consensus.label}
              value={decided ?? null}
              onDecide={decide}
              onUndo={undo}
              status={status === "ready" ? "ready" : "disabled"}
            />
          </div>
          <AnnotatorVotes
            title="Who said what"
            votes={PEOPLE.map((p) => ({
              id: p.id,
              name: p.name,
              avatarUrl: p.avatarUrl,
              role: p.role,
              label: span.votes[p.id],
              confidence: span.votes[p.id] ? 0.55 + ((p.name.length * 7 + span.start * 10) % 40) / 100 : undefined,
              seconds: SECONDS[p.id][SPANS.indexOf(span)],
            }))}
            labels={LABELS}
            consensus={consensus.label}
            size="sm"
          />
          {guide && (
            <GuidelineCard
              label={{ name: nameOf(guideLabel), color: colorOf(guideLabel) }}
              rule={guide.rule}
              version="v4.1"
              body={guide.body}
              examples={[
                { kind: "do", text: guide.do },
                { kind: "dont", text: guide.dont },
              ]}
              collapsible
              variant="callout"
              size="sm"
            />
          )}
          <AgreementMeter
            value={agreement}
            label="Item agreement"
            caption={`${PEOPLE.length} annotators, ${SPANS.length} spans`}
            metric={{ name: "Fleiss' κ", value: "0.61" }}
            target={0.8}
            people={PEOPLE.map((p, i) => ({ id: p.id, name: p.name, avatarUrl: p.avatarUrl, value: PEOPLE_AGREEMENT[i] }))}
            variant="bar"
            size="sm"
          />
        </aside>
      </div>
    </div>
  );
}
