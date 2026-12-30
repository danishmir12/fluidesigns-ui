import type { ComponentDefinition, Config } from "./types";
import { videoAnnotationDefinition } from "@/library/video-annotation/definition";
import { callTimelineDefinition, labelTimelineDefinition } from "@/library/label-timeline/definition";
import { agreementMeterDefinition } from "@/library/agreement-meter/definition";
import { transformationTrailDefinition } from "@/library/transformation-trail/definition";
import { datasetTableDefinition } from "@/library/dataset-table/definition";
import { dataTableDefinition } from "@/library/data-table/definition";
import { auditLogDefinition } from "@/library/audit-log/definition";
import { deploymentConsoleDefinition } from "@/library/deployment-console/definition";
import { modelCatalogDefinition } from "@/library/model-catalog/definition";
import { securityAccessDefinition } from "@/library/security-access/definition";

/** Every component's definition, in the order of LIBRARY in navigation.ts. */
export const DEFINITIONS = [
  videoAnnotationDefinition,
  labelTimelineDefinition,
  callTimelineDefinition,
  agreementMeterDefinition,
  transformationTrailDefinition,
  datasetTableDefinition,
  dataTableDefinition,
  auditLogDefinition,
  deploymentConsoleDefinition,
  modelCatalogDefinition,
  securityAccessDefinition,
] as ComponentDefinition<Config>[];

/** The same, keyed by URL slug. */
export const COMPONENTS: Record<string, ComponentDefinition<Config>> = Object.fromEntries(DEFINITIONS.map((d) => [d.slug, d]));
