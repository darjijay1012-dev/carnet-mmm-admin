"use client";

import { useEffect, useRef } from "react";
import { RotateCcw } from "lucide-react";

import type { PermissionGroup } from "@/lib/api/admin-users";

function GroupCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-4 h-4 accent-[#1C2951] cursor-pointer"
    />
  );
}

export function PermissionTree({
  catalog,
  checked,
  onChange,
  onReset,
  isPreset,
}: {
  catalog: PermissionGroup[];
  checked: Set<string>;
  onChange: (next: Set<string>) => void;
  onReset: () => void;
  /** True when the checked set equals the chosen role's preset. */
  isPreset: boolean;
}) {
  const total = catalog.reduce((n, g) => n + g.items.length, 0);

  const toggleKey = (key: string, on: boolean) => {
    const next = new Set(checked);
    if (on) next.add(key);
    else next.delete(key);
    onChange(next);
  };

  const toggleGroup = (group: PermissionGroup, on: boolean) => {
    const next = new Set(checked);
    for (const item of group.items) {
      if (on) next.add(item.key);
      else next.delete(item.key);
    }
    onChange(next);
  };

  return (
    <div className="border border-divider rounded-card overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-surface-variant/60 border-b border-divider">
        <span className="text-xs text-text-secondary">
          <strong className="text-text-primary">{checked.size}</strong> of {total} permissions
          {isPreset ? (
            <span className="ml-2 text-text-tertiary">· role defaults</span>
          ) : (
            <span className="ml-2 text-accent-dark font-medium">· customised</span>
          )}
        </span>
        <button
          type="button"
          onClick={onReset}
          disabled={isPreset}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed"
        >
          <RotateCcw className="w-3 h-3" />
          Reset to role defaults
        </button>
      </div>
      <div className="max-h-[320px] overflow-y-auto divide-y divide-divider">
        {catalog.map((group) => {
          const count = group.items.filter((i) => checked.has(i.key)).length;
          const all = count === group.items.length && count > 0;
          return (
            <div key={group.scope} className="px-3 py-2.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <GroupCheckbox
                  checked={all}
                  indeterminate={count > 0 && !all}
                  onChange={(on) => toggleGroup(group, on)}
                  label={`Select all ${group.group} permissions`}
                />
                <span className="text-sm font-semibold text-text-primary">{group.group}</span>
                <span className="text-xs text-text-tertiary ml-auto">
                  {count}/{group.items.length}
                </span>
              </label>
              <div className="mt-1.5 ml-6 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                {group.items.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 text-[13px] text-text-secondary cursor-pointer"
                    title={item.key}
                  >
                    <input
                      type="checkbox"
                      checked={checked.has(item.key)}
                      onChange={(e) => toggleKey(item.key, e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#1C2951] cursor-pointer"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
