import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";
import { jobUpdateSchema } from "@/lib/schemas";
import { jobInclude } from "@/lib/services/job-service";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const job = await prisma.job.findUnique({ where: { id: params.id }, include: jobInclude });
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(job);
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => null);
  const parsed = jobUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const existing = await prisma.job.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const user = await getCurrentUser();
  const job = await prisma.job.update({
    where: { id: params.id },
    data: parsed.data,
    include: jobInclude,
  });
  await recordAudit({
    userId: user?.id,
    jobId: params.id,
    action: "UPDATE",
    entityType: "Job",
    entityId: params.id,
    oldValue: existing,
    newValue: parsed.data,
  });
  return NextResponse.json(job);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const existing = await prisma.job.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const user = await getCurrentUser();
  await prisma.job.delete({ where: { id: params.id } });
  await recordAudit({
    userId: user?.id,
    action: "DELETE",
    entityType: "Job",
    entityId: params.id,
    oldValue: existing,
  });
  return NextResponse.json({ ok: true });
}
