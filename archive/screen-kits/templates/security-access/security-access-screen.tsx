"use client";

/**
 * A security page composed from the six kit components. Everything a person
 * changes here (the sign-on rule, a role, a key, an export) is written to the
 * audit log, so the export at the bottom always includes it.
 */
import { useState } from "react";
import { AuditExport } from "@/library/audit-export/audit-export";
import { CertificationShelf } from "@/library/certification-shelf/certification-shelf";
import { KeyCustody } from "@/library/key-custody/key-custody";
import { ResidencyMap } from "@/library/residency-map/residency-map";
import { RoleMatrix } from "@/library/role-matrix/role-matrix";
import { SignOnPolicy } from "@/library/sign-on-policy/sign-on-policy";
import type { AuditEvent } from "@/library/audit-export/types";
import { AUDIT_CATEGORIES, AUDIT_EVENTS, CERTIFICATIONS, DOMAINS, KEYS, nextFingerprint, PEOPLE, PERMISSIONS, PROVIDER, RESIDENCY, ROLES, TODAY, VIEWER_EMAIL, WORKSPACE } from "./sample-data";
import "./security-access-screen.css";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function SecurityAccessScreen() {
  const [events, setEvents] = useState<AuditEvent[]>(AUDIT_EVENTS);
  const log = (category: string, action: string, target: string) =>
    setEvents((all) => {
      const minute = all.length - AUDIT_EVENTS.length;
      return [...all, { id: `new-${minute}`, at: new Date(Date.parse(`${TODAY}T10:00:00Z`) + minute * 60_000).toISOString().replace(".000", ""), actor: VIEWER_EMAIL, action, category, target, result: "allowed", ip: "192.0.2.5" }];
    });
  const labelOf = (id: string) => PERMISSIONS.flatMap((g) => g.permissions).find((p) => p.id === id)?.label ?? id;
  const roleOf = (id: string) => ROLES.find((r) => r.id === id)?.name ?? id;

  return (
    <div className="fdsa">
      <header className="fdsa-head">
        <div>
          <h2>{WORKSPACE.name}</h2>
          <p>{WORKSPACE.meta}</p>
        </div>
      </header>
      <div className="fdsa-body">
        <ResidencyMap {...RESIDENCY.eu} />
        <div className="fdsa-pair">
          <RoleMatrix
            roles={ROLES}
            groups={PERMISSIONS}
            onSave={async (changes) => {
              // Stand-in for the request that saves them.
              await wait(500);
              for (const c of changes) log("access", "role.updated", `${roleOf(c.roleId)}: ${labelOf(c.permissionId)}, ${c.from} to ${c.to}`);
            }}
          />
          <SignOnPolicy
            provider={PROVIDER}
            domains={DOMAINS}
            people={PEOPLE}
            asOf={TODAY}
            defaultEmail={PEOPLE[0].email}
            onRuleChange={(rule) => log("access", "sign_on.updated", `Single sign-on is ${rule}`)}
            onVerifyDomain={async (domain) => {
              await wait(700);
              log("access", "domain.verified", domain.name);
              return true;
            }}
          />
        </div>
        <KeyCustody
          keys={KEYS}
          asOf={TODAY}
          onRotate={async (key) => {
            await wait(600);
            log("keys", "key.rotated", key.name);
            return nextFingerprint(key.fingerprint);
          }}
          onSuspend={async (key, suspended) => {
            await wait(400);
            log("keys", suspended ? "key.suspended" : "key.restored", key.name);
          }}
        />
        <CertificationShelf certifications={CERTIFICATIONS} asOf={TODAY} onRequest={() => wait(500)} />
        <AuditExport variant="split" events={events} categories={AUDIT_CATEGORIES} asOf={TODAY} filePrefix="calder-health-audit" onExported={(file) => log("data", "audit_log.exported", `${file.count} events, ${file.format.toUpperCase()}`)} />
      </div>
    </div>
  );
}
