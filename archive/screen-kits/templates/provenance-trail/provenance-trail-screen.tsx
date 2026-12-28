"use client";

/**
 * A provenance screen composed from the four kit components. They share one
 * story: a step's consent chip opens that version in the licence record, and
 * building an evidence pack is itself written to the access ledger.
 */
import { useState } from "react";
import { AccessLedger } from "@/library/access-ledger/access-ledger";
import { EvidencePack } from "@/library/evidence-pack/evidence-pack";
import { LicenceRecord } from "@/library/licence-record/licence-record";
import { TransformationTrail } from "@/library/transformation-trail/transformation-trail";
import type { AccessEntry } from "@/library/access-ledger/types";
import { ACCESS, CONSENT_VERSIONS, CONTRIBUTORS, DATASET, LEDGER_FROM, LICENCE, RECIPIENT, SECTIONS, SIGNED_BY, STEPS, SUPPLIER, TODAY, VIEWER } from "./sample-data";
import "./provenance-trail-screen.css";

export function ProvenanceTrailScreen() {
  const [versionId, setVersionId] = useState(CONSENT_VERSIONS[CONSENT_VERSIONS.length - 1].id);
  const [entries, setEntries] = useState<AccessEntry[]>(ACCESS);

  return (
    <div className="fdpt">
      <header className="fdpt-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={DATASET.thumbnail} alt="" />
        <div>
          <h2>{DATASET.name}</h2>
          <p>{DATASET.meta}</p>
        </div>
      </header>
      <div className="fdpt-main">
        <TransformationTrail steps={STEPS} unit="clips" defaultOpenId="deidentify" onOpenConsent={setVersionId} />
        <div className="fdpt-side">
          <LicenceRecord supplier={SUPPLIER} licence={LICENCE} versions={CONSENT_VERSIONS} contributors={CONTRIBUTORS} versionId={versionId} onVersionChange={setVersionId} asOf={TODAY} />
          <EvidencePack
            variant="panel"
            subject={DATASET.name}
            sections={SECTIONS}
            recipient={RECIPIENT}
            signedBy={SIGNED_BY}
            asOf={TODAY}
            onBuild={async (options) => {
              // Stand-in for the request that builds the file.
              await new Promise((r) => setTimeout(r, 900));
              setEntries((all) => [
                {
                  id: `pack-${all.length}`,
                  at: `${TODAY}T10:12:00Z`,
                  person: VIEWER,
                  action: "exported",
                  target: "Evidence pack",
                  amount: `${options.sections.length} parts, ${options.format.toUpperCase()}`,
                  purpose: `For ${RECIPIENT.firm}`,
                  details: [
                    { label: "Names", value: options.redactNames ? "Blacked out" : "Shown" },
                    { label: "Link works for", value: `${options.linkDays} days` },
                  ],
                },
                ...all,
              ]);
              return { fileName: `kitchen-actions-v4-evidence.${options.format === "pdf" ? "pdf" : "zip"}`, hash: "c81f…04be", url: "https://example.com/evidence/ka4" };
            }}
          />
        </div>
      </div>
      <AccessLedger entries={entries} from={LEDGER_FROM} to={TODAY} />
    </div>
  );
}
