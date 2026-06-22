import { prisma } from "@/lib/prisma";
import { makeCollectionHandlers } from "@/lib/api/crud";
import { supplyCreateSchema, supplyUpdateSchema } from "@/lib/schemas";

export const { GET, POST } = makeCollectionHandlers({
  entityType: "Supply",
  delegate: prisma.supply as any,
  createSchema: supplyCreateSchema,
  updateSchema: supplyUpdateSchema,
});
