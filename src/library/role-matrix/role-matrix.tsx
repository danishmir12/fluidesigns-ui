"use client";

import { useId, useState, type CSSProperties } from "react";
import { Check, Hand, Lock, Minus, TriangleAlert } from "lucide-react";
import type { MatrixPermission, MatrixRole, RoleChange, RoleGrant, RoleMatrixProps, RoleMatrixSize, RoleMatrixTokens, RoleMatrixVariant } from "./types";
import "./role-matrix.css";

export const ROLE_MATRIX_BASE_TOKENS: RoleMatrixTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  rowHeight: 44,
  columnWidth: 96,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e4e7f0",
  textColor: "#181d2e",
  mutedColor: "#646b82",
  accent: "#3450d8",
  askColor: "#96590c",
};

export const ROLE_MATRIX_SIZES: Record<RoleMatrixSize, Partial<RoleMatrixTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, rowHeight: 38, columnWidth: 84 },
  md: { fontSize: 13, padding: 18, radius: 14, rowHeight: 44, columnWidth: 96 },
  lg: { fontSize: 14, padding: 24, radius: 16, rowHeight: 52, columnWidth: 112 },
};

export const ROLE_MATRIX_VARIANTS: Record<RoleMatrixVariant, { label: string; description: string }> = {
  matrix: { label: "Matrix", description: "Every role side by side" },
  single: { label: "One role", description: "Pick a role, read what it can do" },
  compare: { label: "Compare", description: "Two roles, only where they differ" },
};

export function resolveRoleMatrixTokens(size: RoleMatrixSize = "md", overrides?: Partial<RoleMatrixTokens>): RoleMatrixTokens {
  return { ...ROLE_MATRIX_BASE_TOKENS, ...ROLE_MATRIX_SIZES[size], ...overrides };
}

export function roleMatrixTokensToStyle(t: Partial<RoleMatrixTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdpm-radius": px(t.radius),
    "--fdpm-pad": px(t.padding),
    "--fdpm-font": px(t.fontSize),
    "--fdpm-row": px(t.rowHeight),
    "--fdpm-col": px(t.columnWidth),
    "--fdpm-bg": t.background,
    "--fdpm-surface": t.surface,
    "--fdpm-border": t.borderColor,
    "--fdpm-text": t.textColor,
    "--fdpm-muted": t.mutedColor,
    "--fdpm-accent": t.accent,
    "--fdpm-ask": t.askColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const GRANTS: Record<RoleGrant, { word: string; Icon: typeof Check }> = {
  yes: { word: "Allowed", Icon: Check },
  ask: { word: "Needs approval", Icon: Hand },
  no: { word: "Not allowed", Icon: Minus },
};
const NEXT: Record<RoleGrant, RoleGrant> = { no: "ask", ask: "yes", yes: "no" };
const REACH: Record<RoleGrant, number> = { no: 0, ask: 1, yes: 2 };
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
const peopleText = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "person" : "people"}`;
const keyOf = (roleId: string, permissionId: string) => `${roleId}/${permissionId}`;

function Faces({ role }: { role: MatrixRole }) {
  const shown = (role.members ?? []).slice(0, 3);
  if (!shown.length) return null;
  return (
    <span className="fdpm-faces" aria-hidden>
      {shown.map((m) => (
        <span key={m.name}>
          {/* Plain <img>: the library stays framework-free. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {m.avatarUrl ? <img src={m.avatarUrl} alt="" /> : initials(m.name)}
        </span>
      ))}
    </span>
  );
}

export function RoleMatrix({ roles, groups, title = "Roles", onSave, defaultRoleId, variant = "matrix", size = "md", status = "ready", tokens, className }: RoleMatrixProps) {
  const uid = useId();
  const [draft, setDraft] = useState<Record<string, RoleGrant>>({});
  // What was saved in this session, on top of the props.
  const [saved, setSaved] = useState<Record<string, RoleGrant>>({});
  const [saving, setSaving] = useState<"idle" | "saving" | "failed">("idle");
  const [focusRole, setFocusRole] = useState<string | null>(null);
  const firstOpen = roles.find((r) => !r.locked) ?? roles[0];
  const [aId, setA] = useState(defaultRoleId ?? firstOpen?.id);
  const [bId, setB] = useState(roles.find((r) => r.id !== (defaultRoleId ?? firstOpen?.id) && !r.locked)?.id ?? roles[0]?.id);

  const root = {
    className: className ? `fdpm ${className}` : "fdpm",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: roleMatrixTokensToStyle(resolveRoleMatrixTokens(size, tokens)),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <div className="fdpm-head">
          <h3>{title}</h3>
        </div>
        <div className="fdpm-skeleton">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} />
          ))}
        </div>
      </div>
    );
  }

  const before = (role: MatrixRole, p: MatrixPermission): RoleGrant => saved[keyOf(role.id, p.id)] ?? p.grants[role.id] ?? "no";
  const now = (role: MatrixRole, p: MatrixPermission): RoleGrant => draft[keyOf(role.id, p.id)] ?? before(role, p);
  const all = groups.flatMap((g) => g.permissions);

  const changes: (RoleChange & { role: MatrixRole; permission: MatrixPermission })[] = [];
  for (const role of roles)
    for (const permission of all) {
      const from = before(role, permission);
      const to = now(role, permission);
      if (from !== to) changes.push({ role, permission, roleId: role.id, permissionId: permission.id, from, to });
    }
  const touched = [...new Map(changes.map((c) => [c.roleId, c.role])).values()];
  const affected = touched.reduce((n, r) => n + r.count, 0);
  const risky = changes.find((c) => c.permission.sensitive && REACH[c.to] > REACH[c.from]);

  const cycle = (role: MatrixRole, p: MatrixPermission) => {
    const k = keyOf(role.id, p.id);
    setSaving("idle");
    setDraft((d) => {
      const next = NEXT[d[k] ?? before(role, p)];
      const copy = { ...d };
      if (next === before(role, p)) delete copy[k];
      else copy[k] = next;
      return copy;
    });
  };
  const save = async () => {
    setSaving("saving");
    try {
      await onSave?.(changes.map(({ roleId, permissionId, from, to }) => ({ roleId, permissionId, from, to })));
      setSaved((s) => ({ ...s, ...draft }));
      setDraft({});
      setSaving("idle");
    } catch {
      setSaving("failed");
    }
  };

  const cell = (role: MatrixRole, p: MatrixPermission, words = false) => {
    const grant = now(role, p);
    const { word, Icon } = GRANTS[grant];
    const changed = grant !== before(role, p);
    const mark = (
      <>
        <span className="fdpm-dot" data-grant={grant} aria-hidden>
          <Icon />
        </span>
        {words && <span className="fdpm-word">{word}</span>}
      </>
    );
    if (role.locked || status === "readonly")
      return (
        <span className="fdpm-cell" data-locked={role.locked || undefined} role="img" aria-label={word}>
          {mark}
        </span>
      );
    return (
      <button
        type="button"
        className="fdpm-cell"
        data-changed={changed || undefined}
        aria-label={`${role.name}, ${p.label}: ${word}${changed ? ", not saved" : ""}`}
        title={`${word}. Click for ${GRANTS[NEXT[grant]].word.toLowerCase()}`}
        disabled={saving === "saving"}
        onClick={() => cycle(role, p)}
      >
        {mark}
      </button>
    );
  };

  const a = roles.find((r) => r.id === aId) ?? roles[0];
  const b = roles.find((r) => r.id === bId) ?? roles[0];
  const picker = (value: string, set: (id: string) => void, label: string, not?: string) => (
    <select value={value} aria-label={label} onChange={(e) => set(e.target.value)}>
      {roles
        .filter((r) => r.id !== not)
        .map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
    </select>
  );
  const permissionLabel = (p: MatrixPermission) => (
    <>
      {p.label}
      {p.sensitive && <span className="fdpm-sensitive">Sensitive</span>}
    </>
  );
  // Compare uses what is saved, so a row doesn't vanish while it is being edited.
  const visible = (p: MatrixPermission) => variant !== "compare" || before(a, p) !== before(b, p) || now(a, p) !== now(b, p) || now(a, p) !== before(a, p) || now(b, p) !== before(b, p);
  const shownGroups = groups.map((g) => ({ ...g, permissions: g.permissions.filter(visible) })).filter((g) => g.permissions.length);
  const same = all.length - shownGroups.reduce((n, g) => n + g.permissions.length, 0);
  const columns = variant === "matrix" ? roles : [a, b];

  return (
    <section {...root} aria-label={title}>
      <header className="fdpm-head">
        <h3>{title}</h3>
        {variant === "compare" && (
          <p role="status">{same === all.length ? "These two roles are the same" : `${same} of ${all.length} permissions are the same and hidden`}</p>
        )}
        {variant !== "compare" && (
          <ul className="fdpm-key" aria-label="Key">
            {(["yes", "ask", "no"] as const).map((g) => {
              const { word, Icon } = GRANTS[g];
              return (
                <li key={g}>
                  <span className="fdpm-dot" data-grant={g} aria-hidden>
                    <Icon />
                  </span>
                  {word}
                </li>
              );
            })}
          </ul>
        )}
      </header>

      {variant === "single" ? (
        <>
          <div className="fdpm-tabs" role="group" aria-label="Role">
            {roles.map((r) => (
              <button key={r.id} type="button" aria-pressed={r.id === a.id} onClick={() => setA(r.id)}>
                {r.name}
                <span>{r.count}</span>
              </button>
            ))}
          </div>
          <div className="fdpm-list">
            {groups.map((g) => (
              <div key={g.title}>
                <h4>{g.title}</h4>
                <ul>
                  {g.permissions.map((p) => (
                    <li key={p.id}>
                      <span className="fdpm-label">{permissionLabel(p)}</span>
                      {cell(a, p, true)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="fdpm-scroll">
          <table data-focus={focusRole ?? undefined}>
            <thead>
              <tr>
                <th scope="col">
                  <span className="fdpm-hidden">Permission</span>
                </th>
                {columns.map((r, i) => (
                  <th key={`${r.id}-${i}`} scope="col" data-on={focusRole === r.id || undefined}>
                    {variant === "compare" ? (
                      <span className="fdpm-role">
                        {picker(r.id, i ? setB : setA, i ? "Second role" : "First role", i ? a.id : b.id)}
                        <small>{peopleText(r.count)}</small>
                      </span>
                    ) : (
                      <button type="button" className="fdpm-role" aria-pressed={focusRole === r.id} title={`Highlight ${r.name}`} onClick={() => setFocusRole(focusRole === r.id ? null : r.id)}>
                        <Faces role={r} />
                        <span>
                          {r.name}
                          {r.locked && <Lock aria-label="Can't be edited" />}
                        </span>
                        <small>{peopleText(r.count)}</small>
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            {shownGroups.map((g, gi) => (
              <tbody key={g.title}>
                <tr className="fdpm-group">
                  <th scope="rowgroup" id={`${uid}-${gi}`} colSpan={columns.length + 1}>
                    {g.title}
                  </th>
                </tr>
                {g.permissions.map((p) => (
                  <tr key={p.id}>
                    <th scope="row">{permissionLabel(p)}</th>
                    {columns.map((r, i) => (
                      <td key={`${r.id}-${i}`} data-on={focusRole === r.id || undefined}>
                        {cell(r, p)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}

      {changes.length > 0 && (
        <footer className="fdpm-bar" role="status">
          <div>
            <strong>
              {changes.length} {changes.length === 1 ? "change" : "changes"} for {peopleText(affected)}
            </strong>
            {saving === "failed" ? (
              <span data-warn>
                <TriangleAlert aria-hidden />
                Could not save. Nothing has changed.
              </span>
            ) : (
              risky && (
                <span data-warn>
                  <TriangleAlert aria-hidden />
                  {`"${risky.permission.label}" ${risky.to === "ask" ? "opens on approval" : "opens"} to ${peopleText(risky.role.count)}`}
                </span>
              )
            )}
          </div>
          <button type="button" disabled={saving === "saving"} onClick={() => setDraft({})}>
            Undo
          </button>
          <button type="button" data-primary disabled={saving === "saving"} onClick={save}>
            {saving === "saving" ? "Saving" : "Save"}
          </button>
        </footer>
      )}
    </section>
  );
}
