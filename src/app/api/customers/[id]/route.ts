import { prisma } from "@/lib/prisma";
import { makeItemHandlers } from "@/lib/api/crud";
import { customerCreateSchema, customerUpdateSchema } from "@/lib/schemas";

export const { GET, PATCH, DELETE } = makeItemHandlers({
  entityType: "Customer",
  delegate: prisma.customer as any,
  createSchema: customerCreateSchema,
  updateSchema: customerUpdateSchema,
});
