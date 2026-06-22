import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { attachmentTypeSchema } from "@/lib/schemas";
import { saveAttachment } from "@/lib/services/attachment-service";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const attachments = await prisma.attachment.findMany({
    where: { jobId: params.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(attachments);
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const form = await req.formData();
  const file = form.get("file");
  const typeRaw = form.get("type");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }
  const parsedType = attachmentTypeSchema.safeParse(typeRaw);
  if (!parsedType.success) {
    return NextResponse.json({ error: "Invalid attachment type" }, { status: 400 });
  }
  const user = await getCurrentUser();
  try {
    const attachment = await saveAttachment({
      jobId: params.id,
      type: parsedType.data,
      fileName: file.name,
      mimeType: file.type,
      bytes: Buffer.from(await file.arrayBuffer()),
      userId: user?.id,
    });
    return NextResponse.json(attachment, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
