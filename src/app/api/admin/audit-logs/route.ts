import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorStatus) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const logs = await prisma.auditLog.findMany({
    take: 100,
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ logs });
}
