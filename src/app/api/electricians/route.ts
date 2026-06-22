import { prisma } from "@/lib/prisma";
import { makeCollectionHandlers } from "@/lib/api/crud";
import { electricianCreateSchema, electricianUpdateSchema } from "@/lib/schemas";

export const { GET, POST } = makeCollectionHandlers({
  entityType: "Electrician",
  delegate: prisma.electrician as any,
  createSchema: electricianCreateSchema,
  updateSchema: electricianUpdateSchema,
});
