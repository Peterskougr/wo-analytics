import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";

type Delegate = {
  findMany: (args?: any) => Promise<any[]>;
  findUnique: (args: any) => Promise<any>;
  create: (args: any) => Promise<any>;
  update: (args: any) => Promise<any>;
  delete: (args: any) => Promise<any>;
};

interface CrudConfig {
  entityType: string;
  delegate: Delegate;
  createSchema: z.ZodTypeAny;
  updateSchema: z.ZodTypeAny;
}

// Generic REST handlers for the simple reference entities (customer, property,
// supply, electrician). Each entity gets list/create + read/update/delete with
// Zod validation and audit logging, without repeating boilerplate per entity.
export function makeCollectionHandlers({
  entityType,
  delegate,
  createSchema,
}: CrudConfig) {
  async function GET() {
    const items = await delegate.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json(items);
  }

  async function POST(req: Request) {
    const body = await req.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const user = await getCurrentUser();
    const item = await delegate.create({ data: parsed.data });
    await recordAudit({
      userId: user?.id,
      action: "CREATE",
      entityType,
      entityId: item.id,
      newValue: parsed.data,
    });
    return NextResponse.json(item, { status: 201 });
  }

  return { GET, POST };
}

export function makeItemHandlers({
  entityType,
  delegate,
  updateSchema,
}: CrudConfig) {
  async function GET(_req: Request, { params }: { params: { id: string } }) {
    const item = await delegate.findUnique({ where: { id: params.id } });
    if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(item);
  }

  async function PATCH(req: Request, { params }: { params: { id: string } }) {
    const body = await req.json().catch(() => null);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const existing = await delegate.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const user = await getCurrentUser();
    const item = await delegate.update({ where: { id: params.id }, data: parsed.data });
    await recordAudit({
      userId: user?.id,
      action: "UPDATE",
      entityType,
      entityId: params.id,
      oldValue: existing,
      newValue: parsed.data,
    });
    return NextResponse.json(item);
  }

  async function DELETE(_req: Request, { params }: { params: { id: string } }) {
    const existing = await delegate.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const user = await getCurrentUser();
    await delegate.delete({ where: { id: params.id } });
    await recordAudit({
      userId: user?.id,
      action: "DELETE",
      entityType,
      entityId: params.id,
      oldValue: existing,
    });
    return NextResponse.json({ ok: true });
  }

  return { GET, PATCH, DELETE };
}
