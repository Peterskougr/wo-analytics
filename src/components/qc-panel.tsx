import { AlertCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import type { QcResult } from "@/lib/qc/rules";

export function QcPanel({ qc }: { qc: QcResult }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm">
        {qc.passed ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> No blocking errors
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-medium text-red-700">
            <AlertCircle className="h-4 w-4" /> {qc.errors.length} error(s)
          </span>
        )}
      </div>
      {qc.errors.length > 0 && (
        <ul className="space-y-1.5">
          {qc.errors.map((e) => (
            <li key={e.rule} className="flex items-start gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{e.message}</span>
            </li>
          ))}
        </ul>
      )}
      {qc.warnings.length > 0 && (
        <ul className="space-y-1.5">
          {qc.warnings.map((w) => (
            <li key={w.rule} className="flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{w.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
