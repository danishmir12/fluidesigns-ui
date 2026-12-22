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
import { signOnPolicyDefinition } from "@/library/sign-on-policy/definition";
import { roleMatrixDefinition } from "@/library/role-matrix/definition";
import { residencyMapDefinition } from "@/library/residency-map/definition";
import { keyCustodyDefinition } from "@/library/key-custody/definition";
import { certificationShelfDefinition } from "@/library/certification-shelf/definition";
import { auditExportDefinition } from "@/library/audit-export/definition";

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

/** The Security and access kit, in the order a security reviewer asks: who gets in, what may they do, where is the data, who holds the keys, who checked, can I have the log. */
export const SECURITY_ACCESS_KIT = [signOnPolicyDefinition, roleMatrixDefinition, residencyMapDefinition, keyCustodyDefinition, certificationShelfDefinition, auditExportDefinition];

const all = [...ANNOTATION_REVIEW_KIT, ...PROVENANCE_TRAIL_KIT, ...SECURITY_ACCESS_KIT] as ComponentDefinition<Config>[];

/** Fully implemented components, keyed by their URL slug. */
export const COMPONENTS: Record<string, ComponentDefinition<Config>> = Object.fromEntries(all.map((d) => [d.slug, d]));
