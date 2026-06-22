import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { JobSnapshot } from "@/lib/domain";

// Canonical include used whenever a job is loaded for QC / documents / detail.
export const jobInclude = {
  owner: true,
  customer: true,
  property: true,
  supply: true,
  electrician: true,
  measurement: true,
  attachments: true,
  documents: true,
  qcChecks: { orderBy: { createdAt: "desc" } },
} satisfies Prisma.JobInclude;

export type JobWithRelations = Prisma.JobGetPayload<{ include: typeof jobInclude }>;

export function getJobWithRelations(id: string) {
  return prisma.job.findUnique({ where: { id }, include: jobInclude });
}

/** Map a fully-loaded Prisma job into the framework-agnostic QC/doc snapshot. */
export function toSnapshot(job: JobWithRelations): JobSnapshot {
  return {
    id: job.id,
    reference: job.reference,
    status: job.status,
    customer: job.customer
      ? {
          name: job.customer.name,
          afm: job.customer.afm,
          phone: job.customer.phone,
          email: job.customer.email,
        }
      : null,
    property: job.property
      ? {
          address: job.property.address,
          city: job.property.city,
          postalCode: job.property.postalCode,
          floor: job.property.floor,
          usageType: job.property.usageType,
        }
      : null,
    supply: job.supply
      ? {
          supplyNumber: job.supply.supplyNumber,
          phaseType: job.supply.phaseType,
          powerKva: job.supply.powerKva,
          meterNumber: job.supply.meterNumber,
        }
      : null,
    electrician: job.electrician
      ? {
          name: job.electrician.name,
          licenseNumber: job.electrician.licenseNumber,
          phone: job.electrician.phone,
          email: job.electrician.email,
        }
      : null,
    measurement: job.measurement
      ? {
          groundResistanceOhm: job.measurement.groundResistanceOhm,
          insulationResistanceMohm: job.measurement.insulationResistanceMohm,
          loopImpedanceOhm: job.measurement.loopImpedanceOhm,
          rcdTripTimeMs: job.measurement.rcdTripTimeMs,
          rcdTripCurrentMa: job.measurement.rcdTripCurrentMa,
          continuityResult: job.measurement.continuityResult,
          measurementNotes: job.measurement.measurementNotes,
        }
      : null,
    attachments: job.attachments.map((a) => ({ type: a.type })),
    documents: job.documents.map((d) => ({ type: d.type })),
  };
}

/** Generate the next human-friendly job reference (UDE-YYYY-NNNN). */
export async function nextJobReference(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.job.count({
    where: { reference: { startsWith: `UDE-${year}-` } },
  });
  return `UDE-${year}-${String(count + 1).padStart(4, "0")}`;
}
