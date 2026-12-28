"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, Play } from "lucide-react";
import toast from "react-hot-toast";

import {
  AutomationJob,
  JobCategory,
  describeSchedule,
  useAutomationJobs,
  useRunAutomationJob,
  useUpdateAutomationJob,
} from "@/lib/api/automation";
import { useAdminMe } from "@/lib/api/auth";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { Switch } from "@/components/shared/switch";
import { formatWhen } from "@/lib/utils/date";

const CATEGORIES: { v: JobCategory; label: string; blurb: string }[] = [
  {
    v: "offers",
    label: "Offers",
    blurb: "Tell customers about prices, coupons and new products.",
  },
  {
    v: "lifecycle",
    label: "Bring customers back",
    blurb: "Sent because of something the customer did, or stopped doing.",
  },
  {
    v: "operations",
    label: "For you",
    blurb: "Alerts and daily summaries for the shop.",
  },
  {
    v: "maintenance",
    label: "Behind the scenes",
    blurb: "Keeps everything tidy. Nobody gets a message.",
  },
];

/** These go to customers, so "now" must be asked twice. */
const TO_CUSTOMERS: JobCategory[] = ["offers", "lifecycle"];

/** The time of day of a once-a-day or once-a-week schedule; null for any other. */
function timeOf(schedule: string): string | null {
  const m = /^(\d{1,2}) (\d{1,2}) \* \* (\*|\d)$/.exec(schedule.trim());
  return m ? `${m[2].padStart(2, "0")}:${m[1].padStart(2, "0")}` : null;
}
const withTime = (schedule: string, time: string): string => {
  const [h, min] = time.split(":").map(Number);
  return [min, h, ...schedule.trim().split(/\s+/).slice(2)].join(" ");
};

function StatusPill({ job }: { job: AutomationJob }) {
  if (job.running) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary">
        <Loader2 className="w-3 h-3 animate-spin" /> working
      </span>
    );
  }
  if (!job.lastStatus) {
    return null;
  }
  if (job.lastStatus === "failed") {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-medium text-error"
        title={job.lastError ?? undefined}
      >
        <AlertTriangle className="w-3 h-3" /> did not work last time
      </span>
    );
  }
  if (job.lastStatus === "skipped") {
    return null;
  }
  return null;
}

function JobRow({ job }: { job: AutomationJob }) {
  const update = useUpdateAutomationJob();
  const run = useRunAutomationJob();
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const time = timeOf(job.schedule);
  const [newTime, setNewTime] = useState(time ?? "");

  const toggle = async () => {
    try {
      await update.mutateAsync({ key: job.key, enabled: !job.enabled });
      toast.success(`${job.title}: ${job.enabled ? "off" : "on"}`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const saveSchedule = async () => {
    try {
      await update.mutateAsync({ key: job.key, schedule: withTime(job.schedule, newTime) });
      setEditing(false);
      toast.success("Time saved");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const runNow = async () => {
    setAsking(false);
    try {
      const r = await run.mutateAsync(job.key);
      if (r.status === "failed") toast.error(r.error ?? "It didn't work");
      else if (r.status === "skipped") toast("It is already working. Try again in a minute.");
      else toast.success(TO_CUSTOMERS.includes(job.category) ? `Sent to ${r.affected} customer${r.affected === 1 ? "" : "s"}` : "Done");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="flex flex-wrap sm:flex-nowrap items-start gap-x-4 gap-y-3 px-4 py-4 border-b border-divider last:border-0">
      <Switch checked={job.enabled} onChange={() => toggle()} disabled={update.isPending} label={job.title} title={job.enabled ? "Turn it off" : "Turn it on"} className="mt-0.5" />

      <div className="flex-1 min-w-[70%] sm:min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-[15px] font-medium text-text-primary">{job.title}</p>
          <StatusPill job={job} />
        </div>
        <p className="text-sm text-text-secondary mt-0.5 leading-snug">{job.description}</p>

        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {editing ? (
            <>
              <input
                type="time"
                aria-label="Time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
              />
              <button
                onClick={saveSchedule}
                disabled={update.isPending || !newTime}
                className="h-11 px-3 text-sm font-medium text-primary hover:underline disabled:opacity-50"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setNewTime(time ?? "");
                  setEditing(false);
                }}
                className="h-11 px-2 text-sm text-text-secondary hover:underline"
              >
                Cancel
              </button>
            </>
          ) : (
            <span className="text-sm text-text-secondary">
              {describeSchedule(job.schedule)}
              {time && (
                <button type="button" onClick={() => setEditing(true)} className="ml-1 h-11 px-2 font-medium text-primary hover:underline">
                  Change the time
                </button>
              )}
            </span>
          )}
          {!editing && job.lastRunAt && (
            <span className="text-sm text-text-secondary">· Last time: {formatWhen(job.lastRunAt)}</span>
          )}
        </div>

        {job.lastStatus === "failed" && job.lastError && (
          <p className="text-xs text-error mt-1 font-mono break-all">{job.lastError}</p>
        )}
      </div>

      <button
        type="button"
        onClick={() => (TO_CUSTOMERS.includes(job.category) ? setAsking(true) : void runNow())}
        disabled={run.isPending || job.running}
        className="flex items-center gap-2 border border-divider text-text-primary text-sm font-medium rounded-button h-11 px-4 hover:bg-surface-variant disabled:opacity-50 flex-shrink-0"
      >
        {run.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
        {TO_CUSTOMERS.includes(job.category) ? "Send now" : "Do it now"}
      </button>
      <ModalWrapper
        open={asking}
        onClose={() => setAsking(false)}
        title="Send this now?"
        width="max-w-sm"
        footer={
          <>
            <button type="button" onClick={() => setAsking(false)} className="h-11 px-5 rounded-button border border-divider text-text-primary text-sm font-medium hover:bg-surface-variant">
              Don&apos;t send
            </button>
            <button type="button" onClick={runNow} className="h-11 px-5 rounded-button bg-accent hover:bg-accent-dark text-text-primary text-sm font-semibold">
              Yes, send
            </button>
          </>
        }
      >
        <p className="text-text-primary text-[15px] leading-relaxed">
          <strong>{job.title}</strong>
          {" goes out to every customer it fits, right now. You can't take it back."}
        </p>
      </ModalWrapper>
    </div>
  );
}

export default function AutomationPage() {
  const { data: me } = useAdminMe();
  const jobs = useAutomationJobs();

  // Mirrors the server-side requireSuperAdmin guard on /admin/automation/*.
  // "Run now" can message every customer at once, so it stays out of reach of
  // scoped sub-admins in the UI as well as on the API.
  if (me && me.role !== "Super Admin") {
    return (
      <div className="bg-surface rounded-card shadow-card p-8 text-center max-w-md mx-auto mt-10">
        <AlertTriangle className="w-6 h-6 text-text-tertiary mx-auto mb-3" />
        <p className="text-sm font-medium text-text-primary">Only for the owner</p>
        <p className="text-[12px] text-text-tertiary mt-1">
          These can message every customer, so only a Super Admin can change them.
        </p>
      </div>
    );
  }

  if (jobs.isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-text-tertiary text-sm gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    );
  }

  if (jobs.error) {
    return (
      <div className="bg-surface rounded-card shadow-card p-6 text-sm text-error">
        Couldn&apos;t load this page: {(jobs.error as Error).message}
      </div>
    );
  }

  const all = jobs.data ?? [];
  const enabled = all.filter((j) => j.enabled).length;
  const failing = all.filter((j) => j.lastStatus === "failed").length;

  return (
    <div className="max-w-5xl">
      <p className="text-sm text-text-secondary mb-4">
        {`${enabled} of ${all.length} are on. Turn off the ones you don't want.`}
        {failing > 0 && <span className="text-error"> {failing} did not work last time.</span>}
      </p>

      <div className="space-y-4">
        {CATEGORIES.map((cat) => {
          const rows = all.filter((j) => j.category === cat.v);
          if (!rows.length) return null;
          return (
            <details key={cat.v} open={cat.v !== "maintenance"} className="bg-surface rounded-card shadow-card">
              <summary className="px-4 py-3.5 border-b border-divider cursor-pointer">
                <span className="text-[15px] font-semibold text-text-primary">{cat.label}</span>
                <span className="block text-sm text-text-secondary mt-0.5">{cat.blurb}</span>
              </summary>
              {rows.map((job) => (
                <JobRow key={job.key} job={job} />
              ))}
            </details>
          );
        })}
      </div>
    </div>
  );
}
