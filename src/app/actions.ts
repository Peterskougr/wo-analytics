"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";
import {
  customerCreateSchema,
  propertyCreateSchema,
  supplyCreateSchema,
  electricianCreateSchema,
  jobUpdateSchema,
  measurementSchema,
  workflowActionSchema,
  documentTypeSchema,
} from "@/lib/schemas";
import { nextJobReference } from "@/lib/services/job-service";
import { performWorkflowAction } from "@/lib/services/workflow-service";
import { generateDocument } from "@/lib/services/document-service";
import { deleteAttachment } from "@/lib/services/attachment-service";

function formObject(formData: FormData): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (value instanceof File) continue;
    obj[key] = value === "" ? undefined : value;
  }
  return obj;
}

// --- Reference entities ------------------------------------------------------

export async function createCustomer(formData: FormData) {
  const data = customerCreateSchema.parse(formObject(formData));
  const user = await getCurrentUser();
  const c = await prisma.customer.create({ data });
  await recordAudit({ userId: user?.id, action: "CREATE", entityType: "Customer", entityId: c.id, newValue: data });
  revalidatePath("/customers");
}

export async function createProperty(formData: FormData) {
  const data = propertyCreateSchema.parse(formObject(formData));
  const user = await getCurrentUser();
  const p = await prisma.property.create({ data });
  await recordAudit({ userId: user?.id, action: "CREATE", entityType: "Property", entityId: p.id, newValue: data });
  revalidatePath("/properties");
}

export async function createSupply(formData: FormData) {
  const data = supplyCreateSchema.parse(formObject(formData));
  const user = await getCurrentUser();
  const s = await prisma.supply.create({ data });
  await recordAudit({ userId: user?.id, action: "CREATE", entityType: "Supply", entityId: s.id, newValue: data });
  revalidatePath("/supplies");
}

export async function createElectrician(formData: FormData) {
  const data = electricianCreateSchema.parse(formObject(formData));
  const user = await getCurrentUser();
  const e = await prisma.electrician.create({ data });
  await recordAudit({ userId: user?.id, action: "CREATE", entityType: "Electrician", entityId: e.id, newValue: data });
  revalidatePath("/electricians");
}

// --- Jobs --------------------------------------------------------------------

export async function createJob(formData: FormData) {
  const data = jobUpdateSchema.parse(formObject(formData));
  const user = await getCurrentUser();
  const reference = await nextJobReference();
  const job = await prisma.job.create({
    data: { reference, ...data, ownerId: data.ownerId ?? user?.id },
  });
  await recordAudit({
    userId: user?.id, jobId: job.id, action: "CREATE", entityType: "Job", entityId: job.id,
    newValue: { reference, status: job.status },
  });
  redirect(`/jobs/${job.id}`);
}

export async function updateJob(jobId: string, formData: FormData) {
  const data = jobUpdateSchema.parse(formObject(formData));
  const existing = await prisma.job.findUnique({ where: { id: jobId } });
  const user = await getCurrentUser();
  await prisma.job.update({ where: { id: jobId }, data });
  await recordAudit({
    userId: user?.id, jobId, action: "UPDATE", entityType: "Job", entityId: jobId,
    oldValue: existing ?? undefined, newValue: data,
  });
  revalidatePath(`/jobs/${jobId}`);
}

export async function saveMeasurement(jobId: string, formData: FormData) {
  const data = measurementSchema.parse(formObject(formData));
  const existing = await prisma.measurement.findUnique({ where: { jobId } });
  const user = await getCurrentUser();
  const m = await prisma.measurement.upsert({
    where: { jobId },
    create: { jobId, ...data },
    update: data,
  });
  await recordAudit({
    userId: user?.id, jobId, action: existing ? "UPDATE" : "CREATE",
    entityType: "Measurement", entityId: m.id, oldValue: existing ?? undefined, newValue: data,
  });
  revalidatePath(`/jobs/${jobId}`);
}

export async function runWorkflowAction(jobId: string, formData: FormData) {
  const action = workflowActionSchema.parse(formData.get("action"));
  const user = await getCurrentUser();
  await performWorkflowAction(jobId, action, user?.id ?? null);
  revalidatePath(`/jobs/${jobId}`);
}

export async function generateDocumentAction(jobId: string, formData: FormData) {
  const type = documentTypeSchema.parse(formData.get("type"));
  const user = await getCurrentUser();
  await generateDocument(jobId, type, user?.id ?? null);
  revalidatePath(`/jobs/${jobId}`);
}

export async function deleteAttachmentAction(jobId: string, attachmentId: string) {
  const user = await getCurrentUser();
  await deleteAttachment(attachmentId, user?.id);
  revalidatePath(`/jobs/${jobId}`);
}
