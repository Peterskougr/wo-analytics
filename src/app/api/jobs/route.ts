import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";
import { jobCreateSchema } from "@/lib/schemas";
import { jobInclude, nextJobReference } from "@/lib/services/job-service";
import type { JobStatus } from "@/lib/domain";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") as JobStatus | null;
  const electricianId = searchParams.get("electricianId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: any = {};
  if (status) where.status = status;
  if (electricianId) where.electricianId = electricianId;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const jobs = await prisma.job.findMany({
    where,
    include: jobInclude,
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(jobs);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = jobCreateSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const user = await getCurrentUser();
  const reference = await nextJobReference();
  const job = await prisma.job.create({
    data: { reference, ...parsed.data, ownerId: parsed.data.ownerId ?? user?.id },
    include: jobInclude,
  });
  await recordAudit({
    userId: user?.id,
    jobId: job.id,
    action: "CREATE",
    entityType: "Job",
    entityId: job.id,
    newValue: { reference, status: job.status },
  });
  return NextResponse.json(job, { status: 201 });
}
