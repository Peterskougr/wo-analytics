import type { JobSnapshot } from "@/lib/domain";
import { RULES, type QcFinding, type QcResult, type QcRule } from "./rules";

interface EvaluateOptions {
  // When provided, only rules that are global (no appliesTo) or that list this
  // action are evaluated. When omitted, every rule is evaluated.
  action?: string;
  rules?: QcRule[];
}

/**
 * Evaluate a job snapshot against the QC rule set. Pure and deterministic:
 * the same input always yields the same errors/warnings, which is what makes
 * approvals auditable. No AI is involved in producing this result.
 */
export function evaluateJob(
  job: JobSnapshot,
  options: EvaluateOptions = {},
): QcResult {
  const rules = options.rules ?? RULES;
  const errors: QcFinding[] = [];
  const warnings: QcFinding[] = [];

  for (const rule of rules) {
    // Global rules (no `appliesTo`) are always evaluated. Action-gated rules
    // are only evaluated when their action is the one being attempted, so a
    // baseline evaluation (no action) shows data-completeness issues without
    // prematurely raising later-stage gates (e.g. "signed document required").
    if (rule.appliesTo) {
      if (!options.action || !rule.appliesTo.includes(options.action)) {
        continue;
      }
    }
    const satisfied = rule.evaluate(job);
    if (satisfied) continue;

    const finding: QcFinding = {
      rule: rule.id,
      severity: rule.severity,
      message: rule.description,
    };
    if (rule.severity === "error") errors.push(finding);
    else warnings.push(finding);
  }

  return { passed: errors.length === 0, errors, warnings };
}
