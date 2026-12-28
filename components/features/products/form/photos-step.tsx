"use client";

import { ArrowUp } from "lucide-react";
import { useCallback, useRef } from "react";

import ProductImageUpload from "@/components/shared/product-image-upload";
import type { ChoiceValue } from "@/lib/utils/product-choices";
import { Swatch } from "./ui";

interface ColourPhotosProps {
  colours: ChoiceValue[];
  onChange: (update: (colours: ChoiceValue[]) => ChoiceValue[]) => void;
  /** True while any photo is uploading, so the form can hold off saving. */
  onBusyChange: (busy: boolean) => void;
  /** The first photo of the first colour: the one the product is listed with. */
  onFirstPhoto?: (file: File) => void;
  disabled?: boolean;
}

/** A row of photos for each colour. */
export function ColourPhotos({ colours, onChange, onBusyChange, onFirstPhoto, disabled }: ColourPhotosProps) {
  const uploading = useRef(new Set<string>());
  const onBusy = useCallback(
    (colour: string, busy: boolean) => {
      if (busy) uploading.current.add(colour);
      else uploading.current.delete(colour);
      onBusyChange(uploading.current.size > 0);
    },
    [onBusyChange],
  );

  return (
    <ul className="divide-y divide-divider">
      {colours.map((c, i) => (
        <li key={c.value} className="py-4 first:pt-0 last:pb-0 sm:flex gap-5">
          <div className="sm:w-36 flex-shrink-0 mb-3 sm:mb-0">
            <p className="flex items-center gap-2 text-text-primary text-[15px] font-semibold">
              <Swatch hex={c.hex} /> {c.value}
            </p>
            {i === 0 ? (
              <p className="text-text-secondary text-xs mt-1">Shown first in the app</p>
            ) : (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange((list) => [c, ...list.filter((x) => x.value !== c.value)])}
                className="text-primary text-sm min-h-9 inline-flex items-center gap-1 hover:underline"
              >
                <ArrowUp className="w-3 h-3" /> Show this first
              </button>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <OneColour
              colour={c.value}
              images={c.images}
              onChange={(images) => onChange((list) => list.map((x) => (x.value === c.value ? { ...x, images } : x)))}
              onBusy={onBusy}
              onFirstPhoto={i === 0 ? onFirstPhoto : undefined}
              disabled={disabled}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function OneColour({
  colour,
  images,
  onChange,
  onBusy,
  onFirstPhoto,
  disabled,
}: {
  colour: string;
  images: string[];
  onChange: (images: string[]) => void;
  onBusy: (colour: string, busy: boolean) => void;
  onFirstPhoto?: (file: File) => void;
  disabled?: boolean;
}) {
  const report = useCallback((busy: boolean) => onBusy(colour, busy), [colour, onBusy]);
  return <ProductImageUpload compact images={images} onChange={onChange} onBusyChange={report} onFirstPhoto={onFirstPhoto} disabled={disabled} />;
}
