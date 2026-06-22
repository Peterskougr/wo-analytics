import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { workflowActionSchema } from "@/lib/schemas";
import { performWorkflowAction } from "@/lib/services/workflow-service";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => null);
  const parsed = workflowActionSchema.safeParse(body?.action);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid workflow action" }, { status: 400 });
  }
  const user = await getCurrentUser();
  const outcome = await performWorkflowAction(params.id, parsed.data, user?.id ?? null);
  return NextResponse.json(outcome, { status: outcome.ok ? 200 : 422 });
}
