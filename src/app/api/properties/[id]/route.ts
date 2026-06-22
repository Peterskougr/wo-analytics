import { prisma } from "@/lib/prisma";
import { makeItemHandlers } from "@/lib/api/crud";
import { propertyCreateSchema, propertyUpdateSchema } from "@/lib/schemas";

export const { GET, PATCH, DELETE } = makeItemHandlers({
  entityType: "Property",
  delegate: prisma.property as any,
  createSchema: propertyCreateSchema,
  updateSchema: propertyUpdateSchema,
});
