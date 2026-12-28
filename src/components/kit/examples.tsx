"use client";

import { AnnotationReviewScreen } from "@/templates/annotation-review/annotation-review-screen";
import { AgentRunScreen } from "@/templates/agent-run/agent-run-screen";
import { DeploymentConsoleScreen } from "@/templates/deployment-console/deployment-console-screen";
import { SecurityAccessScreen } from "@/templates/security-access/security-access-screen";
import { ProvenanceTrailScreen } from "@/templates/provenance-trail/provenance-trail-screen";
import { UsageCostScreen } from "@/templates/usage-cost/usage-cost-screen";

/** Example screens per screen type. */
export const EXAMPLES: Record<string, { Screen: () => React.ReactNode; component: string; note: string }> = {
  "annotation-review": {
    Screen: AnnotationReviewScreen,
    component: "AnnotationReviewScreen",
    note: "One clip, three annotators, seven spans. Click a segment on the timeline, then Accept, Fix or Reject it. Zoom the timeline to check short spans. Turn on auto-advance in the queue bar to jump to the next open span after each decision.",
  },
  "provenance-trail": {
    Screen: ProvenanceTrailScreen,
    component: "ProvenanceTrailScreen",
    note: "One licensed dataset, start to finish. Step through the consent versions, open a step to see why clips were left out, drag across the days in the ledger. Build an evidence pack and it appears in the ledger as a new entry.",
  },
  "deployment-console": {
    Screen: DeploymentConsoleScreen,
    component: "DeploymentConsoleScreen",
    note: "One hospital group, five models. Ward notes has a new version that fails on long notes: find the errors in the logs, then roll it back and watch the warning clear on the floor plan. Pick another model and everything below follows.",
  },
  "security-access": {
    Screen: SecurityAccessScreen,
    component: "SecurityAccessScreen",
    note: "One hospital group running private models inside the EU. Pick data on the map, change a role, rotate a key, type an email to see how that person signs in. Every change you make is written to the audit log, so the export at the bottom counts it.",
  },
  "usage-cost": {
    Screen: UsageCostScreen,
    component: "UsageCostScreen",
    note: "One company's December. Drag the limit and the forecast and the alerts follow it. Open a model, team or feature to see only its spend in the forecast. Point at the marked day to see what went wrong.",
  },
  "agent-run": {
    Screen: AgentRunScreen,
    component: "AgentRunScreen",
    note: "One run, paused before the first booking. Press Resume to let it carry on, or take over and do a step yourself. Pick another sailing in the reasoning before it books. The run plays at four times its real speed.",
  },
};
