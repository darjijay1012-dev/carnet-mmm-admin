import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { get, patch, post } from "./client";

export type JobCategory = "offers" | "lifecycle" | "operations" | "maintenance";
export type JobStatus = "ok" | "failed" | "skipped" | "running" | null;

export interface AutomationJob {
  key: string;
  title: string;
  description: string;
  category: JobCategory;
  /** Active cron expression — the override if set, otherwise defaultSchedule. */
  schedule: string;
  defaultSchedule: string;
  enabled: boolean;
  params: Record<string, unknown>;
  lastRunAt: string | null;
  lastStatus: JobStatus;
  lastDurationMs: number | null;
  /** Pushes sent or rows changed on the last run. */
  lastAffected: number | null;
  lastError: string | null;
  runCount: number;
  running: boolean;
}

export interface JobRun {
  id: string;
  jobKey: string;
  trigger: "schedule" | "manual";
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  status: Exclude<JobStatus, null>;
  affected: number;
  error: string | null;
}

export function useAutomationJobs() {
  return useQuery({
    queryKey: ["admin", "automation", "jobs"],
    queryFn: () => get<AutomationJob[]>("/admin/automation/jobs"),
    // Reflects a "Run now" finishing without the operator reloading.
    refetchInterval: 30_000,
  });
}

export function useUpdateAutomationJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      key,
      ...body
    }: {
      key: string;
      enabled?: boolean;
      schedule?: string;
      params?: Record<string, unknown>;
    }) => patch<AutomationJob>(`/admin/automation/jobs/${key}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "automation"] }),
  });
}

export function useRunAutomationJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: string) =>
      post<{ key: string; status: string; affected: number; error?: string }>(
        `/admin/automation/jobs/${key}/run`,
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "automation"] }),
  });
}

export function useAutomationRuns(jobKey?: string) {
  return useQuery({
    queryKey: ["admin", "automation", "runs", jobKey ?? "all"],
    queryFn: () =>
      get<JobRun[]>(`/admin/automation/runs${jobKey ? `?jobKey=${encodeURIComponent(jobKey)}` : ""}`),
  });
}

/** "11:00 am", "3:30 pm" */
function clock(hour: string, min: string): string {
  const h = Number(hour);
  return `${h % 12 || 12}:${min.padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/**
 * Render a cron expression as something an operator can read at a glance.
 * Covers the shapes this project's jobs actually use and falls back to the raw
 * expression for anything else — a wrong plain-English guess is worse than the
 * cron string itself.
 */
export function describeSchedule(expr: string): string {
  const MAP: Record<string, string> = {
    "* * * * *": "Every minute",
    "*/10 * * * *": "Every 10 minutes",
    "*/15 * * * *": "Every 15 minutes",
    "0 */4 * * *": "Every 4 hours",
    "0 */6 * * *": "Every 6 hours",
  };
  if (MAP[expr]) return MAP[expr];

  const parts = expr.split(/\s+/);
  if (parts.length !== 5) return expr;
  const [min, hour, dom, mon, dow] = parts;
  if (dom !== "*" || mon !== "*" || min.includes("*") || hour.includes("*")) return expr;

  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  if (dow === "*") return `Every day at ${clock(hour, min)}`;
  const day = DAYS[Number(dow)];
  return day ? `Every ${day} at ${clock(hour, min)}` : expr;
}
