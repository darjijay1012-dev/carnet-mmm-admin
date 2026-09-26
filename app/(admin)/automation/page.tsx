"use client";

import { useState } from "react";
import { AlertTriangle, Check, Loader2, Play, RotateCw } from "lucide-react";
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

const CATEGORIES: { v: JobCategory; label: string; blurb: string }[] = [
  {
    v: "offers",
    label: "Offers & deals",
    blurb: "Marketing pushes sent to customers in the mobile app.",
  },
  {
    v: "lifecycle",
    label: "Customer lifecycle",
    blurb: "Re-engagement based on each customer's own history.",
  },
  {
    v: "operations",
    label: "Operations",
    blurb: "Keeps the admin panel and daily reporting current.",
  },
  {
    v: "maintenance",
    label: "Maintenance",
    blurb: "Housekeeping with no customer-visible output.",
  },
];

function relative(iso: string | null): string {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function StatusPill({ job }: { job: AutomationJob }) {
  if (job.running) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-text-secondary">
        <Loader2 className="w-3 h-3 animate-spin" /> running
      </span>
    );
  }
  if (!job.lastStatus) {
    return <span className="text-[11px] text-text-tertiary">not run yet</span>;
  }
  if (job.lastStatus === "failed") {
    return (
      <span
        className="inline-flex items-center gap-1 text-[11px] font-medium text-error"
        title={job.lastError ?? undefined}
      >
        <AlertTriangle className="w-3 h-3" /> failed
      </span>
    );
  }
  if (job.lastStatus === "skipped") {
    return <span className="text-[11px] font-medium text-text-tertiary">skipped</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
      <Check className="w-3 h-3" /> ok
    </span>
  );
}

function JobRow({ job }: { job: AutomationJob }) {
  const update = useUpdateAutomationJob();
  const run = useRunAutomationJob();
  const [editing, setEditing] = useState(false);
  const [schedule, setSchedule] = useState(job.schedule);

  const toggle = async () => {
    try {
      await update.mutateAsync({ key: job.key, enabled: !job.enabled });
      toast.success(`${job.title} ${job.enabled ? "paused" : "enabled"}`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const saveSchedule = async () => {
    try {
      await update.mutateAsync({ key: job.key, schedule });
      setEditing(false);
      toast.success("Schedule updated");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const runNow = async () => {
    try {
      const r = await run.mutateAsync(job.key);
      if (r.status === "failed") toast.error(r.error ?? "Job failed");
      else if (r.status === "skipped") toast("Already running — skipped");
      else toast.success(`${job.title}: ${r.affected} affected`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="flex items-start gap-4 px-4 py-3.5 border-b border-divider last:border-0">
      <button
        onClick={toggle}
        disabled={update.isPending}
        title={job.enabled ? "Pause this job" : "Enable this job"}
        className={`relative w-10 h-5 rounded-pill transition-colors flex-shrink-0 mt-0.5 disabled:opacity-50 ${
          job.enabled ? "bg-accent" : "bg-surface-variant border border-divider"
        }`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
            job.enabled ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-medium text-text-primary">{job.title}</p>
          <StatusPill job={job} />
        </div>
        <p className="text-[11.5px] text-text-tertiary mt-0.5 leading-snug">{job.description}</p>

        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {editing ? (
            <>
              <input
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder={job.defaultSchedule}
                className="bg-surface-variant border border-divider rounded-input h-7 px-2 text-[11.5px] font-mono text-text-primary w-40 focus:outline-none focus:border-primary"
              />
              <button
                onClick={saveSchedule}
                disabled={update.isPending}
                className="text-[11.5px] font-medium text-accent hover:underline disabled:opacity-50"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setSchedule(job.schedule);
                  setEditing(false);
                }}
                className="text-[11.5px] text-text-tertiary hover:underline"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditing(true)}
              title={job.schedule}
              className="text-[11.5px] text-text-secondary hover:text-text-primary"
            >
              {describeSchedule(job.schedule)}
              <span className="text-text-tertiary"> · edit</span>
            </button>
          )}
          <span className="text-[11.5px] text-text-tertiary">
            · last run {relative(job.lastRunAt)}
            {job.lastAffected != null && job.lastStatus === "ok"
              ? ` · ${job.lastAffected} affected`
              : ""}
          </span>
        </div>

        {job.lastStatus === "failed" && job.lastError && (
          <p className="text-[11px] text-error mt-1 font-mono break-all">{job.lastError}</p>
        )}
      </div>

      <button
        onClick={runNow}
        disabled={run.isPending || job.running}
        title="Run this job immediately"
        className="flex items-center gap-1.5 border border-divider text-text-secondary text-[12px] rounded-button h-8 px-3 hover:bg-surface-variant disabled:opacity-50 flex-shrink-0"
      >
        {run.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
        Run now
      </button>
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
        <p className="text-sm font-medium text-text-primary">Super Admin only</p>
        <p className="text-[12px] text-text-tertiary mt-1">
          Automation can send notifications to every customer, so it is restricted to Super Admins.
        </p>
      </div>
    );
  }

  if (jobs.isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-text-tertiary text-sm gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading automation…
      </div>
    );
  }

  if (jobs.error) {
    return (
      <div className="bg-surface rounded-card shadow-card p-6 text-sm text-error">
        Couldn&apos;t load jobs: {(jobs.error as Error).message}
      </div>
    );
  }

  const all = jobs.data ?? [];
  const enabled = all.filter((j) => j.enabled).length;
  const failing = all.filter((j) => j.lastStatus === "failed").length;

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-4 -mt-2">
        <div>
          <p className="text-sm text-text-secondary">
            {enabled} of {all.length} jobs enabled
            {failing > 0 && <span className="text-error"> · {failing} failing</span>}
          </p>
        </div>
        <button
          onClick={() => jobs.refetch()}
          disabled={jobs.isFetching}
          className="flex items-center gap-1.5 border border-divider text-text-secondary text-[12px] rounded-button h-8 px-3 hover:bg-surface-variant disabled:opacity-50"
        >
          <RotateCw className={`w-3 h-3 ${jobs.isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="space-y-4">
        {CATEGORIES.map((cat) => {
          const rows = all.filter((j) => j.category === cat.v);
          if (!rows.length) return null;
          return (
            <div key={cat.v} className="bg-surface rounded-card shadow-card overflow-hidden">
              <div className="px-4 py-3 border-b border-divider">
                <p className="text-sm font-semibold text-text-primary">{cat.label}</p>
                <p className="text-[11.5px] text-text-tertiary mt-0.5">{cat.blurb}</p>
              </div>
              {rows.map((job) => (
                <JobRow key={job.key} job={job} />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
