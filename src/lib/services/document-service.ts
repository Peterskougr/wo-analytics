import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { getStorage, buildStorageKey } from "@/lib/storage";
import { renderDocument } from "@/lib/documents/generator";
import type { DocumentType } from "@/lib/domain";
import { getJobWithRelations, toSnapshot } from "./job-service";

/** Render a document, store its bytes, and persist a Document record + audit. */
export async function generateDocument(
  jobId: string,
  type: DocumentType,
  userId: string | null,
) {
  const job = await getJobWithRelations(jobId);
  if (!job) throw new Error("Job not found");

  const rendered = await renderDocument(type, toSnapshot(job), new Date());
  const storageKey = buildStorageKey(jobId, "documents", rendered.fileName);
  await getStorage().put(storageKey, rendered.bytes);

  const doc = await prisma.document.create({
    data: { jobId, type, fileName: rendered.fileName, storageKey },
  });

  await recordAudit({
    userId,
    jobId,
    action: "DOCUMENT_GENERATED",
    entityType: "Document",
    entityId: doc.id,
    newValue: { type, fileName: rendered.fileName },
  });

  return doc;
}
