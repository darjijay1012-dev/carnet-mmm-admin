"use client";

import { useState } from "react";

import {
  cellAt,
  cellKey,
  chosen,
  describe,
  hasChoice,
  percentOff,
  priceRows,
  stockTable,
  totalStock,
  type Cells,
  type ChoiceGroup,
  type Price,
  type PriceBy,
} from "@/lib/utils/product-choices";
import { cn } from "@/lib/utils/cn";
import { Swatch, boxCls, labelCls } from "./ui";

const digits = (v: string) => v.replace(/\D/g, "").slice(0, 6);
const money = (v: string) => v.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 9);

/** Enter goes to the next box, as on a calculator, instead of submitting. */
const nextBox = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const boxes = [...(e.currentTarget.closest("[data-boxes]")?.querySelectorAll("input") ?? [])];
  boxes[boxes.indexOf(e.currentTarget) + 1]?.focus();
};

function PriceBoxes({ price, onChange, name, bad }: { price: Price; onChange: (p: Price) => void; name: string; bad?: boolean }) {
  const box = (key: keyof Price, label: string) => (
    <div className="relative flex-1 min-w-[92px] sm:min-w-[108px]">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary text-[15px]">₹</span>
      <input
        aria-label={`${label}${name ? ` for ${name}` : ""}`}
        className={`${boxCls(bad && !(Number(price[key]) > 0))} !pl-8`}
        inputMode="decimal"
        placeholder="0"
        value={price[key]}
        onChange={(e) => onChange({ ...price, [key]: money(e.target.value) })}
        onKeyDown={nextBox}
      />
    </div>
  );
  return (
    <>
      {box("mrp", "MRP")}
      {box("sale", "Your price")}
    </>
  );
}

const Off = ({ price }: { price: Price }) => {
  const off = percentOff(price);
  return (
    <span className={cn("w-14 sm:w-16 text-sm font-semibold flex-shrink-0", off ? "text-success" : "text-transparent")}>{off}% off</span>
  );
};

interface PriceProps {
  groups: ChoiceGroup[];
  cells: Cells;
  by: PriceBy;
  onByChange: (by: PriceBy) => void;
  base: Price;
  onBaseChange: (p: Price) => void;
  prices: Record<string, Price>;
  onPriceChange: (key: string, p: Price) => void;
  bad?: boolean;
}

export function PriceEditor({ groups, cells, by, onByChange, base, onBaseChange, prices, onPriceChange, bad }: PriceProps) {
  const many = chosen(groups).filter((g) => g.values.length > 1);
  const rows = priceRows(groups, cells, by);
  const heads = (
    <>
      <span className="flex-1 min-w-[92px] sm:min-w-[108px] text-text-secondary text-[13px]">MRP (printed price)</span>
      <span className="flex-1 min-w-[92px] sm:min-w-[108px] text-text-secondary text-[13px]">Your price</span>
      <span className="w-14 sm:w-16 flex-shrink-0" />
    </>
  );
  return (
    <div>
      {many.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4" role="radiogroup" aria-label="How is it priced?">
          {[
            { id: "same", label: "Same price for all" },
            ...many.map((g) => ({ id: g.key, label: `Different by ${g.label.toLowerCase()}` })),
            ...(many.length > 1 ? [{ id: "each", label: "Different for each one" }] : []),
          ].map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={by === o.id}
              onClick={() => onByChange(o.id)}
              className={cn(
                "h-10 px-4 rounded-pill border text-sm font-medium transition-colors",
                by === o.id ? "bg-primary-surface border-primary text-primary" : "border-divider text-text-secondary hover:border-text-tertiary",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}

      {by === "same" ? (
        <div className="max-w-md">
          <div className="flex gap-3 mb-1.5">{heads}</div>
          <div className="flex items-center gap-3" data-boxes>
            <PriceBoxes price={base} onChange={onBaseChange} name="" bad={bad} />
            <Off price={base} />
          </div>
        </div>
      ) : rows.length === 0 ? (
        <p className="text-text-secondary text-sm">Fill in the stock below first; the prices appear here.</p>
      ) : (
        <div className="max-w-xl" data-boxes>
          <div className="flex gap-3 mb-1.5">
            <span className="hidden sm:block w-36 flex-shrink-0" />
            {heads}
          </div>
          <div className="space-y-2">
            {rows.map((r) => {
              const price = prices[r.key] ?? { mrp: "", sale: "" };
              const hex = by === "color" ? groups.find((g) => g.key === "color")?.values.find((v) => v.value === r.key)?.hex : null;
              return (
                <div key={r.key} className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1.5">
                  <span className="w-full sm:w-36 flex-shrink-0 text-[15px] font-medium text-text-primary flex items-center gap-2">
                    {by === "color" && <Swatch hex={hex} />} {r.label}
                  </span>
                  <PriceBoxes price={price} onChange={(p) => onPriceChange(r.key, p)} name={r.label} bad={bad} />
                  <Off price={price} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface StockProps {
  groups: ChoiceGroup[];
  cells: Cells;
  onCellsChange: (cells: Cells) => void;
  plain: string;
  onPlainChange: (v: string) => void;
  bad?: boolean;
}

/** One number for a single item; for the rest a table like a stock register. */
export function StockEditor({ groups, cells, onCellsChange, plain, onPlainChange, bad }: StockProps) {
  const [all, setAll] = useState("");
  if (!hasChoice(groups)) {
    return (
      <div className="max-w-[200px]">
        <label htmlFor="product-plain-stock" className={labelCls}>
          How many do you have?
        </label>
        <input
          id="product-plain-stock"
          className={boxCls(bad)}
          inputMode="numeric"
          placeholder="0"
          value={plain}
          onChange={(e) => onPlainChange(digits(e.target.value))}
        />
      </div>
    );
  }

  const { rows, columns } = stockTable(groups);
  const optionsOf = (row: Record<string, string>, column: (typeof columns)[number]) =>
    column ? { ...row, color: column.value } : row;
  const set = (options: Record<string, string>, stock: string) =>
    onCellsChange({ ...cells, [cellKey(options)]: { ...cellAt(cells, options), options, stock: digits(stock) } });
  const fillAll = () => {
    const next = { ...cells };
    for (const row of rows) {
      for (const column of columns) {
        const options = optionsOf(row, column);
        next[cellKey(options)] = { ...cellAt(cells, options), options, stock: digits(all) };
      }
    }
    onCellsChange(next);
    setAll("");
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div>
          <p className="text-text-primary text-sm font-medium">How many of each do you have?</p>
          <p className="text-text-secondary text-[13px]">
            Leave a box empty if you don&apos;t sell that one. 0 means sold out for now.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            aria-label="Number to put in every box"
            className={`${boxCls()} !h-10 !w-20 text-center`}
            inputMode="numeric"
            placeholder="10"
            value={all}
            onChange={(e) => setAll(digits(e.target.value))}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              if (all) fillAll();
            }}
          />
          <button
            type="button"
            onClick={fillAll}
            disabled={!all}
            className="h-10 px-3 rounded-button border border-divider text-sm text-text-primary hover:border-primary disabled:opacity-40"
          >
            Put in every box
          </button>
        </div>
      </div>
      <div className={cn("overflow-x-auto rounded-input border", bad ? "border-error" : "border-divider")} data-boxes>
        <table className="w-full border-collapse">
          {columns[0] && (
            <thead className="bg-surface-variant">
              <tr>
                <th />
                {columns.map((c) => (
                  <th key={c!.value} scope="col" className="px-2 py-2.5 text-[13px] font-medium text-text-primary">
                    <span className="inline-flex items-center gap-1.5">
                      <Swatch hex={c!.hex} size={14} /> {c!.value}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((row) => {
              const label = describe(groups, row, { without: columns[0] ? ["color"] : [] });
              return (
                <tr key={cellKey(row)} className="border-t border-divider first:border-t-0">
                  <th scope="row" className="text-left px-4 py-2 text-[15px] font-medium text-text-primary whitespace-nowrap">
                    {label || "In stock"}
                  </th>
                  {columns.map((c) => {
                    const options = optionsOf(row, c);
                    const cell = cellAt(cells, options);
                    return (
                      <td key={c?.value ?? "only"} className="px-2 py-2 text-center">
                        <input
                          aria-label={`Stock of ${describe(groups, options)}`}
                          className={cn(
                            "h-11 w-20 rounded-input border text-center text-[15px] focus:outline-none focus:border-primary focus:bg-surface",
                            cell.stock === "" ? "border-dashed border-divider bg-surface" : "border-divider bg-surface-variant font-medium",
                            cell.stock === "0" && "text-error",
                          )}
                          inputMode="numeric"
                          placeholder="–"
                          value={cell.stock}
                          onChange={(e) => set(options, e.target.value)}
                          onKeyDown={nextBox}
                          onFocus={(e) => e.currentTarget.select()}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-text-primary text-sm font-medium mt-3">{totalStock(groups, cells)} in all</p>
    </div>
  );
}
