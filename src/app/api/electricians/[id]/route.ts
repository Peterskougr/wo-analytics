import { prisma } from "@/lib/prisma";
import { makeItemHandlers } from "@/lib/api/crud";
import { electricianCreateSchema, electricianUpdateSchema } from "@/lib/schemas";

export const { GET, PATCH, DELETE } = makeItemHandlers({
  entityType: "Electrician",
  delegate: prisma.electrician as any,
  createSchema: electricianCreateSchema,
  updateSchema: electricianUpdateSchema,
});
