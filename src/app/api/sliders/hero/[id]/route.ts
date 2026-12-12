import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";

const updateHeroSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  subtitle: z.string().optional(),
  badgeText: z.string().optional(),
  ctaLabel: z.string().optional(),
  ctaHref: z.string().optional(),
  imageUrl: z.string().optional(),
  productId: z.string().nullable().optional(),
  sortOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageFeatured");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateHeroSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid hero slide update" }, { status: 400 });
    }
    const slide = await prisma.heroSlide.update({ where: { id }, data: parsed.data });
    await logAudit({
      actor: auth.user,
      action: "UPDATE_HERO_SLIDE",
      entityType: "HeroSlide",
      entityId: id,
      details: slide.title,
    });
    return NextResponse.json({ slide });
  } catch (err) {
    console.error("PATCH /api/sliders/hero/[id] error:", err);
    return NextResponse.json({ error: "Failed to update hero slide" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageFeatured");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const deleted = await prisma.heroSlide.delete({ where: { id } });
    await logAudit({
      actor: auth.user,
      action: "DELETE_HERO_SLIDE",
      entityType: "HeroSlide",
      entityId: id,
      details: deleted.title,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/sliders/hero/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete hero slide" }, { status: 500 });
  }
}
