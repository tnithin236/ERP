import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { confirmSalesOrder } from "@/modules/sales/service";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("orders:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const result = await confirmSalesOrder(id, auth.user.userId);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to confirm order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
