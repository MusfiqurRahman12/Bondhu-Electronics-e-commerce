import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, hashPassword, DEFAULT_MANAGER_PERMISSIONS, logAudit } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";

const createManagerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().max(25).optional().default(""),
  password: z.string().min(6).max(100),
  isActive: z.boolean().default(true),
  permissions: z.record(z.boolean()).optional(),
});

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorStatus) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const managers = await prisma.user.findMany({
    where: { role: "MANAGER" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      permissionsJson: true,
      createdAt: true,
    },
  });

  const formatted = managers.map((m) => ({
    ...m,
    permissions: { ...DEFAULT_MANAGER_PERMISSIONS, ...safeJsonParse(m.permissionsJson, {}) },
  }));

  return NextResponse.json({ managers: formatted });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const body = await request.json();
    const parsed = createManagerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid manager details" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return NextResponse.json({ error: "Email is already registered" }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const permissions = { ...DEFAULT_MANAGER_PERMISSIONS, ...(parsed.data.permissions || {}) };

    const manager = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        phone: parsed.data.phone.trim() || null,
        passwordHash,
        role: "MANAGER",
        isActive: parsed.data.isActive,
        permissionsJson: JSON.stringify(permissions),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        permissionsJson: true,
        createdAt: true,
      },
    });

    await logAudit({
      actor: auth.user,
      action: "CREATE_MANAGER",
      entityType: "User",
      entityId: manager.id,
      details: manager.email,
    });

    return NextResponse.json({ manager: { ...manager, permissions } }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/managers error:", err);
    return NextResponse.json({ error: "Failed to create manager profile" }, { status: 500 });
  }
}
