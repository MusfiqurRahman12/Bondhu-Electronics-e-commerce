import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireStaff, logAudit } from "@/lib/auth";
import { slugify } from "@/lib/format";

const productPayloadSchema = z.object({
  name: z.string().min(2).max(200),
  slug: z.string().optional(),
  sku: z.string().min(2).max(80),
  brandId: z.string().min(1),
  categoryId: z.string().min(1),
  subcategoryId: z.string().nullable().optional(),
  shortDescription: z.string().default(""),
  description: z.string().default(""),
  price: z.coerce.number().int().min(1),
  compareAtPrice: z.coerce.number().int().nullable().optional(),
  costPrice: z.coerce.number().int().nullable().optional(),
  stock: z.coerce.number().int().min(0).default(0),
  warrantyText: z.string().default("1 Year Official Brand Warranty"),
  emiEligible: z.boolean().default(true),
  emiMonths: z.coerce.number().int().min(1).max(36).default(12),
  isFeatured: z.boolean().default(false),
  featuredOrder: z.coerce.number().int().default(100),
  isActive: z.boolean().default(true),
  isArchived: z.boolean().default(false),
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

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const categorySlug = sp.get("category");
    const subcategorySlug = sp.get("subcategory");
    const brandSlug = sp.get("brand");
    const featured = sp.get("featured");
    const q = sp.get("q")?.trim();
    const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined;
    const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;
    const inStock = sp.get("inStock") === "true";
    const includeArchived = sp.get("includeArchived") === "true";
    const sort = sp.get("sort") || "featured";

    const session = includeArchived ? await getSessionUser() : null;
    const canSeeAll = session && (session.role === "ADMIN" || session.role === "MANAGER");

    const where: Record<string, unknown> = {};
    if (!canSeeAll) {
      where.isActive = true;
      where.isArchived = false;
    }

    if (categorySlug) {
      where.OR = [
        { category: { slug: categorySlug } },
        { subcategory: { slug: categorySlug } },
      ];
    }
    if (subcategorySlug) {
      where.subcategory = { slug: subcategorySlug };
    }
    if (brandSlug) {
      where.brand = { slug: brandSlug };
    }
    if (featured === "true") {
      where.isFeatured = true;
    }
    if (inStock) {
      where.stock = { gt: 0 };
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {
        ...(minPrice !== undefined && Number.isFinite(minPrice) ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined && Number.isFinite(maxPrice) ? { lte: maxPrice } : {}),
      };
    }
    if (q) {
      where.AND = [
        {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { shortDescription: { contains: q, mode: "insensitive" } },
            { sku: { contains: q, mode: "insensitive" } },
            { brand: { name: { contains: q, mode: "insensitive" } } },
          ],
        },
      ];
    }

    let orderBy: Record<string, string>[] = [{ featuredOrder: "asc" }, { createdAt: "desc" }];
    if (sort === "price_asc") orderBy = [{ price: "asc" }];
    else if (sort === "price_desc") orderBy = [{ price: "desc" }];
    else if (sort === "newest") orderBy = [{ createdAt: "desc" }];
    else if (sort === "rating") orderBy = [{ ratingAvg: "desc" }];

    const products = await prisma.product.findMany({
      where,
      orderBy,
      include: {
        brand: true,
        category: true,
        subcategory: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
    });

    const sanitized = products.map((p) => {
      if (session?.role === "ADMIN") return p;
      const { costPrice: _omit, ...rest } = p;
      void _omit;
      return rest;
    });

    return NextResponse.json({ products: sanitized });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaff("canManageProducts");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const body = await request.json();
    const parsed = productPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid product data", issues: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const baseSlug = d.slug?.trim() ? slugify(d.slug) : slugify(d.name);
    const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const existingSku = await prisma.product.findUnique({ where: { sku: d.sku.trim() } });
    if (existingSku) {
      return NextResponse.json({ error: `SKU "${d.sku}" already exists` }, { status: 409 });
    }

    const imgs = d.images?.length
      ? d.images
      : [{ url: "/images/products/ac-gree.svg", alt: d.name, isPrimary: true, sortOrder: 0 }];

    const created = await prisma.product.create({
      data: {
        name: d.name.trim(),
        slug: finalSlug,
        sku: d.sku.trim(),
        brandId: d.brandId,
        categoryId: d.categoryId,
        subcategoryId: d.subcategoryId || null,
        shortDescription: d.shortDescription,
        description: d.description,
        price: d.price,
        compareAtPrice: d.compareAtPrice ?? null,
        costPrice: auth.user.role === "ADMIN" ? (d.costPrice ?? null) : null,
        stock: d.stock,
        warrantyText: d.warrantyText,
        emiEligible: d.emiEligible,
        emiMonths: d.emiMonths,
        isFeatured: d.isFeatured,
        featuredOrder: d.featuredOrder,
        isActive: d.isActive,
        isArchived: d.isArchived,
        specsJson: JSON.stringify(d.specs ?? []),
        videoUrl: d.videoUrl || null,
        videoPosterUrl: d.videoPosterUrl || null,
        images: {
          create: imgs.map((img, idx) => ({
            url: img.url,
            alt: img.alt || d.name,
            isPrimary: img.isPrimary ?? idx === 0,
            sortOrder: img.sortOrder ?? idx,
          })),
        },
        variants: {
          create: (d.variants ?? []).map((v, idx) => ({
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
        },
      },
      include: {
        brand: true,
        category: true,
        subcategory: true,
        images: true,
        variants: true,
      },
    });

    await logAudit({
      actor: auth.user,
      action: "CREATE_PRODUCT",
      entityType: "Product",
      entityId: created.id,
      details: `${created.name} (${created.sku}) — ৳${created.price}`,
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/products error:", err);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
