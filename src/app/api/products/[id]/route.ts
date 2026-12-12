import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireAdmin, requireStaff, logAudit } from "@/lib/auth";

const updateSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  sku: z.string().min(2).max(80).optional(),
  brandId: z.string().optional(),
  categoryId: z.string().optional(),
  subcategoryId: z.string().nullable().optional(),
  shortDescription: z.string().optional(),
  description: z.string().optional(),
  price: z.coerce.number().int().min(1).optional(),
  compareAtPrice: z.coerce.number().int().nullable().optional(),
  costPrice: z.coerce.number().int().nullable().optional(),
  stock: z.coerce.number().int().min(0).optional(),
  warrantyText: z.string().optional(),
  emiEligible: z.boolean().optional(),
  emiMonths: z.coerce.number().int().min(1).max(36).optional(),
  isFeatured: z.boolean().optional(),
  featuredOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  specs: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  videoUrl: z.string().nullable().optional(),
  videoPosterUrl: z.string().nullable().optional(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        alt: z.string().optional(),
        isPrimary: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
      })
    )
    .optional(),
  variants: z
    .array(
      z.object({
        attributeName: z.string().default("Variant"),
        label: z.string().min(1),
        sku: z.string().min(1),
        price: z.coerce.number().int().min(1),
        compareAtPrice: z.coerce.number().int().nullable().optional(),
        stock: z.coerce.number().int().min(0).default(0),
        imageUrl: z.string().nullable().optional(),
        isActive: z.boolean().optional(),
      })
    )
    .optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getSessionUser();
    const product = await prisma.product.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        brand: true,
        category: true,
        subcategory: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
        reviews: { where: { isApproved: true }, orderBy: { createdAt: "desc" } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (session?.role !== "ADMIN") {
      const { costPrice: _omit, ...rest } = product;
      void _omit;
      return NextResponse.json({ product: rest });
    }
    return NextResponse.json({ product });
  } catch (err) {
    console.error("GET /api/products/[id] error:", err);
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageProducts");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload", issues: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const data: Record<string, unknown> = {};
    if (d.name !== undefined) data.name = d.name.trim();
    if (d.sku !== undefined) data.sku = d.sku.trim();
    if (d.brandId !== undefined) data.brandId = d.brandId;
    if (d.categoryId !== undefined) data.categoryId = d.categoryId;
    if (d.subcategoryId !== undefined) data.subcategoryId = d.subcategoryId || null;
    if (d.shortDescription !== undefined) data.shortDescription = d.shortDescription;
    if (d.description !== undefined) data.description = d.description;
    if (d.price !== undefined) data.price = d.price;
    if (d.compareAtPrice !== undefined) data.compareAtPrice = d.compareAtPrice;
    if (d.costPrice !== undefined && auth.user.role === "ADMIN") data.costPrice = d.costPrice;
    if (d.stock !== undefined) data.stock = d.stock;
    if (d.warrantyText !== undefined) data.warrantyText = d.warrantyText;
    if (d.emiEligible !== undefined) data.emiEligible = d.emiEligible;
    if (d.emiMonths !== undefined) data.emiMonths = d.emiMonths;
    if (d.isFeatured !== undefined) data.isFeatured = d.isFeatured;
    if (d.featuredOrder !== undefined) data.featuredOrder = d.featuredOrder;
    if (d.isActive !== undefined) data.isActive = d.isActive;
    if (d.isArchived !== undefined) data.isArchived = d.isArchived;
    if (d.specs !== undefined) data.specsJson = JSON.stringify(d.specs);
    if (d.videoUrl !== undefined) data.videoUrl = d.videoUrl || null;
    if (d.videoPosterUrl !== undefined) data.videoPosterUrl = d.videoPosterUrl || null;

    if (d.images) {
      await prisma.productImage.deleteMany({ where: { productId: id } });
      data.images = {
        create: d.images.map((img, idx) => ({
          url: img.url,
          alt: img.alt || d.name || "",
          isPrimary: img.isPrimary ?? idx === 0,
          sortOrder: img.sortOrder ?? idx,
        })),
      };
    }

    if (d.variants) {
      await prisma.productVariant.deleteMany({ where: { productId: id } });
      data.variants = {
        create: d.variants.map((v, idx) => ({
          attributeName: v.attributeName || "Variant",
          label: v.label,
          sku: v.sku,
          price: v.price,
          compareAtPrice: v.compareAtPrice ?? null,
          stock: v.stock,
          imageUrl: v.imageUrl || null,
          sortOrder: idx,
          isActive: v.isActive ?? true,
        })),
      };
    }

    const updated = await prisma.product.update({
      where: { id },
      data,
      include: {
        brand: true,
        category: true,
        subcategory: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
    });

    await logAudit({
      actor: auth.user,
      action: "UPDATE_PRODUCT",
      entityType: "Product",
      entityId: updated.id,
      details: `${updated.name} (৳${updated.price}, stock: ${updated.stock})`,
    });

    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error("PATCH /api/products/[id] error:", err);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json(
      { error: "Only Super Admin can permanently delete products. Managers can archive products instead." },
      { status: auth.errorStatus || 403 }
    );
  }

  try {
    const { id } = await context.params;
    const orderRefCount = await prisma.orderItem.count({ where: { productId: id } });
    if (orderRefCount > 0) {
      const archived = await prisma.product.update({
        where: { id },
        data: { isArchived: true, isActive: false },
      });
      await logAudit({
        actor: auth.user,
        action: "ARCHIVE_PRODUCT",
        entityType: "Product",
        entityId: id,
        details: `Archived instead of deleting due to ${orderRefCount} historical order item(s).`,
      });
      return NextResponse.json({ product: archived, archivedInsteadOfDeleted: true });
    }

    const deleted = await prisma.product.delete({ where: { id } });
    await logAudit({
      actor: auth.user,
      action: "DELETE_PRODUCT",
      entityType: "Product",
      entityId: id,
      details: deleted.name,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/products/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
