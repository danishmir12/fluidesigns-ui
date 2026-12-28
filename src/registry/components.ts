import type { ComponentDefinition, Config } from "./types";
import { videoAnnotationDefinition } from "@/library/video-annotation/definition";
import { callTimelineDefinition, labelTimelineDefinition } from "@/library/label-timeline/definition";
import { agreementMeterDefinition } from "@/library/agreement-meter/definition";
import { transformationTrailDefinition } from "@/library/transformation-trail/definition";

/** Every component's definition, in the order of LIBRARY in navigation.ts. */
export const DEFINITIONS = [
  videoAnnotationDefinition,
  labelTimelineDefinition,
  callTimelineDefinition,
  agreementMeterDefinition,
  transformationTrailDefinition,
] as ComponentDefinition<Config>[];

/** The same, keyed by URL slug. */
export const COMPONENTS: Record<string, ComponentDefinition<Config>> = Object.fromEntries(DEFINITIONS.map((d) => [d.slug, d]));
