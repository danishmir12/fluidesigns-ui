import type { ComponentDefinition, Config } from "./types";
import { annotationPlayerDefinition } from "@/library/annotation-player/definition";
import { labelTimelineDefinition } from "@/library/label-timeline/definition";
import { reviewDecisionDefinition } from "@/library/review-decision/definition";
import { agreementMeterDefinition } from "@/library/agreement-meter/definition";
import { annotatorVotesDefinition } from "@/library/annotator-votes/definition";
import { guidelineCardDefinition } from "@/library/guideline-card/definition";
import { reviewQueueBarDefinition } from "@/library/review-queue-bar/definition";

/** The Annotation review kit, in the order a review screen reads. */
export const ANNOTATION_REVIEW_KIT = [
  reviewQueueBarDefinition,
  annotationPlayerDefinition,
  labelTimelineDefinition,
  annotatorVotesDefinition,
  reviewDecisionDefinition,
  guidelineCardDefinition,
  agreementMeterDefinition,
];

const all = [...ANNOTATION_REVIEW_KIT] as ComponentDefinition<Config>[];

/** Fully implemented components, keyed by their URL slug. */
export const COMPONENTS: Record<string, ComponentDefinition<Config>> = Object.fromEntries(all.map((d) => [d.slug, d]));
