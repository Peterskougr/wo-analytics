import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get("jobId") ?? undefined;
  const take = Math.min(Number(searchParams.get("limit") ?? 100), 500);
  const logs = await prisma.auditLog.findMany({
    where: jobId ? { jobId } : undefined,
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take,
  });
  return NextResponse.json(logs);
}
