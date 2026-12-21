import type { ComponentDefinition, Config } from "./types";
import { annotationReviewDefinition } from "@/library/annotation-review/definition";

const all = [annotationReviewDefinition] as unknown as ComponentDefinition<Config>[];

/** Fully implemented screens, keyed by their URL slug. */
export const COMPONENTS: Record<string, ComponentDefinition<Config>> = Object.fromEntries(all.map((d) => [d.slug, d]));
