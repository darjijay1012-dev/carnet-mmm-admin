"use client";

import { ImageIcon } from "lucide-react";
import { useState } from "react";

import {
  cellAt,
  chosen,
  percentOff,
  priceFor,
  soldCells,
  type Cells,
  type ChoiceGroup,
  type Options,
  type Price,
  type PriceBy,
  type TextField,
} from "@/lib/utils/product-choices";
import { cn } from "@/lib/utils/cn";
import { formatINR } from "@/lib/utils/currency";
import { PickView, WriteView } from "./pick-view";

interface AppPreviewProps {
  name: string;
  brand: string;
  images: string[];
  groups: ChoiceGroup[];
  texts: TextField[];
  cells: Cells;
  plainStock: string;
  by: PriceBy;
  base: Price;
  prices: Record<string, Price>;
}

/**
 * The product page as the customer will see it, filled in as the form is. The
 * choices can be tapped, so the owner sees what each one does.
 */
export function AppPreview({ name, brand, images, groups, texts, cells, plainStock, by, base, prices }: AppPreviewProps) {
  const [tapped, setTapped] = useState<Options>({});
  const shown = chosen(groups);
  const toChoose = shown.filter((g) => g.values.length > 1);
  const facts = shown.filter((g) => g.values.length === 1);

  const start = soldCells(groups, cells)[0]?.options ?? {};
  const picked: Options = Object.fromEntries(
    shown.map((g) => {
      const wanted = tapped[g.key] ?? start[g.key];
      return [g.key, g.values.some((v) => v.value === wanted) ? wanted : g.values[0].value];
    }),
  );
  const colours = shown.find((g) => g.key === "color")?.values ?? [];
  const design = shown.filter((g) => g.key !== "color").map((g) => g.values.find((v) => v.value === picked[g.key])?.images[0]).find(Boolean);
  const photo = (colours.length > 1 ? colours.find((c) => c.value === picked.color)?.images[0] : undefined) ?? design ?? images[0] ?? null;
  const price = priceFor(by, base, prices, picked);
  const off = percentOff(price);
  const stock = toChoose.length ? cellAt(cells, picked).stock : plainStock || "0";
  // A form still being filled in is not a problem to point out in red.
  const noStockYet = toChoose.length ? !soldCells(groups, cells).length : !plainStock;
  const stockText = noStockYet
    ? "Stock: fill it in at step 4"
    : stock === "" ? "Not sold like this" : Number(stock) === 0 ? "Out of stock" : Number(stock) <= 5 ? `Only ${stock} left` : "In stock";

  return (
    <div aria-label="How it looks in the app" className="rounded-[28px] border-[6px] border-primary bg-surface overflow-hidden shadow-card-md">
      <div className="aspect-[1/0.92] bg-surface-variant flex items-center justify-center">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="w-full h-full object-cover" />
        ) : (
          <span className="text-text-tertiary text-xs flex flex-col items-center gap-1.5">
            <ImageIcon className="w-7 h-7" /> Your photo
          </span>
        )}
      </div>
      <div className="p-4">
        <p className={cn("font-semibold text-[17px] leading-snug", name ? "text-text-primary" : "text-text-tertiary")}>
          {name || "Product name"}
        </p>
        {brand && <p className="text-text-secondary text-xs mt-0.5">{brand}</p>}
        {facts.length > 0 && <p className="text-text-secondary text-[13px] mt-1">{facts.map((g) => g.values[0].value).join(" · ")}</p>}
        <p className="mt-2 flex items-baseline gap-2">
          <span className="text-text-primary text-[22px] font-bold">{Number(price.sale) > 0 ? formatINR(Number(price.sale)) : "₹–"}</span>
          {off > 0 && (
            <>
              <span className="text-text-tertiary text-sm line-through">{formatINR(Number(price.mrp))}</span>
              <span className="text-success text-xs font-semibold">{off}% off</span>
            </>
          )}
        </p>
        <p
          className={cn(
            "text-xs font-medium mt-1",
            noStockYet ? "text-text-secondary" : stock === "" || Number(stock) === 0 ? "text-error" : Number(stock) <= 5 ? "text-accent-dark" : "text-success",
          )}
        >
          {stockText}
        </p>
        {toChoose.map((g) => (
          <div key={g.key} className="mt-3">
            <PickView group={g} picked={picked[g.key]} onPick={(value) => setTapped((t) => ({ ...t, [g.key]: value }))} />
          </div>
        ))}
        {texts.map((f) => (
          <div key={f.key} className="mt-3">
            <WriteView field={f} />
          </div>
        ))}
        <div className="mt-4 h-10 rounded-pill bg-[#FFC62E] text-primary text-sm font-semibold flex items-center justify-center">Add to cart</div>
      </div>
    </div>
  );
}
