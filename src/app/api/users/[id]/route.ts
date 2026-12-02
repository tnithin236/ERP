import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { hashPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  roleId: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(6).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth("users:write");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (id === auth.user.userId && parsed.data.isActive === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own admin account" },
        { status: 400 }
      );
    }

    const updateData: {
      name?: string;
      roleId?: string;
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    if (parsed.data.name) updateData.name = parsed.data.name.trim();
    if (parsed.data.roleId) updateData.roleId = parsed.data.roleId;
    if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
    if (parsed.data.password) {
      updateData.passwordHash = await hashPassword(parsed.data.password);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: updateData,
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          createdAt: true,
          roleId: true,
          role: { select: { id: true, name: true } },
        },
      });

      await recordAuditLog({
        entityType: "USER",
        entityId: user.id,
        action: "UPDATE",
        details: `Updated user ${user.email} (Role: ${user.role.name}, Active: ${user.isActive})`,
        userId: auth.user.userId,
        tx,
      });

      return user;
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update user error:", err);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}
