import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { hashPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const createUserSchema = z.object({
  name: z.string().min(2, "Name is required").max(100),
  email: z.string().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  roleId: z.string().min(1, "Role is required"),
});

export async function GET() {
  const auth = await requireAuth("users:read");
  if (auth.error) return auth.error;

  const [users, roles] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        createdAt: true,
        roleId: true,
        role: { select: { id: true, name: true, description: true } },
      },
    }),
    prisma.role.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, description: true },
    }),
  ]);

  return NextResponse.json({ users, roles });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth("users:write");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid user data" },
        { status: 400 }
      );
    }

    const emailNormalized = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({
      where: { email: emailNormalized },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    const role = await prisma.role.findUnique({
      where: { id: parsed.data.roleId },
    });
    if (!role) {
      return NextResponse.json({ error: "Selected role not found" }, { status: 400 });
    }

    const passwordHash = await hashPassword(parsed.data.password);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: parsed.data.name.trim(),
          email: emailNormalized,
          passwordHash,
          roleId: role.id,
          isActive: true,
        },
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
        entityId: created.id,
        action: "CREATE",
        details: `Created user ${created.email} with role ${role.name}`,
        userId: auth.user.userId,
        tx,
      });

      return created;
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}
