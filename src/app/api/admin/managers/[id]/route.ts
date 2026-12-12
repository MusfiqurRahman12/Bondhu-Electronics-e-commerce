import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, hashPassword, DEFAULT_MANAGER_PERMISSIONS, logAudit } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";

const patchSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(25).nullable().optional(),
  password: z.string().min(6).max(100).optional(),
  isActive: z.boolean().optional(),
  permissions: z.record(z.boolean()).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid manager update payload" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing || existing.role !== "MANAGER") {
      return NextResponse.json({ error: "Manager profile not found" }, { status: 404 });
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name.trim();
    if (parsed.data.phone !== undefined) data.phone = parsed.data.phone;
    if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;
    if (parsed.data.password) data.passwordHash = await hashPassword(parsed.data.password);
    if (parsed.data.permissions) {
      const merged = {
        ...DEFAULT_MANAGER_PERMISSIONS,
        ...safeJsonParse(existing.permissionsJson, {}),
        ...parsed.data.permissions,
      };
      data.permissionsJson = JSON.stringify(merged);
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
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
      action: "UPDATE_MANAGER",
      entityType: "User",
      entityId: id,
      details: `${updated.email} (active=${updated.isActive})`,
    });

    return NextResponse.json({
      manager: {
        ...updated,
        permissions: { ...DEFAULT_MANAGER_PERMISSIONS, ...safeJsonParse(updated.permissionsJson, {}) },
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/managers/[id] error:", err);
    return NextResponse.json({ error: "Failed to update manager" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const deleted = await prisma.user.delete({ where: { id, role: "MANAGER" } });
    await logAudit({
      actor: auth.user,
      action: "DELETE_MANAGER",
      entityType: "User",
      entityId: id,
      details: deleted.email,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/managers/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete manager" }, { status: 500 });
  }
}
