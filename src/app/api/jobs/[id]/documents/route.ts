import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { documentTypeSchema } from "@/lib/schemas";
import { generateDocument } from "@/lib/services/document-service";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const documents = await prisma.document.findMany({
    where: { jobId: params.id },
    orderBy: { generatedAt: "desc" },
  });
  return NextResponse.json(documents);
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => null);
  const parsed = documentTypeSchema.safeParse(body?.type);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid document type" }, { status: 400 });
  }
  const user = await getCurrentUser();
  try {
    const doc = await generateDocument(params.id, parsed.data, user?.id ?? null);
    return NextResponse.json(doc, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
