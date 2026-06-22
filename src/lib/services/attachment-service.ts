import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { getStorage, buildStorageKey } from "@/lib/storage";
import type { AttachmentType } from "@/lib/domain";

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
};

export function isAllowedMime(mime: string): boolean {
  return mime in ALLOWED_MIME;
}

export async function saveAttachment(params: {
  jobId: string;
  type: AttachmentType;
  fileName: string;
  mimeType: string;
  bytes: Buffer;
  userId?: string | null;
}) {
  if (!isAllowedMime(params.mimeType)) {
    throw new Error(`Unsupported file type: ${params.mimeType}. Allowed: jpg, png, pdf`);
  }
  const storageKey = buildStorageKey(
    params.jobId,
    params.type.toLowerCase(),
    params.fileName,
  );
  await getStorage().put(storageKey, params.bytes);

  const attachment = await prisma.attachment.create({
    data: {
      jobId: params.jobId,
      type: params.type,
      fileName: params.fileName,
      mimeType: params.mimeType,
      size: params.bytes.length,
      storageKey,
    },
  });
  await recordAudit({
    userId: params.userId,
    jobId: params.jobId,
    action: "ATTACHMENT_UPLOADED",
    entityType: "Attachment",
    entityId: attachment.id,
    newValue: { type: params.type, fileName: params.fileName },
  });
  return attachment;
}

export async function deleteAttachment(id: string, userId?: string | null) {
  const attachment = await prisma.attachment.findUnique({ where: { id } });
  if (!attachment) throw new Error("Attachment not found");
  await getStorage().delete(attachment.storageKey).catch(() => {});
  await prisma.attachment.delete({ where: { id } });
  await recordAudit({
    userId,
    jobId: attachment.jobId,
    action: "ATTACHMENT_DELETED",
    entityType: "Attachment",
    entityId: id,
    oldValue: { type: attachment.type, fileName: attachment.fileName },
  });
}
