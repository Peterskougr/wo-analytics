import { prisma } from "@/lib/prisma";
import { makeCollectionHandlers } from "@/lib/api/crud";
import { customerCreateSchema, customerUpdateSchema } from "@/lib/schemas";

export const { GET, POST } = makeCollectionHandlers({
  entityType: "Customer",
  delegate: prisma.customer as any,
  createSchema: customerCreateSchema,
  updateSchema: customerUpdateSchema,
});
