import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { cancelSalesOrder } from "@/modules/sales/service";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("orders:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const order = await cancelSalesOrder(id, auth.user.userId);
    return NextResponse.json({ order });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to cancel order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
