import { z } from "zod";
import {
  PHASE_TYPES,
  CONTINUITY_RESULTS,
  ATTACHMENT_TYPES,
  DOCUMENT_TYPES,
  WORKFLOW_ACTIONS,
  ROLES,
} from "@/lib/domain";

const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v));

export const customerCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  afm: optionalString,
  phone: optionalString,
  email: optionalString,
});
export const customerUpdateSchema = customerCreateSchema.partial();

export const propertyCreateSchema = z.object({
  address: z.string().trim().min(1, "Address is required"),
  city: optionalString,
  postalCode: optionalString,
  floor: optionalString,
  usageType: optionalString,
});
export const propertyUpdateSchema = propertyCreateSchema.partial();

export const supplyCreateSchema = z.object({
  supplyNumber: z.string().trim().min(1, "Supply number is required"),
  phaseType: z.enum(PHASE_TYPES).optional(),
  powerKva: z.coerce.number().nonnegative().optional(),
  meterNumber: optionalString,
});
export const supplyUpdateSchema = supplyCreateSchema.partial();

export const electricianCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  licenseNumber: optionalString,
  phone: optionalString,
  email: optionalString,
});
export const electricianUpdateSchema = electricianCreateSchema.partial();

export const jobCreateSchema = z.object({
  notes: optionalString,
  ownerId: optionalString,
  customerId: optionalString,
  propertyId: optionalString,
  supplyId: optionalString,
  electricianId: optionalString,
});
export const jobUpdateSchema = jobCreateSchema.partial();

export const measurementSchema = z.object({
  groundResistanceOhm: z.coerce.number().optional().nullable(),
  insulationResistanceMohm: z.coerce.number().optional().nullable(),
  loopImpedanceOhm: z.coerce.number().optional().nullable(),
  rcdTripTimeMs: z.coerce.number().optional().nullable(),
  rcdTripCurrentMa: z.coerce.number().optional().nullable(),
  continuityResult: z.enum(CONTINUITY_RESULTS).optional().nullable(),
  measurementNotes: optionalString.nullable(),
});

export const attachmentTypeSchema = z.enum(ATTACHMENT_TYPES);
export const documentTypeSchema = z.enum(DOCUMENT_TYPES);
export const workflowActionSchema = z.enum(WORKFLOW_ACTIONS);
export const roleSchema = z.enum(ROLES);
