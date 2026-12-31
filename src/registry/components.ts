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
import { accessTableDefinition } from "@/library/access-table/definition";
import { signInRulesDefinition } from "@/library/sign-in-rules/definition";
import { modelPlaygroundDefinition } from "@/library/model-playground/definition";
import { usageCostDefinition } from "@/library/usage-cost/definition";
import { chatInterfaceDefinition } from "@/library/chat-interface/definition";
import { documentReviewGridDefinition } from "@/library/document-review-grid/definition";
import { agentBuilderDefinition } from "@/library/agent-builder/definition";
import { agentRunDefinition } from "@/library/agent-run/definition";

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
  accessTableDefinition,
  signInRulesDefinition,
  deploymentConsoleDefinition,
  modelCatalogDefinition,
  modelPlaygroundDefinition,
  usageCostDefinition,
  chatInterfaceDefinition,
  documentReviewGridDefinition,
  agentBuilderDefinition,
  agentRunDefinition,
] as ComponentDefinition<Config>[];

/** The same, keyed by URL slug. */
export const COMPONENTS: Record<string, ComponentDefinition<Config>> = Object.fromEntries(DEFINITIONS.map((d) => [d.slug, d]));
