import type { ComponentDefinition, Config } from "./types";
import { textDefinition } from "@/library/text/definition";
import { buttonDefinition } from "@/library/button/definition";
import { linkDefinition } from "@/library/link/definition";
import { checkboxDefinition } from "@/library/checkbox/definition";
import { searchDefinition } from "@/library/search/definition";
import { paginationDefinition } from "@/library/pagination/definition";
import { chartDefinition } from "@/library/chart/definition";
import { dataTableDefinition } from "@/library/data-table/definition";
import { modalDefinition } from "@/library/modal/definition";
import { metricCardDefinition } from "@/library/metric-card/definition";

const all = [
  textDefinition,
  buttonDefinition,
  linkDefinition,
  checkboxDefinition,
  searchDefinition,
  paginationDefinition,
  chartDefinition,
  dataTableDefinition,
  modalDefinition,
  metricCardDefinition,
] as unknown as ComponentDefinition<Config>[];

/** Fully implemented atoms and molecules, keyed by their URL slug. */
export const COMPONENTS: Record<string, ComponentDefinition<Config>> = Object.fromEntries(all.map((d) => [d.slug, d]));
