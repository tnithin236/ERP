import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { getDashboardData } from "@/modules/dashboard/service";

export async function GET() {
  const auth = await requireAuth("dashboard:view");
  if (auth.error) return auth.error;

  const data = await getDashboardData();
  return NextResponse.json(data);
}
