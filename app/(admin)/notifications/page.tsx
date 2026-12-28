"use client";

import { useRef, useState } from "react";
import { Bell, Clock, ImagePlus, Loader2, MapPin, Send, User, UserMinus, Users, X } from "lucide-react";
import toast from "react-hot-toast";

import { EmptyState } from "@/components/shared/empty-state";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { StatusChip } from "@/components/shared/status-chip";
import {
  NotificationTarget,
  PushNotificationRow,
  useAudienceCount,
  useNotificationHistory,
  useNotificationStats,
  useScheduleNotification,
  useSendNotification,
} from "@/lib/api/notifications";
import { useAdminProducts } from "@/lib/api/products";
import { ACCEPTED_IMAGE_TYPES, imageFileProblem, uploadImage } from "@/lib/api/uploads";
import { useCan } from "@/lib/hooks/use-can";
import { cn } from "@/lib/utils/cn";
import { formatWhen } from "@/lib/utils/date";

const input =
  "bg-surface-variant border border-divider rounded-input h-11 px-3 text-[15px] text-text-primary placeholder:text-text-tertiary w-full focus:outline-none focus:border-primary";
const card = "bg-surface rounded-card shadow-card p-4 lg:p-5";

const WHO: { v: NotificationTarget; label: string; icon: React.ElementType }[] = [
  { v: "all", label: "Everyone", icon: Users },
  { v: "city", label: "Some towns", icon: MapPin },
  { v: "inactive", label: "Not seen for 30 days", icon: UserMinus },
  { v: "single", label: "One customer", icon: User },
];

/** Pages of the app a message can open. The addresses are the app's own. */
const OPENS = [
  { v: "/home", label: "The home page" },
  { v: "/offers", label: "Offers" },
  { v: "/products", label: "All products" },
  { v: "product", label: "One product" },
] as const;

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "min-h-11 px-4 py-2 rounded-card border text-sm font-medium inline-flex items-center gap-2 transition-colors",
        on ? "border-primary bg-primary text-white" : "border-divider bg-surface text-text-primary hover:border-primary",
      )}
    >
      {children}
    </button>
  );
}

function Question({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-text-primary text-[15px] font-semibold">{title}</p>
      {hint && <p className="text-text-secondary text-xs mt-0.5">{hint}</p>}
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

/** The message as it pops up on the customer's phone. */
function OnThePhone({ title, body, imageUrl }: { title: string; body: string; imageUrl: string }) {
  return (
    <div className="rounded-[20px] bg-surface-variant p-3">
      <div className="bg-surface rounded-card shadow-card p-3">
        <p className="flex items-center gap-1.5 text-text-secondary text-xs">
          <Bell className="w-3 h-3" /> Carnet · now
        </p>
        <p className={cn("mt-1 text-sm font-semibold break-words", title ? "text-text-primary" : "text-text-tertiary")}>{title || "Heading"}</p>
        <p className={cn("text-[13px] leading-snug break-words", body ? "text-text-primary" : "text-text-tertiary")}>{body || "Your message"}</p>
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="mt-2 w-full max-h-40 object-cover rounded-lg" />
        )}
      </div>
    </div>
  );
}

function ProductPick({ picked, onPick }: { picked: { id: string; name: string } | null; onPick: (p: { id: string; name: string } | null) => void }) {
  const [text, setText] = useState("");
  const found = useAdminProducts({ search: text.trim() || undefined, status: "Active", page: 1, limit: 5 });
  if (picked) {
    return (
      <p className="mt-3 flex items-center gap-2 text-text-primary text-sm">
        <strong className="flex-1">{picked.name}</strong>
        <button type="button" onClick={() => onPick(null)} className="h-11 px-3 text-primary font-medium hover:underline">
          Change
        </button>
      </p>
    );
  }
  return (
    <div className="mt-3">
      <input className={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type the product's name" aria-label="Find a product" />
      <ul className="mt-1 rounded-card border border-divider divide-y divide-divider">
        {(found.data?.data ?? []).map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onPick({ id: p.id, name: p.name })} className="w-full text-left px-3 min-h-11 text-sm text-text-primary hover:bg-surface-variant">
              {p.name}
            </button>
          </li>
        ))}
        {!found.isLoading && !found.data?.data?.length && <li className="px-3 py-3 text-sm text-text-secondary">No product found</li>}
      </ul>
    </div>
  );
}

function HowItWent({ id }: { id: string }) {
  const stats = useNotificationStats(id);
  if (stats.isLoading) return <p className="text-text-secondary text-sm mt-3">Loading…</p>;
  if (!stats.data) return null;
  const s = stats.data;
  const parts = [
    ["Sent to", `${s.totalRecipients} customer${s.totalRecipients === 1 ? "" : "s"}`],
    ["Have the app with messages on", s.reachableRecipients],
    ["Reached", s.deliveredCount],
    ["Opened it", s.openCount],
  ] as const;
  return (
    <dl className="mt-3 bg-surface-variant rounded-input p-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
      {parts.map(([label, n]) => (
        <div key={label}>
          <dt className="text-text-secondary text-xs">{label}</dt>
          <dd className="text-text-primary text-base font-semibold">{n}</dd>
        </div>
      ))}
      {s.failureReason && <p className="col-span-full text-error text-xs">{s.failureReason}</p>}
    </dl>
  );
}

function sentState(n: PushNotificationRow): string {
  if (n.status === "scheduled") return "Scheduled";
  if (n.status === "cancelled") return "Cancelled";
  if (n.status === "sending") return "Processing";
  return n.status === "sent" && n.deliveredCount > 0 ? "Reached" : "Failed";
}

function SentMessages() {
  const history = useNotificationHistory({ page: 1, limit: 50 });
  const rows = history.data?.data ?? [];
  const [openId, setOpenId] = useState<string | null>(null);
  if (history.isLoading) return <p className="py-12 text-center text-text-secondary text-sm">Loading…</p>;
  if (!rows.length) return <EmptyState icon={Send} title="You haven't sent any messages yet" />;
  return (
    <ul className="divide-y divide-divider -my-2">
      {rows.map((n) => (
        <li key={n.id} className="py-3.5">
          <div className="flex items-start gap-3 flex-wrap sm:flex-nowrap">
            <div className="flex-1 min-w-0">
              <p className="text-text-primary text-[15px] font-semibold flex items-center gap-2 flex-wrap">
                {n.title} <StatusChip status={sentState(n)} />
              </p>
              <p className="text-text-primary text-sm mt-1">{n.body}</p>
              <p className="text-text-secondary text-xs mt-1">
                {n.sentAt ? `Sent ${formatWhen(n.sentAt)}` : n.scheduledAt ? `Will be sent ${formatWhen(n.scheduledAt)}` : formatWhen(n.createdAt)}
              </p>
            </div>
            <button
              type="button"
              aria-expanded={openId === n.id}
              onClick={() => setOpenId(openId === n.id ? null : n.id)}
              className="h-11 px-4 border border-divider rounded-button text-sm font-medium text-text-primary hover:bg-surface-variant whitespace-nowrap"
            >
              {openId === n.id ? "Close" : "How did it go?"}
            </button>
          </div>
          {openId === n.id && <HowItWent id={n.id} />}
        </li>
      ))}
    </ul>
  );
}

function WriteMessage({ onSent }: { onSent: () => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [opens, setOpens] = useState<(typeof OPENS)[number]["v"]>("/home");
  const [product, setProduct] = useState<{ id: string; name: string } | null>(null);
  const [target, setTarget] = useState<NotificationTarget>("all");
  const [towns, setTowns] = useState("");
  const [phone, setPhone] = useState("");
  const [later, setLater] = useState(false);
  const [at, setAt] = useState("");
  const [asking, setAsking] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const cities = towns.split(",").map((s) => s.trim()).filter(Boolean);
  const audience = useAudienceCount({ target, cities, phone });
  const send = useSendNotification();
  const schedule = useScheduleNotification();
  const busy = send.isPending || schedule.isPending;
  const people = audience.data?.count;

  const pickPhoto = async (f: File) => {
    const problem = imageFileProblem(f);
    if (problem) return void toast.error(problem);
    setUploading(true);
    try {
      setImageUrl((await uploadImage(f, "notification-image")).url);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't upload the photo");
    } finally {
      setUploading(false);
    }
  };

  const problem = (): string | null => {
    if (!title.trim()) return "Write a heading";
    if (!body.trim()) return "Write the message";
    if (opens === "product" && !product) return "Choose which product opens";
    if (target === "city" && !cities.length) return "Write the towns";
    if (target === "single" && !phone.trim()) return "Write the customer's mobile number";
    if (people === 0) return "Nobody matches that. Choose other people.";
    if (later && !at) return "Choose the day and time";
    if (later && new Date(at).getTime() < Date.now()) return "That time has passed. Choose a later one.";
    return null;
  };

  const press = () => {
    const p = problem();
    if (p) toast.error(p);
    else setAsking(true);
  };

  const go = async () => {
    const message = {
      title: title.trim(),
      body: body.trim(),
      imageUrl: imageUrl || undefined,
      deepLink: opens === "product" ? `/product/${product?.id}` : opens,
      target,
      targetCities: target === "city" ? cities : undefined,
      targetPhone: target === "single" ? phone.trim() : undefined,
    };
    try {
      if (later) {
        await schedule.mutateAsync({ ...message, scheduledAt: new Date(at).toISOString() });
        toast.success("Saved. It will be sent by itself.");
      } else {
        const r = await send.mutateAsync({ ...message, sendNow: true });
        if (r.status === "failed") toast.error(r.failureReason ?? "It didn't reach any phone");
        else toast.success(`Sent. It reached ${r.deliveredCount} phone${r.deliveredCount === 1 ? "" : "s"}.`);
      }
      setAsking(false);
      onSent();
    } catch (err) {
      toast.error((err as Error).message || "Couldn't send it");
    }
  };

  const reach =
    people === undefined ? "" : `${people.toLocaleString("en-IN")} customer${people === 1 ? "" : "s"}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
      <div className={cn(card, "lg:col-span-2 space-y-6")}>
        <Question title="What do you want to say?">
          <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} aria-label="Heading" placeholder="Heading, e.g. New notebooks are here" />
          <textarea
            className={cn(input, "h-auto py-2.5 mt-3 resize-none")}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={500}
            rows={3}
            aria-label="Message"
            placeholder="Message, e.g. A4 and A5 registers from ₹48. Order today."
          />
          <input
            ref={file}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void pickPhoto(f);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => (imageUrl ? setImageUrl("") : file.current?.click())}
            className="mt-3 h-11 px-4 inline-flex items-center gap-2 rounded-button border border-divider text-sm font-medium text-text-primary hover:bg-surface-variant disabled:opacity-60"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : imageUrl ? <X className="w-4 h-4" /> : <ImagePlus className="w-4 h-4" />}
            {uploading ? "Uploading…" : imageUrl ? "Remove the photo" : "Add a photo"}
          </button>
        </Question>

        <Question title="What opens when they tap it?">
          <div className="flex gap-2 flex-wrap">
            {OPENS.map((o) => (
              <Choice key={o.v} on={opens === o.v} onClick={() => setOpens(o.v)}>
                {o.label}
              </Choice>
            ))}
          </div>
          {opens === "product" && <ProductPick picked={product} onPick={setProduct} />}
        </Question>

        <Question title="Who gets it?">
          <div className="flex gap-2 flex-wrap">
            {WHO.map(({ v, label, icon: Icon }) => (
              <Choice key={v} on={target === v} onClick={() => setTarget(v)}>
                <Icon className="w-4 h-4" /> {label}
              </Choice>
            ))}
          </div>
          {target === "city" && (
            <input className={cn(input, "mt-3")} value={towns} onChange={(e) => setTowns(e.target.value)} aria-label="Towns" placeholder="Godhra, Halol, Vadodara" />
          )}
          {target === "single" && (
            <input className={cn(input, "mt-3")} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" aria-label="Mobile number" placeholder="Mobile number, e.g. +91 98765 43210" />
          )}
        </Question>

        <Question title="When?">
          <div className="flex gap-2 flex-wrap items-center">
            <Choice on={!later} onClick={() => setLater(false)}>
              <Send className="w-4 h-4" /> Now
            </Choice>
            <Choice on={later} onClick={() => setLater(true)}>
              <Clock className="w-4 h-4" /> Later
            </Choice>
            {later && (
              <input type="datetime-local" aria-label="Day and time" value={at} onChange={(e) => setAt(e.target.value)} className={cn(input, "w-auto")} />
            )}
          </div>
        </Question>
      </div>

      <aside className={cn(card, "space-y-4 lg:sticky lg:top-0")}>
        <p className="text-text-primary text-[15px] font-semibold">On the customer&apos;s phone</p>
        <OnThePhone title={title} body={body} imageUrl={imageUrl} />
        <p className="text-text-primary text-sm">
          {audience.isLoading ? "Counting…" : reach ? <>Goes to <strong>{reach}</strong></> : "Choose who gets it"}
        </p>
        <button
          type="button"
          onClick={press}
          disabled={busy || uploading}
          className="w-full h-12 rounded-button bg-accent hover:bg-accent-dark text-text-primary text-base font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {later ? <Clock className="w-4 h-4" /> : <Send className="w-4 h-4" />}
          {later ? "Send later" : "Send"}
        </button>
      </aside>

      <ModalWrapper
        open={asking}
        onClose={() => setAsking(false)}
        title={later ? "Send this later?" : "Send this now?"}
        width="max-w-sm"
        footer={
          <>
            <button type="button" onClick={() => setAsking(false)} className="h-11 px-5 rounded-button border border-divider text-text-primary text-sm font-medium hover:bg-surface-variant">
              Go back
            </button>
            <button type="button" onClick={go} disabled={busy} className="h-11 px-5 rounded-button bg-accent hover:bg-accent-dark text-text-primary text-sm font-semibold disabled:opacity-60">
              {busy ? "Sending…" : later ? "Yes, send later" : "Yes, send"}
            </button>
          </>
        }
      >
        <OnThePhone title={title} body={body} imageUrl={imageUrl} />
        <p className="mt-4 text-text-primary text-[15px]">
          It goes to <strong>{reach || "the people you chose"}</strong>
          {later && at ? ` on ${formatWhen(new Date(at).toISOString())}` : ""}. {later ? "" : "You can't take it back."}
        </p>
      </ModalWrapper>
    </div>
  );
}

export default function NotificationsPage() {
  const { can } = useCan();
  const canSend = can("notifications:send");
  const [tab, setTab] = useState<"write" | "sent">("write");
  const showing = canSend ? tab : "sent";
  return (
    <div className="space-y-4">
      {canSend && (
        <div className="flex gap-2">
          <Choice on={tab === "write"} onClick={() => setTab("write")}>New message</Choice>
          <Choice on={tab === "sent"} onClick={() => setTab("sent")}>Sent messages</Choice>
        </div>
      )}
      {showing === "write" ? (
        <WriteMessage onSent={() => setTab("sent")} />
      ) : (
        <div className={card}>
          <SentMessages />
        </div>
      )}
    </div>
  );
}
