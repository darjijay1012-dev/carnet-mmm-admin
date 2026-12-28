"use client";

import { ArrowUp, ChevronDown, ImagePlus, Loader2, PenLine, Plus, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { ACCEPTED_IMAGE_TYPES, imageFileProblem, uploadImage } from "@/lib/api/uploads";
import { cn } from "@/lib/utils/cn";
import {
  MAX_VALUES,
  QUICK_LISTS,
  STYLES,
  colourName,
  ownProblem,
  sameName,
  splitValues,
  toGroup,
  toText,
  type OwnChoice,
  type OwnStyle,
} from "@/lib/utils/own-choices";
import { COLOURS } from "@/lib/utils/product-choices";
import { PickView, WriteView } from "./pick-view";
import { Swatch, boxCls } from "./ui";

export interface OwnDraft {
  key: string;
  /** Not in the product yet. */
  isNew: boolean;
  choice: OwnChoice;
  /** The ways of picking that make sense for it; all when not given. */
  styles?: OwnStyle[];
}

interface Row {
  id: number;
  value: string;
  /** Its name when the window was opened, so a rename is not a new thing. */
  was?: string;
  hex: string | null;
  images: string[];
  busy?: boolean;
}

interface OwnChoiceDialogProps {
  draft: OwnDraft;
  /** Names already used in this product. */
  otherLabels: string[];
  onSave: (choice: OwnChoice, renames: Record<string, string>) => void;
  onRemove?: () => void;
  onClose: () => void;
}

const LENGTHS = [
  { max: 20, label: "A name", note: "up to 20 letters" },
  { max: 40, label: "One line", note: "up to 40 letters" },
  { max: 100, label: "A message", note: "up to 100 letters" },
];

let nextId = 1;
const rowOf = (v: { value: string; hex?: string | null; images?: string[] }, saved: boolean): Row => ({
  id: nextId++,
  value: v.value,
  was: saved ? v.value : undefined,
  hex: v.hex ?? null,
  images: v.images ?? [],
});

/**
 * Makes or changes any choice: what it is called, how the customer picks it,
 * and what there is to pick. Everything that can be tapped is; typing is only
 * for what nobody could guess.
 */
export function OwnChoiceDialog({ draft, otherLabels, onSave, onRemove, onClose }: OwnChoiceDialogProps) {
  const [label, setLabel] = useState(draft.choice.label);
  const [style, setStyle] = useState<OwnStyle>(draft.choice.style);
  const [note, setNote] = useState(draft.choice.note ?? "");
  const [required, setRequired] = useState(draft.choice.required ?? true);
  const [max, setMax] = useState(draft.choice.max ?? 20);
  const [rows, setRows] = useState<Row[]>(() => draft.choice.values.map((v) => rowOf(v, !draft.isNew)));
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState<string>();
  const [problem, setProblem] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const pictures = useRef<HTMLInputElement>(null);
  const onePicture = useRef<HTMLInputElement>(null);
  const pictureFor = useRef<number | null>(null);

  const styles = STYLES.filter((s) => !draft.styles || draft.styles.includes(s.id));
  const busy = rows.some((r) => r.busy);
  const names = rows.map((r) => r.value);
  const change = (fn: (rows: Row[]) => Row[]) => {
    setRows(fn);
    setProblem(null);
  };
  const patch = (id: number, p: Partial<Row>) => change((all) => all.map((r) => (r.id === id ? { ...r, ...p } : r)));

  const add = (values: { value: string; hex?: string | null; images?: string[] }[]) =>
    change((all) => {
      const fresh = values.filter((v, i) => !all.some((r) => sameName(r.value, v.value)) && values.findIndex((x) => sameName(x.value, v.value)) === i);
      return [...all, ...fresh.map((v) => rowOf(v, false))].slice(0, MAX_VALUES);
    });

  const addTyped = () => {
    const values = splitValues(typed);
    if (!values.length) return;
    add(values.map((value) => ({ value, hex: style === "colors" ? (COLOURS.find((c) => sameName(c.value, value))?.hex ?? "#8A8F9C") : null })));
    setTyped("");
  };

  const upload = async (file: File, id: number) => {
    try {
      const { url } = await uploadImage(file, "product-image");
      patch(id, { images: [url], busy: false });
    } catch (err) {
      toast.error((err as Error).message || "Couldn't upload the picture");
      setRows((all) => all.map((r) => (r.id === id ? { ...r, busy: false } : r)));
    }
  };

  /** Several pictures at once: each becomes something to choose, already named. */
  const addPictures = (files: File[]) => {
    const good = files.filter((f) => {
      const wrong = imageFileProblem(f);
      if (wrong) toast.error(wrong);
      return !wrong;
    });
    let n = 0;
    const taken = [...names];
    const base = label.trim() || "Design";
    const fresh = good.map((file) => {
      do n += 1;
      while (taken.some((t) => sameName(t, `${base} ${n}`)));
      return { file, row: { ...rowOf({ value: `${base} ${n}` }, false), busy: true } };
    });
    change((all) => [...all, ...fresh.map((f) => f.row)].slice(0, MAX_VALUES));
    for (const f of fresh) void upload(f.file, f.row.id);
  };

  const choice: OwnChoice = { label, style, note, required, max, values: rows };

  const save = () => {
    if (busy) return setProblem("Wait until the pictures are uploaded");
    // Something typed but not added yet still counts.
    const waiting = style === "text" ? [] : splitValues(typed);
    const values = [...rows, ...waiting.filter((v) => !rows.some((r) => sameName(r.value, v))).map((value) => rowOf({ value, hex: style === "colors" ? "#8A8F9C" : null }, false))];
    const wrong = ownProblem({ ...choice, values }, otherLabels);
    if (wrong) return setProblem(wrong);
    const renames = Object.fromEntries(rows.filter((r) => r.was && r.value.trim() && r.was !== r.value.trim()).map((r) => [r.was!, r.value.trim()]));
    onSave({ ...choice, values: values.filter((v) => v.value.trim()) }, renames);
  };

  const shown = toGroup(draft.key, choice);
  const heading = "text-text-primary text-[15px] font-semibold";

  return (
    <ModalWrapper
      open
      onClose={onClose}
      title={draft.isNew ? "Make your own choice" : `Change “${draft.choice.label}”`}
      width="max-w-4xl"
      keepOpen
      footer={
        <>
          {problem && (
            <p role="alert" className="text-error text-sm font-medium mr-auto">
              {problem}
            </p>
          )}
          {onRemove && !problem && (
            <button
              type="button"
              onClick={() => (removing ? onRemove() : setRemoving(true))}
              className={cn(
                "h-11 px-4 rounded-button text-sm font-medium inline-flex items-center gap-2 mr-auto",
                removing ? "bg-error text-white" : "text-error hover:bg-error-surface",
              )}
            >
              <Trash2 className="w-4 h-4" /> {removing ? "Yes, take it off" : "Take it off this product"}
            </button>
          )}
          <button type="button" onClick={onClose} className="h-11 px-5 rounded-button border border-divider text-text-primary text-sm font-medium hover:bg-surface-variant">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            className="h-11 px-6 rounded-button bg-accent hover:bg-accent-dark text-text-primary text-sm font-semibold"
          >
            {draft.isNew ? "Add it" : "Done"}
          </button>
        </>
      }
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-7 min-w-0">
          <div>
            <label htmlFor="own-label" className={heading}>
              What is it called?
            </label>
            <input
              id="own-label"
              className={cn(boxCls(), "mt-2")}
              value={label}
              maxLength={30}
              autoFocus={!draft.choice.label}
              placeholder="e.g. Cover, Binding, Class, Design"
              onChange={(e) => {
                setLabel(e.target.value);
                setProblem(null);
              }}
            />
          </div>

          <div>
            <p className={heading}>How does the customer choose?</p>
            <div role="radiogroup" aria-label="How does the customer choose?" className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {styles.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={style === s.id}
                  onClick={() => {
                    setStyle(s.id);
                    setProblem(null);
                    if (s.id === "colors") {
                      setRows((all) => all.map((r) => ({ ...r, hex: r.hex ?? COLOURS.find((c) => sameName(c.value, r.value))?.hex ?? "#8A8F9C" })));
                    }
                  }}
                  className={cn(
                    "rounded-card border-2 p-3 text-left transition-colors",
                    style === s.id ? "border-primary bg-primary-surface" : "border-divider hover:border-text-tertiary",
                  )}
                >
                  <StyleSketch style={s.id} />
                  <span className="block mt-2 text-text-primary text-sm font-semibold">{s.title}</span>
                  <span className="block text-text-secondary text-xs mt-0.5">{s.note}</span>
                </button>
              ))}
            </div>
          </div>

          {style === "text" ? (
            <>
              <div>
                <p className={heading}>How long can it be?</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {LENGTHS.map((l) => (
                    <Pill key={l.max} on={max === l.max} onClick={() => setMax(l.max)}>
                      {l.label} <span className="font-normal opacity-80">({l.note})</span>
                    </Pill>
                  ))}
                </div>
              </div>
              <div>
                <p className={heading}>Must they write it?</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Pill on={required} onClick={() => setRequired(true)}>
                    Yes, always
                  </Pill>
                  <Pill on={!required} onClick={() => setRequired(false)}>
                    Only if they want
                  </Pill>
                </div>
              </div>
            </>
          ) : (
            <div>
              <p className={heading}>What can they choose?</p>

              {style === "colors" && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {COLOURS.map((c) => {
                    const row = rows.find((r) => sameName(r.value, c.value));
                    return (
                      <button
                        key={c.value}
                        type="button"
                        aria-pressed={Boolean(row)}
                        title={c.value}
                        aria-label={c.value}
                        onClick={() => (row ? change((all) => all.filter((r) => r.id !== row.id)) : add([c]))}
                        className={cn("w-11 h-11 rounded-full flex items-center justify-center border-2", row ? "border-primary" : "border-transparent hover:border-divider")}
                      >
                        <Swatch hex={c.hex} size={30} />
                      </button>
                    );
                  })}
                  <label className="h-11 px-3.5 rounded-button border-2 border-dashed border-divider text-sm text-text-primary inline-flex items-center gap-2 cursor-pointer hover:border-primary relative">
                    <Plus className="w-4 h-4" /> Another colour
                    <input
                      type="color"
                      aria-label="Another colour"
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      // Only when the picker is closed: every step of dragging would add one.
                      ref={(el) => {
                        if (el) el.onchange = () => add([{ value: colourName(el.value, names), hex: el.value.toUpperCase() }]);
                      }}
                    />
                  </label>
                </div>
              )}

              {style !== "colors" && style !== "photos" && rows.length === 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-text-secondary text-[13px]">In one tap:</span>
                  {QUICK_LISTS.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => add(q.values.map((value) => ({ value })))}
                      className="h-10 px-3 rounded-button border border-divider text-[13px] text-text-primary hover:border-primary"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              )}

              {rows.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {rows.map((r, i) => (
                    <li key={r.id} className="flex items-center gap-2">
                      {style === "colors" && (
                        <label className="relative w-11 h-11 flex items-center justify-center rounded-input bg-surface-variant cursor-pointer flex-shrink-0" title="Change the colour">
                          <Swatch hex={r.hex} size={24} />
                          <input
                            type="color"
                            aria-label={`Colour of ${r.value}`}
                            value={r.hex ?? "#8A8F9C"}
                            onChange={(e) => patch(r.id, { hex: e.target.value.toUpperCase() })}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          />
                        </label>
                      )}
                      {style === "photos" && (
                        <button
                          type="button"
                          aria-label={`Picture of ${r.value || "this one"}`}
                          onClick={() => {
                            pictureFor.current = r.id;
                            onePicture.current?.click();
                          }}
                          className="w-14 h-14 rounded-lg bg-surface-variant overflow-hidden flex items-center justify-center flex-shrink-0 border border-divider"
                        >
                          {r.busy ? (
                            <Loader2 className="w-5 h-5 animate-spin text-text-secondary" />
                          ) : r.images[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={r.images[0]} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <ImagePlus className="w-5 h-5 text-text-secondary" />
                          )}
                        </button>
                      )}
                      <input
                        aria-label={`Choice ${i + 1}`}
                        className={cn(boxCls(), "!h-11")}
                        value={r.value}
                        maxLength={40}
                        onChange={(e) => patch(r.id, { value: e.target.value })}
                        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                      />
                      {i > 0 && (
                        <button
                          type="button"
                          aria-label={`Move ${r.value} up`}
                          title="Move up"
                          onClick={() => change((all) => all.map((x, j) => (j === i - 1 ? all[i] : j === i ? all[i - 1] : x)))}
                          className="w-11 h-11 flex items-center justify-center rounded-button text-text-secondary hover:bg-surface-variant flex-shrink-0"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Remove ${r.value}`}
                        title="Remove"
                        onClick={() => change((all) => all.filter((x) => x.id !== r.id))}
                        className="w-11 h-11 flex items-center justify-center rounded-button text-error hover:bg-error-surface flex-shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {style === "photos" ? (
                <button
                  type="button"
                  onClick={() => pictures.current?.click()}
                  className="mt-3 w-full min-h-20 rounded-card border-2 border-dashed border-divider text-sm font-medium text-text-primary inline-flex items-center justify-center gap-2 hover:border-primary"
                >
                  <ImagePlus className="w-5 h-5" /> Choose pictures (many at once is fine)
                </button>
              ) : (
                <div className="mt-3 flex gap-2">
                  <input
                    aria-label="Add a choice"
                    className={cn(boxCls(), "!h-11")}
                    value={typed}
                    placeholder={style === "colors" ? "Or type a colour name" : "Type one, or many with commas: Soft, Hard, Spiral"}
                    onChange={(e) => {
                      setTyped(e.target.value);
                      setProblem(null);
                    }}
                    onPaste={(e) => {
                      const text = e.clipboardData.getData("text");
                      if (splitValues(text).length < 2) return;
                      e.preventDefault();
                      add(splitValues(text).map((value) => ({ value, hex: style === "colors" ? "#8A8F9C" : null })));
                    }}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter") return;
                      e.preventDefault();
                      addTyped();
                    }}
                  />
                  <button
                    type="button"
                    onClick={addTyped}
                    disabled={!typed.trim()}
                    className="h-11 px-5 rounded-button bg-primary text-white text-sm font-medium disabled:opacity-40 flex-shrink-0"
                  >
                    Add
                  </button>
                </div>
              )}
              <input
                ref={pictures}
                type="file"
                multiple
                accept={ACCEPTED_IMAGE_TYPES.join(",")}
                className="hidden"
                onChange={(e) => {
                  addPictures(Array.from(e.target.files ?? []));
                  e.target.value = "";
                }}
              />
              <input
                ref={onePicture}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES.join(",")}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  const id = pictureFor.current;
                  e.target.value = "";
                  if (!file || id == null) return;
                  const wrong = imageFileProblem(file);
                  if (wrong) return void toast.error(wrong);
                  patch(id, { busy: true });
                  void upload(file, id);
                }}
              />
            </div>
          )}

          <div>
            <label htmlFor="own-note" className={heading}>
              Explain it to the customer <span className="font-normal text-text-secondary">(optional)</span>
            </label>
            <input
              id="own-note"
              className={cn(boxCls(), "mt-2")}
              value={note}
              maxLength={120}
              placeholder={style === "text" ? "e.g. We print it exactly like this" : "e.g. Hard cover lasts longer"}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <aside>
          <p className="text-text-secondary text-[13px] mb-2">The customer sees this:</p>
          <div className="rounded-card border border-divider bg-surface p-4 lg:sticky lg:top-0">
            {style === "text" ? (
              <WriteView field={toText(draft.key, choice)} />
            ) : shown.values.length ? (
              <PickView group={shown} picked={shown.values.some((v) => v.value === picked) ? picked : shown.values[0].value} onPick={setPicked} />
            ) : (
              <>
                <p className="text-text-primary text-xs font-semibold">{label || "Name of the choice"}</p>
                <p className="text-text-secondary text-xs mt-1.5">Add something to choose, and it shows here.</p>
              </>
            )}
          </div>
          {shown.values.length === 1 && style !== "text" && (
            <p className="text-text-secondary text-xs mt-2">With only one, there is nothing to choose: the app just shows “{shown.values[0].value}”.</p>
          )}
        </aside>
      </div>
    </ModalWrapper>
  );
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("min-h-11 px-4 py-2 rounded-button border-2 text-sm font-medium", on ? "border-primary bg-primary text-white" : "border-divider text-text-primary hover:border-text-tertiary")}
    >
      {children}
    </button>
  );
}

/** A little drawing of each way to choose, so it needs no explaining. */
function StyleSketch({ style }: { style: OwnStyle }) {
  const box = "h-9 flex items-center gap-1";
  if (style === "buttons") {
    return (
      <span aria-hidden className={box}>
        <span className="h-6 px-2.5 rounded-pill bg-primary text-white text-[10px] leading-6">A</span>
        <span className="h-6 px-2.5 rounded-pill bg-surface-variant text-[10px] leading-6">B</span>
        <span className="h-6 px-2.5 rounded-pill bg-surface-variant text-[10px] leading-6">C</span>
      </span>
    );
  }
  if (style === "colors") {
    return (
      <span aria-hidden className={box}>
        {["#D42B3C", "#2B5CD4", "#117A47", "#FFC62E"].map((hex) => (
          <Swatch key={hex} hex={hex} size={20} />
        ))}
      </span>
    );
  }
  if (style === "list") {
    return (
      <span aria-hidden className={box}>
        <span className="h-7 w-24 px-2 rounded bg-surface-variant text-[10px] flex items-center justify-between">
          Class 1 <ChevronDown className="w-3 h-3" />
        </span>
      </span>
    );
  }
  if (style === "photos") {
    return (
      <span aria-hidden className={box}>
        {["#F28AB2", "#7B4FC9", "#8FC7D8"].map((c, i) => (
          <span key={c} className={cn("w-8 h-8 rounded border-2", i ? "border-transparent" : "border-primary")} style={{ backgroundColor: c }} />
        ))}
      </span>
    );
  }
  return (
    <span aria-hidden className={box}>
      <span className="h-7 w-24 px-2 rounded bg-surface-variant text-[10px] flex items-center gap-1">
        <PenLine className="w-3 h-3" /> Ali Khan|
      </span>
    </span>
  );
}
