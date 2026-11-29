import { Badge } from "@/components/ui/badge";
import type { JobStatus } from "@/types/api";

const statusStyles: Record<JobStatus, string> = {
  QUEUED: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
  PROCESSING: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
  FAILED: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300",
  CANCELLED: "border-gray-200 bg-gray-50 text-gray-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300",
};

const statusLabels: Record<JobStatus, string> = {
  QUEUED: "Queued",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const isActive = status === "QUEUED" || status === "PROCESSING";

  return (
    <Badge variant="outline" className={`gap-1.5 ${statusStyles[status]}`}>
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${
          isActive ? "animate-pulse bg-current" : "bg-current"
        }`}
      />
      {statusLabels[status]}
    </Badge>
  );
}
