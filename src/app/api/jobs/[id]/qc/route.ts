import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateJob } from "@/lib/qc/engine";
import { getJobWithRelations, toSnapshot } from "@/lib/services/job-service";

// GET evaluates the job live (optionally scoped to ?action=...) without
// persisting. POST persists a QcCheck snapshot.
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const job = await getJobWithRelations(params.id);
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const action = new URL(req.url).searchParams.get("action") ?? undefined;
  const result = evaluateJob(toSnapshot(job), { action });
  return NextResponse.json(result);
}

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const job = await getJobWithRelations(params.id);
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const result = evaluateJob(toSnapshot(job));
  const check = await prisma.qcCheck.create({
    data: { jobId: params.id, passed: result.passed, result: result as object, context: "MANUAL" },
  });
  return NextResponse.json(check, { status: 201 });
}
