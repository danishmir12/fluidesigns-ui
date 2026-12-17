import type { ComponentDefinition, Config } from "./types";
import { dataTableDefinition } from "@/library/data-table/definition";
import { modalDefinition } from "@/library/modal/definition";

/** Fully implemented components, keyed by their URL slug. */
export const COMPONENTS: Record<string, ComponentDefinition<Config>> = {
  [dataTableDefinition.slug]: dataTableDefinition as unknown as ComponentDefinition<Config>,
  [modalDefinition.slug]: modalDefinition as unknown as ComponentDefinition<Config>,
};
