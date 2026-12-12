import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireStaff, logAudit } from "@/lib/auth";

const updateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  iconName: z.string().optional(),
  parentId: z.string().nullable().optional(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageCategories");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category update" }, { status: 400 });
    }

    const updated = await prisma.category.update({
      where: { id },
      data: parsed.data,
    });

    await logAudit({
      actor: auth.user,
      action: "UPDATE_CATEGORY",
      entityType: "Category",
      entityId: id,
      details: updated.name,
    });

    return NextResponse.json({ category: updated });
  } catch (err) {
    console.error("PATCH /api/categories/[id] error:", err);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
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
    const prodCount = await prisma.product.count({
      where: { OR: [{ categoryId: id }, { subcategoryId: id }] },
    });
    if (prodCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete category used by ${prodCount} product(s). Reassign or disable it instead.` },
        { status: 400 }
      );
    }

    const deleted = await prisma.category.delete({ where: { id } });
    await logAudit({
      actor: auth.user,
      action: "DELETE_CATEGORY",
      entityType: "Category",
      entityId: id,
      details: deleted.name,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/categories/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete category" }, { status: 500 });
  }
}
