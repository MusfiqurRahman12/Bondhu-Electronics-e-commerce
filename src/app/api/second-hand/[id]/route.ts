import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, logAudit } from "@/lib/auth";
import { expireOverdueUsedListings } from "@/lib/secondHand";

const patchUsedSchema = z.object({
  productName: z.string().min(2).max(160).optional(),
  modelName: z.string().min(1).max(120).optional(),
  categoryId: z.string().min(1).optional(),
  conditionGrade: z.enum(["Like New", "Good", "Fair", "Needs Minor Repair"]).optional(),
  conditionDescription: z.string().min(5).max(2000).optional(),
  askingPrice: z.coerce.number().int().min(100).optional(),
  isNegotiable: z.boolean().optional(),
  stock: z.coerce.number().int().min(0).max(100).optional(),
  sellerName: z.string().min(2).max(100).optional(),
  sellerPhone: z.string().min(6).max(25).optional(),
  staffNotes: z.string().max(1000).optional(),
  status: z.enum(["PENDING_APPROVAL", "ACTIVE", "PAUSED", "SOLD", "EXPIRED", "ARCHIVED"]).optional(),
  expiryDays: z.coerce.number().int().min(0).max(365).nullable().optional(),
  images: z.array(z.string().min(1)).min(1).max(6).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await expireOverdueUsedListings();
    const { id } = await context.params;
    const item = await prisma.usedProduct.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });
    if (!item) {
      return NextResponse.json({ error: "Used product not found" }, { status: 404 });
    }
    if (item.status !== "ACTIVE") {
      const session = await getSessionUser();
      const isStaff = session && (session.role === "ADMIN" || session.role === "MANAGER");
      const isOwner = session && item.sellerId && item.sellerId === session.id;
      if (!isStaff && !isOwner) {
        return NextResponse.json({ error: "Used product not found" }, { status: 404 });
      }
    }
    return NextResponse.json({ item });
  } catch (err) {
    console.error("GET /api/second-hand/[id] error:", err);
    return NextResponse.json({ error: "Failed to load listing" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const existing = await prisma.usedProduct.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const isStaff =
      session.role === "ADMIN" ||
      (session.role === "MANAGER" && session.permissions.canManageSecondHand);
    const isOwner = existing.sellerId && existing.sellerId === session.id;

    if (!isStaff && !isOwner) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = patchUsedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload", issues: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const data: Record<string, unknown> = {};
    if (d.productName !== undefined) data.productName = d.productName.trim();
    if (d.modelName !== undefined) data.modelName = d.modelName.trim();
    if (d.categoryId !== undefined) data.categoryId = d.categoryId;
    if (d.conditionGrade !== undefined) data.conditionGrade = d.conditionGrade;
    if (d.conditionDescription !== undefined) data.conditionDescription = d.conditionDescription.trim();
    if (d.askingPrice !== undefined) data.askingPrice = d.askingPrice;
    if (d.isNegotiable !== undefined) data.isNegotiable = d.isNegotiable;
    if (d.stock !== undefined) {
      data.stock = d.stock;
      if (d.stock === 0 && d.status === undefined) data.status = "SOLD";
      else if (d.stock > 0 && existing.status === "SOLD" && d.status === undefined) data.status = "ACTIVE";
    }
    if (d.sellerName !== undefined) data.sellerName = d.sellerName.trim();
    if (d.sellerPhone !== undefined) data.sellerPhone = d.sellerPhone.trim();
    if (d.staffNotes !== undefined && isStaff) data.staffNotes = d.staffNotes.trim();
    if (d.status !== undefined && isStaff) {
      data.status = d.status;
      if (d.status === "ACTIVE" && existing.expiryDays && !existing.expiresAt && d.expiryDays === undefined) {
        data.expiresAt = new Date(Date.now() + existing.expiryDays * 86_400_000);
      }
    }

    if (d.expiryDays !== undefined && isStaff) {
      if (d.expiryDays === null || d.expiryDays === 0) {
        data.expiryDays = null;
        data.expiresAt = null;
        if (existing.status === "EXPIRED" && d.status === undefined) data.status = "ACTIVE";
      } else {
        data.expiryDays = d.expiryDays;
        data.expiresAt = new Date(Date.now() + d.expiryDays * 86_400_000);
        if (existing.status === "EXPIRED" && d.status === undefined) data.status = "ACTIVE";
      }
    }

    if (d.images) {
      await prisma.usedProductImage.deleteMany({ where: { usedProductId: id } });
      data.images = {
        create: d.images.map((url, idx) => ({ url: url.trim(), sortOrder: idx })),
      };
    }

    const updated = await prisma.usedProduct.update({
      where: { id },
      data,
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    if (isStaff) {
      await logAudit({
        actor: session,
        action: "UPDATE_USED_PRODUCT",
        entityType: "UsedProduct",
        entityId: id,
        details: `${updated.productName} (৳${updated.askingPrice}, negotiable=${updated.isNegotiable}, status=${updated.status})`,
      });
    }

    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error("PATCH /api/second-hand/[id] error:", err);
    return NextResponse.json({ error: "Failed to update listing" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const existing = await prisma.usedProduct.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const isStaff =
      session.role === "ADMIN" ||
      (session.role === "MANAGER" && session.permissions.canManageSecondHand);
    const isOwner = existing.sellerId && existing.sellerId === session.id;
    if (!isStaff && !isOwner) {
      return NextResponse.json(
        { error: "Only Admin, authorized Manager, or listing owner can delete second-hand items" },
        { status: 403 }
      );
    }

    const orderCount = await prisma.orderItem.count({ where: { usedProductId: id } });
    if (orderCount > 0) {
      const archived = await prisma.usedProduct.update({
        where: { id },
        data: { status: "ARCHIVED" },
      });
      return NextResponse.json({ item: archived, archivedInsteadOfDeleted: true });
    }

    await prisma.usedProduct.delete({ where: { id } });
    if (isStaff) {
      await logAudit({
        actor: session,
        action: "DELETE_USED_PRODUCT",
        entityType: "UsedProduct",
        entityId: id,
        details: existing.productName,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/second-hand/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete listing" }, { status: 500 });
  }
}
