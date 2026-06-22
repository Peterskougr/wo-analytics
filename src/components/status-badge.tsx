import { cn } from "@/lib/utils";
import type { JobStatus } from "@/lib/domain";

const STYLES: Record<JobStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  WAITING_MEASUREMENTS: "bg-amber-100 text-amber-800",
  WAITING_REVIEW: "bg-blue-100 text-blue-800",
  CORRECTIONS_REQUIRED: "bg-red-100 text-red-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  SIGNED: "bg-teal-100 text-teal-800",
  SUBMITTED: "bg-indigo-100 text-indigo-800",
  COMPLETED: "bg-green-600 text-white",
  ARCHIVED: "bg-slate-300 text-slate-700",
};

export function StatusBadge({ status }: { status: JobStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        STYLES[status],
      )}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
