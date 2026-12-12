import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireStaff, logAudit } from "@/lib/auth";

const updateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  logoUrl: z.string().nullable().optional(),
  tagline: z.string().nullable().optional(),
  showInMarquee: z.boolean().optional(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageBrands");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid brand update" }, { status: 400 });
    }
    const brand = await prisma.brand.update({ where: { id }, data: parsed.data });
    await logAudit({
      actor: auth.user,
      action: "UPDATE_BRAND",
      entityType: "Brand",
      entityId: id,
      details: brand.name,
    });
    return NextResponse.json({ brand });
  } catch (err) {
    console.error("PATCH /api/brands/[id] error:", err);
    return NextResponse.json({ error: "Failed to update brand" }, { status: 500 });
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
    const count = await prisma.product.count({ where: { brandId: id } });
    if (count > 0) {
      return NextResponse.json({ error: `Cannot delete brand linked to ${count} product(s).` }, { status: 400 });
    }
    const deleted = await prisma.brand.delete({ where: { id } });
    await logAudit({
      actor: auth.user,
      action: "DELETE_BRAND",
      entityType: "Brand",
      entityId: id,
      details: deleted.name,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/brands/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete brand" }, { status: 500 });
  }
}
