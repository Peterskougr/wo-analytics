import {
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  AlertTriangle,
  CheckCircle2,
  Timer,
  XCircle,
} from "lucide-react";
import { Card } from "@/components/ui";
import { getDashboardMetrics } from "@/lib/services/metrics-service";

export const dynamic = "force-dynamic";

function Metric({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <div className="rounded-lg bg-blue-50 p-3 text-blue-600">{icon}</div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-semibold text-slate-900">{value}</p>
      </div>
    </Card>
  );
}

export default async function DashboardPage() {
  const m = await getDashboardMetrics();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Dashboard</h1>
        <p className="text-sm text-slate-500">ΥΔΕ throughput at a glance</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric icon={<CalendarDays className="h-5 w-5" />} label="ΥΔΕ today" value={m.todayCount} />
        <Metric icon={<CalendarCheck className="h-5 w-5" />} label="ΥΔΕ this month" value={m.monthCount} />
        <Metric icon={<ClipboardCheck className="h-5 w-5" />} label="Pending review" value={m.pendingReview} />
        <Metric icon={<AlertTriangle className="h-5 w-5" />} label="Corrections required" value={m.correctionsRequired} />
        <Metric icon={<CheckCircle2 className="h-5 w-5" />} label="Completed" value={m.completed} />
        <Metric
          icon={<Timer className="h-5 w-5" />}
          label="Avg completion time"
          value={m.avgCompletionHours === null ? "—" : `${m.avgCompletionHours} h`}
        />
        <Metric
          icon={<XCircle className="h-5 w-5" />}
          label="Rejection rate"
          value={`${Math.round(m.rejectionRate * 100)}%`}
        />
      </div>
    </div>
  );
}
