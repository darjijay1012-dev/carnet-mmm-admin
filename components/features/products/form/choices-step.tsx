"use client";

import { PenLine, Pencil, Plus, Sparkles } from "lucide-react";
import { useRef, useState } from "react";

import { useOwnChoices, type AdminOwnChoice } from "@/lib/api/products";
import {
  IDEAS,
  KIND_WORDS,
  MAX_GROUPS,
  MAX_TEXTS,
  isOwn,
  ownKey,
  sameName,
  toGroup,
  toText,
  type OwnChoice,
  type OwnStyle,
} from "@/lib/utils/own-choices";
import {
  COLOURS,
  GROUPS,
  KINDS,
  styleOf,
  suggestions,
  suits,
  type ChoiceGroup,
  type ChoiceValue,
  type KindId,
  type TextField,
} from "@/lib/utils/product-choices";
import { OwnChoiceDialog, type OwnDraft } from "./own-choice-dialog";
import { LinesIcon, Swatch, TickButton, boxCls } from "./ui";

/** Shown at first; the rest are behind "More". */
const AT_FIRST = 8;
const IDEAS_AT_FIRST = 9;

interface ChoicesStepProps {
  kind: KindId;
  groups: ChoiceGroup[];
  /** `renames` when values of `key` only got another name: they stay the same items. */
  onChange: (groups: ChoiceGroup[], renamed?: { key: string; renames: Record<string, string> }) => void;
  texts: TextField[];
  onTextsChange: (texts: TextField[]) => void;
  disabled?: boolean;
}

const asValues = (values: OwnChoice["values"]): ChoiceValue[] => values.map((v) => ({ value: v.value, hex: v.hex ?? null, images: v.images ?? [] }));

/**
 * Tick what is sold: sizes, lines, colours… Only what suits the kind of item is
 * offered, with ideas to tap for the rest, and a way to make anything else.
 */
export function ChoicesStep({ kind, groups, onChange, texts, onTextsChange, disabled }: ChoicesStepProps) {
  /** Added here but with nothing ticked yet, so not part of the product so far. */
  const [added, setAdded] = useState<ChoiceGroup[]>([]);
  /** What can be ticked in the shop's own choices, including what was unticked. */
  const [offer, setOffer] = useState<Record<string, ChoiceValue[]>>({});
  const [draft, setDraft] = useState<OwnDraft | null>(null);
  const [allIdeas, setAllIdeas] = useState(false);
  // What was unticked, photos and all, in case it is ticked again.
  const removed = useRef(new Map<string, ChoiceValue>());
  const before = useOwnChoices().data ?? [];

  const usual = KINDS.find((k) => k.id === kind)!.groups;
  const inUse = groups.map((g) => g.key);
  const shown = [
    ...usual,
    ...inUse.filter((k) => !usual.includes(k)),
    ...added.map((g) => g.key).filter((k) => !usual.includes(k) && !inUse.includes(k)),
  ];

  const groupOf = (key: string): ChoiceGroup =>
    groups.find((g) => g.key === key) ?? added.find((g) => g.key === key) ?? { key, label: GROUPS[key]?.label ?? key, values: [] };
  const labels = [...shown.map((k) => groupOf(k).label), ...texts.map((t) => t.label)];
  const taken = (label: string) => labels.some((l) => sameName(l, label));
  const usedKeys = [...shown, ...texts.map((t) => t.key)];

  const optionsFor = (key: string): ChoiceValue[] => {
    if (key === "color") return COLOURS.map((c) => ({ ...c, images: [] }));
    if (!isOwn(key)) return suggestions(key, kind).map((value) => ({ value, images: [] }));
    const known = [IDEAS, before].flatMap((all) => all.filter((i) => i.style !== "text" && sameName(i.label, groupOf(key).label)).flatMap((i) => asValues(i.values)));
    const list = [...(offer[key] ?? []), ...known];
    return list.filter((v, i) => list.findIndex((x) => sameName(x.value, v.value)) === i);
  };

  const save = (group: ChoiceGroup, renames?: Record<string, string>) => {
    // Its name and look are remembered even with nothing ticked.
    setAdded((all) => (group.values.length ? all.filter((g) => g.key !== group.key) : [...all.filter((g) => g.key !== group.key), group]));
    const order = shown.includes(group.key) ? shown : [...shown, group.key];
    // Always in the order shown, so "A4 · Single line · Red" reads the same everywhere.
    onChange(
      [...groups.filter((g) => g.key !== group.key), group]
        .filter((g) => g.values.length > 0)
        .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)),
      renames && { key: group.key, renames },
    );
  };

  const toggle = (key: string, value: ChoiceValue) => {
    const group = groupOf(key);
    const at = group.values.findIndex((v) => sameName(v.value, value.value));
    if (at >= 0) {
      removed.current.set(`${key}|${group.values[at].value}`, group.values[at]);
      if (isOwn(key)) setOffer((o) => ({ ...o, [key]: optionsFor(key).concat(group.values[at]) }));
      save({ ...group, values: group.values.filter((_, i) => i !== at) });
      return;
    }
    const values = [...group.values, removed.current.get(`${key}|${value.value}`) ?? value];
    // Sizes and pages stay in their usual order; the first colour ticked is the
    // one shown first in the app.
    const order = optionsFor(key).map((v) => v.value);
    if (key !== "color") {
      const rank = (v: ChoiceValue) => (order.includes(v.value) ? order.indexOf(v.value) : order.length);
      values.sort((a, b) => rank(a) - rank(b));
    }
    save({ ...group, values });
  };

  const removeGroup = (key: string) => {
    setAdded((all) => all.filter((g) => g.key !== key));
    if (groups.some((g) => g.key === key)) onChange(groups.filter((g) => g.key !== key));
    setDraft(null);
  };

  /** One tap: ready to tick, or to use as it is. Only pictures need something first. */
  const addIdea = (idea: OwnChoice) => {
    const key = ownKey(usedKeys);
    if (idea.style === "text") return onTextsChange([...texts, toText(key, idea)]);
    if (idea.style === "photos" && !idea.values.some((v) => v.images?.length)) return setDraft({ key, isNew: true, choice: idea });
    setOffer((o) => ({ ...o, [key]: asValues(idea.values) }));
    setAdded((all) => [...all, toGroup(key, { ...idea, values: [] })]);
  };

  const saveDraft = (choice: OwnChoice, renames: Record<string, string>) => {
    const { key } = draft!;
    if (choice.style === "text") {
      const field = toText(key, choice);
      onTextsChange(texts.some((t) => t.key === key) ? texts.map((t) => (t.key === key ? field : t)) : [...texts, field]);
    } else {
      const group = toGroup(key, choice);
      if (isOwn(key)) {
        // What was offered but not ticked stays on offer, under its name of now.
        const kept = optionsFor(key).filter((v) => !(v.value in renames) && !groupOf(key).values.some((x) => sameName(x.value, v.value)));
        setOffer((o) => ({ ...o, [key]: [...group.values, ...(draft!.isNew ? [] : kept)] }));
      }
      save(group, renames);
    }
    setDraft(null);
  };

  const changeGroup = (key: string) => {
    const g = groupOf(key);
    const styles: OwnStyle[] = key === "color" ? ["colors", "buttons", "list"] : ["buttons", "colors", "list", "photos"];
    setDraft({ key, isNew: false, styles, choice: { label: g.label, style: styleOf(g), note: g.note, values: g.values } });
  };

  const room = groups.length + added.length < MAX_GROUPS;
  const fits = (i: { label: string; style: OwnStyle }) => !taken(i.label) && (i.style === "text" ? texts.length < MAX_TEXTS : room);
  // Only what belongs to this kind of item: no tip size for a book. One the
  // shop made itself is offered for the kinds it made it for.
  const usedFor = (u: AdminOwnChoice) => IDEAS.find((i) => sameName(i.label, u.label)) ?? u;
  const used = before.filter((u) => fits(u) && suits(usedFor(u), kind));
  const ideas = [
    ...Object.keys(GROUPS)
      .filter((k) => !shown.includes(k) && suits(GROUPS[k], kind))
      .map((key) => ({ label: GROUPS[key].label, kinds: GROUPS[key].kinds, add: () => setAdded((all) => [...all, { key, label: GROUPS[key].label, values: [] }]), full: !room })),
    ...IDEAS.filter((i) => suits(i, kind) && fits(i) && !used.some((u) => sameName(u.label, i.label))).map((i) => ({
      label: i.label,
      kinds: i.kinds,
      add: () => addIdea(i),
      full: false,
    })),
    // For "Something else" all of them are possible; the likely ones come first.
  ].sort((a, b) => Number(Boolean(b.kinds?.includes(kind))) - Number(Boolean(a.kinds?.includes(kind))));
  const visible = allIdeas ? ideas : ideas.slice(0, IDEAS_AT_FIRST);

  const chip =
    "h-11 px-3.5 rounded-button border border-divider bg-surface text-sm text-text-primary hover:border-primary transition-colors inline-flex items-center gap-1.5 disabled:opacity-50";

  return (
    <div className="space-y-7">
      {shown.map((key) => (
        <Group
          // Another list of suggestions starts afresh.
          key={`${key}-${isOwn(key) ? "" : kind}`}
          group={groupOf(key)}
          options={optionsFor(key)}
          onToggle={(v) => toggle(key, v)}
          onChangeIt={() => changeGroup(key)}
          disabled={disabled}
        />
      ))}

      {texts.map((t) => (
        <div key={t.key} className="flex items-center gap-3 rounded-card border border-divider px-4 py-3">
          <PenLine className="w-5 h-5 text-accent flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-text-primary text-[15px] font-semibold">{t.label}</p>
            <p className="text-text-secondary text-[13px]">
              The customer writes it{t.required ? "" : " if they want"}, up to {t.max} letters.
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              setDraft({
                key: t.key,
                isNew: false,
                styles: ["text"],
                choice: { label: t.label, style: "text", note: t.note, values: [], required: t.required, max: t.max },
              })
            }
            className="h-11 px-3 rounded-button text-sm font-medium text-primary hover:bg-surface-variant inline-flex items-center gap-1.5"
          >
            <Pencil className="w-4 h-4" /> Change
          </button>
        </div>
      ))}

      <div className="rounded-card bg-surface-variant/60 p-4">
        <p className="text-text-primary text-[15px] font-semibold">Something else to choose?</p>
        <p className="text-text-secondary text-[13px] mt-0.5">Tap one to add it, or make exactly what you need.</p>
        <button
          type="button"
          disabled={disabled || (!room && texts.length >= MAX_TEXTS)}
          onClick={() => setDraft({ key: ownKey(usedKeys), isNew: true, styles: room ? undefined : ["text"], choice: { label: "", style: room ? "buttons" : "text", values: [] } })}
          className="mt-3 w-full sm:w-auto h-12 px-5 rounded-button bg-primary text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
        >
          <Plus className="w-5 h-5" /> Make your own
        </button>
        {used.length > 0 && (
          <div className="mt-4">
            <p className="text-text-secondary text-[13px] mb-2">You made these before:</p>
            <div className="flex flex-wrap gap-2">
              {used.slice(0, 10).map((u) => (
                <button key={`${u.style}-${u.label}`} type="button" disabled={disabled} onClick={() => addIdea(u)} className={chip}>
                  <Plus className="w-4 h-4 text-accent" /> {u.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="mt-4">
          <p className="text-text-secondary text-[13px] mb-2 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Ideas for {KIND_WORDS[kind]}:
          </p>
          <div className="flex flex-wrap gap-2">
            {visible.map((i) => (
              <button key={i.label} type="button" disabled={disabled || i.full} onClick={i.add} className={chip}>
                <Plus className="w-4 h-4 text-accent" /> {i.label}
              </button>
            ))}
            {!allIdeas && visible.length < ideas.length && (
              <button type="button" onClick={() => setAllIdeas(true)} className="h-11 px-3 text-sm font-medium text-primary hover:underline">
                More ideas
              </button>
            )}
          </div>
        </div>
        {!room && <p className="text-text-secondary text-[13px] mt-3">That is the most kinds of choice one product can have ({MAX_GROUPS}).</p>}
      </div>

      {draft && (
        <OwnChoiceDialog
          key={draft.key}
          draft={draft}
          otherLabels={labels.filter((l) => draft.isNew || !sameName(l, draft.choice.label))}
          onSave={saveDraft}
          onRemove={
            draft.isNew
              ? undefined
              : draft.choice.style === "text"
                ? () => {
                    onTextsChange(texts.filter((t) => t.key !== draft.key));
                    setDraft(null);
                  }
                : () => removeGroup(draft.key)
          }
          onClose={() => setDraft(null)}
        />
      )}
    </div>
  );
}

function Group({
  group,
  options,
  onToggle,
  onChangeIt,
  disabled,
}: {
  group: ChoiceGroup;
  options: ChoiceValue[];
  onToggle: (value: ChoiceValue) => void;
  /** Opens everything about it: name, look, explanation, values. */
  onChangeIt: () => void;
  disabled?: boolean;
}) {
  const [all, setAll] = useState(false);
  const [adding, setAdding] = useState(false);
  const [own, setOwn] = useState("");
  const [hex, setHex] = useState("#C2185B");
  const style = styleOf(group);
  const isColour = style === "colors";
  const info = GROUPS[group.key];
  const looks = { buttons: "", colors: group.key === "color" ? "" : "Colours", list: "Dropdown list", photos: "Pictures" }[style];

  const known = (v: string) => options.some((o) => o.value.toLowerCase() === v.toLowerCase());
  const ticked = (v: string) => group.values.some((x) => x.value.toLowerCase() === v.toLowerCase());
  const list = [...options, ...group.values.filter((v) => !known(v.value))];
  const visible = all || isColour ? list : list.filter((o, i) => i < AT_FIRST || ticked(o.value));
  const more = list.length - visible.length;

  const add = () => {
    const value = own.trim().slice(0, 40);
    if (!value) return;
    if (!ticked(value)) onToggle(isColour ? { value, hex: hex.toUpperCase(), images: [] } : { value, images: [] });
    setOwn("");
    setAdding(false);
  };

  return (
    <div role="group" aria-label={group.label}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-text-primary text-[15px] font-semibold">
            {group.label}
            {looks && <span className="ml-2 text-xs font-medium text-text-secondary bg-surface-variant rounded-pill px-2 py-0.5">{looks}</span>}
          </h3>
          <p className="text-text-secondary text-[13px]">{info?.help ?? (group.note || "Tick the ones you have.")}</p>
        </div>
        {(group.values.length > 0 || !info) && (
          <button
            type="button"
            disabled={disabled}
            onClick={onChangeIt}
            aria-label={`Change ${group.label}`}
            className="h-11 -mt-2 px-3 rounded-button text-sm font-medium text-primary hover:bg-surface-variant inline-flex items-center gap-1.5 flex-shrink-0"
          >
            <Pencil className="w-4 h-4" /> Change
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-2">
        {visible.map((o) => {
          const mine = group.values.find((v) => v.value.toLowerCase() === o.value.toLowerCase());
          return (
            <TickButton
              key={o.value}
              on={Boolean(mine)}
              disabled={disabled}
              onClick={() => onToggle(o)}
              icon={
                isColour ? (
                  <Swatch hex={(mine ?? o).hex} />
                ) : style === "photos" && (mine ?? o).images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={(mine ?? o).images[0]} alt="" className="w-7 h-7 rounded object-cover -ml-1.5" />
                ) : group.key === "lines" ? (
                  <LinesIcon lines={o.value} light={Boolean(mine)} />
                ) : undefined
              }
            >
              {o.value}
            </TickButton>
          );
        })}
        {more > 0 && (
          <button type="button" onClick={() => setAll(true)} className="h-11 px-3 text-sm font-medium text-primary hover:underline">
            {more} more
          </button>
        )}
        {adding ? (
          <div className="flex items-end gap-2">
            {isColour && (
              <input
                type="color"
                aria-label="Pick the colour"
                value={hex}
                onChange={(e) => setHex(e.target.value)}
                className="h-11 w-12 bg-surface-variant border border-divider rounded-input p-1 cursor-pointer"
              />
            )}
            <AddBox
              label={`Your own ${group.label.toLowerCase()}`}
              placeholder={info?.example ?? "Type it here"}
              value={own}
              onChange={setOwn}
              onAdd={add}
            />
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            // A picture needs more than a name, so that one opens the window.
            onClick={() => (style === "photos" ? onChangeIt() : setAdding(true))}
            className="h-11 px-3.5 rounded-button border-2 border-dashed border-divider text-sm text-text-secondary hover:border-primary hover:text-primary transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add your own
          </button>
        )}
      </div>
    </div>
  );
}

function AddBox({
  label,
  placeholder,
  value,
  onChange,
  onAdd,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onAdd: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <input
        aria-label={label}
        className={`${boxCls()} !h-11 !w-40`}
        placeholder={placeholder}
        maxLength={40}
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Enter adds it; it must not submit the whole form.
          if (e.key === "Enter") {
            e.preventDefault();
            onAdd();
          }
        }}
      />
      <button
        type="button"
        onClick={onAdd}
        disabled={!value.trim()}
        className="h-11 px-4 rounded-button bg-primary text-white text-sm font-medium disabled:opacity-40"
      >
        Add
      </button>
    </span>
  );
}
