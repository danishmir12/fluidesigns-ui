"use client";

import { DropdownMenu } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import type { AxisDef, AxisGroup } from "@/registry/types";
import { axisLabel, axisValues, toggleAxisValue } from "@/lib/axis";
import { cn } from "@/lib/cn";

/**
 * Picker for one axis of the variant system.
 * Multi-select axes keep the menu open so options can be combined.
 */
export function AxisDropdown({
  axis,
  value,
  onChange,
  full = false,
}: {
  axis: AxisDef;
  value: unknown;
  onChange: (next: string) => void;
  /** Full-width trigger (right panel) instead of the compact toolbar style. */
  full?: boolean;
}) {
  const selected = axisValues(axis, value);
  const multi = axis.mode === "multi";
  const groups: (AxisGroup | null)[] = axis.groups?.length ? axis.groups : [null];
  const count = selected.length;

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`${axis.label}: ${axisLabel(axis, value)}`}
          data-axis={axis.key}
          className={cn(
            "group inline-flex h-8 min-w-0 items-center gap-2 rounded-md border border-line bg-surface pr-2 pl-2.5 text-left text-[12.5px] shadow-xs transition-colors hover:border-line-strong data-[state=open]:border-line-strong data-[state=open]:bg-surface-2/60",
            full && "w-full",
          )}
        >
          {!full && <span className="flex-none text-subtle">{axis.label}</span>}
          <span className="min-w-0 flex-1 truncate font-medium text-ink">{axisLabel(axis, value)}</span>
          {multi && count > 1 && (
            <span className="flex-none rounded bg-surface-2 px-1.5 text-[11px] font-medium text-muted tabular-nums">{count}</span>
          )}
          <ChevronDown size={13} className="flex-none text-subtle transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-[248px] overflow-y-auto rounded-lg border border-line bg-surface p-1 text-[13px] shadow-md"
        >
          {axis.hint && <div className="px-2 pt-1.5 pb-1 text-[11.5px] leading-4 text-subtle">{axis.hint}</div>}
          {groups.map((group, gi) => {
            const options = axis.options.filter((o) => (group ? o.group === group.id : true));
            const groupSingle = !multi || group?.mode === "single";
            return (
              <div key={group?.id ?? "all"}>
                {gi > 0 && <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-line" />}
                {group && (
                  <DropdownMenu.Label className="px-2 pt-1.5 pb-1">
                    <div className="text-[11px] font-semibold tracking-[0.05em] text-subtle uppercase">{group.label}</div>
                    {group.hint && <div className="text-[11.5px] leading-4 text-subtle">{group.hint}</div>}
                  </DropdownMenu.Label>
                )}
                {options.map((o) => {
                  const active = selected.includes(o.value);
                  return (
                    <DropdownMenu.CheckboxItem
                      key={o.value}
                      checked={active}
                      onSelect={(e) => {
                        if (multi) e.preventDefault();
                      }}
                      onCheckedChange={() => onChange(toggleAxisValue(axis, value, o.value))}
                      className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 outline-none select-none data-[highlighted]:bg-surface-2"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "grid h-4 w-4 flex-none place-items-center border transition-colors",
                          groupSingle ? "rounded-full" : "rounded-[4px]",
                          active ? "border-accent bg-accent text-on-accent" : "border-line-strong bg-surface",
                        )}
                      >
                        {active &&
                          (groupSingle ? <span className="h-1.5 w-1.5 rounded-full bg-on-accent" /> : <Check size={11} strokeWidth={3} />)}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-ink">{o.label}</span>
                        {o.description && <span className="text-[11.5px] leading-4 text-subtle">{o.description}</span>}
                      </span>
                    </DropdownMenu.CheckboxItem>
                  );
                })}
              </div>
            );
          })}
          {multi && (
            <>
              <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-line" />
              <DropdownMenu.Item
                disabled={count === 0}
                onSelect={() => onChange("")}
                className="flex h-8 cursor-pointer items-center rounded-md px-2 text-muted outline-none select-none data-[disabled]:cursor-default data-[disabled]:opacity-40 data-[highlighted]:bg-surface-2 data-[highlighted]:text-ink"
              >
                Reset to {axis.emptyLabel ?? "default"}
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
