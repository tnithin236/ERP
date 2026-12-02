import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/rbac";
import { adjustProductStock } from "@/modules/inventory/service";

const adjustSchema = z.object({
  type: z.enum(["STOCK_IN", "STOCK_OUT", "ADJUSTMENT"]),
  quantity: z.coerce.number().int().refine((v) => v !== 0, {
    message: "Quantity cannot be zero",
  }),
  reason: z.string().min(2, "Reason is required").max(200),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("inventory:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = adjustSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid adjustment" },
        { status: 400 }
      );
    }

    const result = await adjustProductStock({
      productId: id,
      type: parsed.data.type,
      quantity: parsed.data.quantity,
      reason: parsed.data.reason.trim(),
      userId: auth.user.userId,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to adjust stock";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
