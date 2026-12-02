import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { getCompanySettings } from "@/lib/settings";
import { recordAuditLog } from "@/lib/audit";

const settingsSchema = z.object({
  companyName: z.string().min(2, "Company name is required").max(120),
  gstin: z.string().min(5, "GSTIN is required").max(20),
  address: z.string().min(2, "Address is required").max(200),
  state: z.string().min(2, "State is required").max(60),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(4, "Phone is required").max(30),
  defaultGstRate: z.coerce.number().min(0).max(28),
});

export async function GET() {
  const auth = await requireAuth("settings:read");
  if (auth.error) return auth.error;

  const settings = await getCompanySettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth("settings:write");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const settings = await prisma.$transaction(async (tx) => {
      const updated = await tx.companySettings.upsert({
        where: { id: "default" },
        update: {
          ...data,
          gstin: data.gstin.trim().toUpperCase(),
        },
        create: {
          id: "default",
          ...data,
          gstin: data.gstin.trim().toUpperCase(),
        },
      });

      await recordAuditLog({
        entityType: "USER",
        entityId: "company-settings",
        action: "UPDATE",
        details: `Updated company settings (${updated.companyName}, GSTIN: ${updated.gstin})`,
        userId: auth.user.userId,
        tx,
      });

      return updated;
    });

    return NextResponse.json({ settings });
  } catch (err) {
    console.error("Update settings error:", err);
    return NextResponse.json(
      { error: "Failed to update company settings" },
      { status: 500 }
    );
  }
}
