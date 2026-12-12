import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, logAudit } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";
import { slugify } from "@/lib/format";
import { expireOverdueUsedListings } from "@/lib/secondHand";

const createUsedSchema = z.object({
  productName: z.string().min(2).max(160),
  modelName: z.string().min(1).max(120),
  categoryId: z.string().min(1),
  conditionGrade: z.enum(["Like New", "Good", "Fair", "Needs Minor Repair"]).default("Good"),
  conditionDescription: z.string().min(8).max(2000),
  askingPrice: z.coerce.number().int().min(100),
  isNegotiable: z.boolean().default(true),
  stock: z.coerce.number().int().min(1).max(100).default(1),
  sellerName: z.string().min(2).max(100),
  sellerPhone: z.string().min(6).max(25),
  expiryDays: z.coerce.number().int().min(1).max(365).nullable().optional(),
  staffNotes: z.string().max(1000).optional(),
  status: z.enum(["PENDING_APPROVAL", "ACTIVE", "PAUSED"]).optional(),
  images: z
    .array(z.string().min(1))
    .min(1, "Please upload at least 1 product image")
    .max(6, "Maximum 6 images allowed"),
});

export async function GET(request: NextRequest) {
  try {
    await expireOverdueUsedListings();

    const sp = request.nextUrl.searchParams;
    const categorySlug = sp.get("category");
    const q = sp.get("q")?.trim();
    const negotiable = sp.get("negotiable");
    const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined;
    const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;
    const includeAll = sp.get("includeAll") === "true";
    const sort = sp.get("sort") || "newest";

    const session = includeAll ? await getSessionUser() : null;
    const isStaff = session && (session.role === "ADMIN" || session.role === "MANAGER");

    const where: Record<string, unknown> = {};
    if (!isStaff) {
      where.status = "ACTIVE";
      where.stock = { gt: 0 };
    } else {
      where.status = { not: "ARCHIVED" };
    }

    if (categorySlug) {
      where.category = { slug: categorySlug };
    }
    if (negotiable === "true") {
      where.isNegotiable = true;
    } else if (negotiable === "false") {
      where.isNegotiable = false;
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.askingPrice = {
        ...(minPrice !== undefined && Number.isFinite(minPrice) ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined && Number.isFinite(maxPrice) ? { lte: maxPrice } : {}),
      };
    }
    if (q) {
      where.OR = [
        { productName: { contains: q, mode: "insensitive" } },
        { modelName: { contains: q, mode: "insensitive" } },
        { conditionDescription: { contains: q, mode: "insensitive" } },
      ];
    }

    let orderBy: Record<string, string>[] = [{ createdAt: "desc" }];
    if (sort === "price_asc") orderBy = [{ askingPrice: "asc" }];
    else if (sort === "price_desc") orderBy = [{ askingPrice: "desc" }];

    const items = await prisma.usedProduct.findMany({
      where,
      orderBy,
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/second-hand error:", err);
    return NextResponse.json({ error: "Failed to load second-hand listings" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createUsedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Please complete all required fields",
          issues: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const session = await getSessionUser();
    const isStaff =
      session &&
      (session.role === "ADMIN" ||
        (session.role === "MANAGER" && session.permissions.canManageSecondHand));

    if (!isStaff && d.images.length > 3) {
      return NextResponse.json(
        { error: "Customers can upload between 1 and 3 images per listing" },
        { status: 400 }
      );
    }

    const category = await prisma.category.findUnique({ where: { id: d.categoryId } });
    if (!category) {
      return NextResponse.json({ error: "Selected category not found" }, { status: 400 });
    }

    const baseSlug = slugify(`used-${d.productName}-${d.modelName}`) || `used-${Date.now()}`;
    const finalSlug = `${baseSlug}-${Date.now().toString().slice(-5)}`;

    // Customer uploads are ALWAYS a pending request for Admin/Manager approval — never live immediately
    const status = isStaff ? (d.status || "ACTIVE") : "PENDING_APPROVAL";
    const expiryDays = isStaff ? (d.expiryDays ?? null) : null;
    const expiresAt =
      status === "ACTIVE" && expiryDays ? new Date(Date.now() + expiryDays * 86_400_000) : null;
    const createdByRole = isStaff ? session.role : "CUSTOMER";

    const created = await prisma.usedProduct.create({
      data: {
        productName: d.productName.trim(),
        slug: finalSlug,
        modelName: d.modelName.trim(),
        categoryId: d.categoryId,
        conditionGrade: d.conditionGrade,
        conditionDescription: d.conditionDescription.trim(),
        askingPrice: d.askingPrice,
        isNegotiable: d.isNegotiable,
        stock: isStaff ? d.stock : 1,
        sellerName: d.sellerName.trim(),
        sellerPhone: d.sellerPhone.trim(),
        sellerId: session?.id ?? null,
        createdByRole,
        status,
        staffNotes: isStaff ? (d.staffNotes?.trim() || "") : "",
        expiryDays,
        expiresAt,
        images: {
          create: d.images.map((url, idx) => ({
            url: url.trim(),
            sortOrder: idx,
          })),
        },
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    if (isStaff && session) {
      await logAudit({
        actor: session,
        action: "CREATE_USED_PRODUCT",
        entityType: "UsedProduct",
        entityId: created.id,
        details: `${created.productName} (${created.modelName}) — ৳${created.askingPrice}`,
      });
    }

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/second-hand error:", err);
    return NextResponse.json({ error: "Failed to publish second-hand listing" }, { status: 500 });
  }
}
