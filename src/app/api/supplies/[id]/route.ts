import { prisma } from "@/lib/prisma";
import { makeItemHandlers } from "@/lib/api/crud";
import { supplyCreateSchema, supplyUpdateSchema } from "@/lib/schemas";

export const { GET, PATCH, DELETE } = makeItemHandlers({
  entityType: "Supply",
  delegate: prisma.supply as any,
  createSchema: supplyCreateSchema,
  updateSchema: supplyUpdateSchema,
});
