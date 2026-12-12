import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";

const heroSchema = z.object({
  title: z.string().min(2).max(200),
  subtitle: z.string().default(""),
  badgeText: z.string().default("FEATURED"),
  ctaLabel: z.string().default("Shop Now"),
  ctaHref: z.string().default("/products"),
  imageUrl: z.string().min(1),
  productId: z.string().nullable().optional(),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function POST(request: Request) {
  const auth = await requireStaff("canManageFeatured");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const body = await request.json();
    const parsed = heroSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid hero slide payload" }, { status: 400 });
    }
    const d = parsed.data;
    const slide = await prisma.heroSlide.create({
      data: {
        title: d.title,
        subtitle: d.subtitle,
        badgeText: d.badgeText,
        ctaLabel: d.ctaLabel,
        ctaHref: d.ctaHref,
        imageUrl: d.imageUrl,
        productId: d.productId || null,
        sortOrder: d.sortOrder,
        isActive: d.isActive,
      },
    });
    await logAudit({
      actor: auth.user,
      action: "CREATE_HERO_SLIDE",
      entityType: "HeroSlide",
      entityId: slide.id,
      details: slide.title,
    });
    return NextResponse.json({ slide }, { status: 201 });
  } catch (err) {
    console.error("POST /api/sliders/hero error:", err);
    return NextResponse.json({ error: "Failed to create hero slide" }, { status: 500 });
  }
}
