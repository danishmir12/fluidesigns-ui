"use client";

/**
 * A deployment console composed from the four kit components. Picking a model
 * on the floor plan swaps everything below it. Rolling back the failing version
 * clears its warning on the plan, writes a line to the log and stops the errors.
 */
import { useRef, useState } from "react";
import { LiveLogs } from "@/library/live-logs/live-logs";
import { ModelPlacement } from "@/library/model-placement/model-placement";
import { TrafficSplit } from "@/library/traffic-split/traffic-split";
import { TrustCheck } from "@/library/trust-check/trust-check";
import type { LogEntry } from "@/library/live-logs/types";
import type { TrafficShares } from "@/library/traffic-split/types";
import { attestationFor, layersFor, logsFor, MODELS, nextLines, NOW, ORGANISATION, REQUESTS, SITES, trafficLine, VERSIONS, WARD_NOTES_RECOVERED } from "./sample-data";
import "./deployment-console-screen.css";

export function DeploymentConsoleScreen() {
  const [modelId, setModelId] = useState(MODELS[0].id);
  const [shares, setShares] = useState<Record<string, TrafficShares>>({});
  const [changes, setChanges] = useState<Record<string, LogEntry[]>>({});
  const step = useRef(0);

  const recovered = shares["ward-notes"]?.["wn-24"] === 0;
  const models = MODELS.map((m) => (m.id === "ward-notes" && recovered ? WARD_NOTES_RECOVERED : m));
  const model = models.find((m) => m.id === modelId) ?? models[0];
  const versions = VERSIONS[modelId].map((v) => ({ ...v, share: shares[modelId]?.[v.id] ?? v.share }));

  return (
    <div className="fddc">
      <header className="fddc-head">
        <h2>{ORGANISATION.name}</h2>
        <p>{ORGANISATION.meta}</p>
      </header>
      <ModelPlacement sites={SITES} models={models} selectedId={modelId} onSelect={(id) => id && setModelId(id)} />
      <h3 className="fddc-model">{model.name}</h3>
      {/* Keyed by model, so each one keeps its own filters and drafts. */}
      <div className="fddc-main" key={modelId}>
        <TrafficSplit
          versions={versions}
          tokens={{ rowHeight: 86 }}
          requestsPerMinute={REQUESTS[modelId]}
          onApply={async (next) => {
            // Stand-in for the request that moves traffic.
            await new Promise((r) => setTimeout(r, 500));
            step.current += 1;
            const said = VERSIONS[modelId].filter((v) => next[v.id] > 0).map((v) => `${next[v.id]}% to ${v.label}`);
            const line = trafficLine(step.current, `Moved traffic: ${said.join(", ")}`);
            setShares((all) => ({ ...all, [modelId]: next }));
            setChanges((all) => ({ ...all, [modelId]: [...(all[modelId] ?? []), line] }));
          }}
        />
        <TrustCheck
          attestation={attestationFor(modelId)}
          layers={layersFor(modelId)}
          now={NOW}
          onCheck={async () => {
            // Stand-in for asking the machine for a fresh report.
            await new Promise((r) => setTimeout(r, 1200));
            return attestationFor(modelId, NOW);
          }}
        />
        <div className="fddc-logs">
          <LiveLogs
            entries={[...logsFor(modelId), ...(changes[modelId] ?? [])]}
            onPoll={() => {
              step.current += 1;
              return nextLines(modelId, step.current, shares[modelId]);
            }}
          />
        </div>
      </div>
    </div>
  );
}
