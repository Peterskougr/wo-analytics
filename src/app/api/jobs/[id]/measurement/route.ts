import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";
import { measurementSchema } from "@/lib/schemas";

// Create-or-update the single measurement record attached to a job.
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => null);
  const parsed = measurementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const job = await prisma.job.findUnique({ where: { id: params.id } });
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

  const existing = await prisma.measurement.findUnique({ where: { jobId: params.id } });
  const user = await getCurrentUser();
  const measurement = await prisma.measurement.upsert({
    where: { jobId: params.id },
    create: { jobId: params.id, ...parsed.data },
    update: parsed.data,
  });
  await recordAudit({
    userId: user?.id,
    jobId: params.id,
    action: existing ? "UPDATE" : "CREATE",
    entityType: "Measurement",
    entityId: measurement.id,
    oldValue: existing ?? undefined,
    newValue: parsed.data,
  });
  return NextResponse.json(measurement);
}
