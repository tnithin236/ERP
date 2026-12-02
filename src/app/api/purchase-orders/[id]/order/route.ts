import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { markPurchaseOrderOrdered } from "@/modules/purchasing/service";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("purchases:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const purchaseOrder = await markPurchaseOrderOrdered(id, auth.user.userId);
    return NextResponse.json({ purchaseOrder });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to mark purchase order as ordered";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
