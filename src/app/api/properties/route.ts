import { prisma } from "@/lib/prisma";
import { makeCollectionHandlers } from "@/lib/api/crud";
import { propertyCreateSchema, propertyUpdateSchema } from "@/lib/schemas";

export const { GET, POST } = makeCollectionHandlers({
  entityType: "Property",
  delegate: prisma.property as any,
  createSchema: propertyCreateSchema,
  updateSchema: propertyUpdateSchema,
});
