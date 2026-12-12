import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";
import { slugify } from "@/lib/format";

const brandSchema = z.object({
  name: z.string().min(1).max(80),
  slug: z.string().optional(),
  logoUrl: z.string().nullable().optional(),
  tagline: z.string().nullable().optional(),
  showInMarquee: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    const brands = await prisma.brand.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: true } } },
    });
    return NextResponse.json({ brands });
  } catch (err) {
    console.error("GET /api/brands error:", err);
    return NextResponse.json({ error: "Failed to load brands" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireStaff("canManageBrands");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const body = await request.json();
    const parsed = brandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid brand payload" }, { status: 400 });
    }
    const d = parsed.data;
    const baseSlug = d.slug?.trim() ? slugify(d.slug) : slugify(d.name);
    const exists = await prisma.brand.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-3)}` : baseSlug;

    const brand = await prisma.brand.create({
      data: {
        name: d.name.trim(),
        slug,
        logoUrl: d.logoUrl || null,
        tagline: d.tagline || null,
        showInMarquee: d.showInMarquee,
        sortOrder: d.sortOrder,
        isActive: d.isActive,
      },
    });

    await logAudit({
      actor: auth.user,
      action: "CREATE_BRAND",
      entityType: "Brand",
      entityId: brand.id,
      details: brand.name,
    });

    return NextResponse.json({ brand }, { status: 201 });
  } catch (err) {
    console.error("POST /api/brands error:", err);
    return NextResponse.json({ error: "Failed to create brand" }, { status: 500 });
  }
}
