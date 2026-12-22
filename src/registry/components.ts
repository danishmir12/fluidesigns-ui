import type { ComponentDefinition, Config } from "./types";
import { annotationPlayerDefinition } from "@/library/annotation-player/definition";
import { labelTimelineDefinition } from "@/library/label-timeline/definition";
import { reviewDecisionDefinition } from "@/library/review-decision/definition";
import { agreementMeterDefinition } from "@/library/agreement-meter/definition";
import { guidelineCardDefinition } from "@/library/guideline-card/definition";
import { reviewQueueBarDefinition } from "@/library/review-queue-bar/definition";
import { licenceRecordDefinition } from "@/library/licence-record/definition";
import { transformationTrailDefinition } from "@/library/transformation-trail/definition";
import { accessLedgerDefinition } from "@/library/access-ledger/definition";
import { evidencePackDefinition } from "@/library/evidence-pack/definition";
import { modelPlacementDefinition } from "@/library/model-placement/definition";
import { trustCheckDefinition } from "@/library/trust-check/definition";
import { trafficSplitDefinition } from "@/library/traffic-split/definition";
import { liveLogsDefinition } from "@/library/live-logs/definition";

/** The Annotation review kit, in the order a review screen reads. */
export const ANNOTATION_REVIEW_KIT = [
  reviewQueueBarDefinition,
  annotationPlayerDefinition,
  labelTimelineDefinition,
  reviewDecisionDefinition,
  guidelineCardDefinition,
  agreementMeterDefinition,
];

/** The Provenance and licence trail kit, in the order a lawyer asks: may we use it, what was done to it, who touched it, can I have a copy. */
export const PROVENANCE_TRAIL_KIT = [licenceRecordDefinition, transformationTrailDefinition, accessLedgerDefinition, evidencePackDefinition];

/** The Deployment console kit: where it runs, whether to trust it, which version, what it is doing. */
export const DEPLOYMENT_CONSOLE_KIT = [modelPlacementDefinition, trustCheckDefinition, trafficSplitDefinition, liveLogsDefinition];

const all = [...ANNOTATION_REVIEW_KIT, ...PROVENANCE_TRAIL_KIT, ...DEPLOYMENT_CONSOLE_KIT] as ComponentDefinition<Config>[];

/** Fully implemented components, keyed by their URL slug. */
export const COMPONENTS: Record<string, ComponentDefinition<Config>> = Object.fromEntries(all.map((d) => [d.slug, d]));
