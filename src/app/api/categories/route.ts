import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";
import { slugify } from "@/lib/format";

const categorySchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().optional(),
  description: z.string().optional(),
  imageUrl: z.string().nullable().optional(),
  iconName: z.string().default("Package"),
  parentId: z.string().nullable().optional(),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        children: {
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          include: { _count: { select: { subProducts: true } } },
        },
        _count: { select: { products: true } },
      },
    });
    const parents = categories.filter((c) => !c.parentId);
    return NextResponse.json({ categories: parents, flat: categories });
  } catch (err) {
    console.error("GET /api/categories error:", err);
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaff("canManageCategories");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category payload" }, { status: 400 });
    }

    const d = parsed.data;
    const baseSlug = d.slug?.trim() ? slugify(d.slug) : slugify(d.name);
    const exists = await prisma.category.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-3)}` : baseSlug;

    const category = await prisma.category.create({
      data: {
        name: d.name.trim(),
        slug,
        description: d.description || null,
        imageUrl: d.imageUrl || null,
        iconName: d.iconName,
        parentId: d.parentId || null,
        sortOrder: d.sortOrder,
        isActive: d.isActive,
      },
    });

    await logAudit({
      actor: auth.user,
      action: d.parentId ? "CREATE_SUBCATEGORY" : "CREATE_CATEGORY",
      entityType: "Category",
      entityId: category.id,
      details: category.name,
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("POST /api/categories error:", err);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}
