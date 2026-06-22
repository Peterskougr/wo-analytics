import { prisma } from "@/lib/prisma";

export interface DashboardMetrics {
  todayCount: number;
  monthCount: number;
  pendingReview: number;
  correctionsRequired: number;
  completed: number;
  avgCompletionHours: number | null;
  rejectionRate: number; // 0..1
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    todayCount,
    monthCount,
    pendingReview,
    correctionsRequired,
    completed,
    completedJobs,
    reviewedJobsCount,
    rejectedCount,
  ] = await Promise.all([
    prisma.job.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.job.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.job.count({ where: { status: "WAITING_REVIEW" } }),
    prisma.job.count({ where: { status: "CORRECTIONS_REQUIRED" } }),
    prisma.job.count({ where: { status: { in: ["COMPLETED", "ARCHIVED"] } } }),
    prisma.job.findMany({
      where: { status: { in: ["COMPLETED", "ARCHIVED"] } },
      select: { createdAt: true, updatedAt: true },
    }),
    // Jobs that ever reached a review decision (approve or corrections).
    prisma.qcCheck.findMany({
      where: { context: { in: ["APPROVE", "REQUEST_CORRECTIONS"] } },
      select: { jobId: true },
      distinct: ["jobId"],
    }),
    prisma.auditLog.findMany({
      where: { action: "WORKFLOW_REQUEST_CORRECTIONS" },
      select: { jobId: true },
      distinct: ["jobId"],
    }),
  ]);

  let avgCompletionHours: number | null = null;
  if (completedJobs.length > 0) {
    const totalMs = completedJobs.reduce(
      (sum, j) => sum + (j.updatedAt.getTime() - j.createdAt.getTime()),
      0,
    );
    avgCompletionHours =
      Math.round((totalMs / completedJobs.length / 3_600_000) * 10) / 10;
  }

  const reviewed = reviewedJobsCount.length;
  const rejectionRate = reviewed > 0 ? rejectedCount.length / reviewed : 0;

  return {
    todayCount,
    monthCount,
    pendingReview,
    correctionsRequired,
    completed,
    avgCompletionHours,
    rejectionRate,
  };
}
