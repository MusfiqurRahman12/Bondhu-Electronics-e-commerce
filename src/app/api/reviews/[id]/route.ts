import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, requireAdmin, logAudit } from "@/lib/auth";

const reviewPatchSchema = z.object({
  adminReply: z.string().nullable().optional(),
  isApproved: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireStaff("canManageReviews");
  if (auth.errorStatus) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }
  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    include: { product: { select: { id: true, name: true, slug: true } } },
  });
  return NextResponse.json({ reviews });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageReviews");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }
  const { id } = await context.params;
  const body = await request.json();
  const parsed = reviewPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review update" }, { status: 400 });
  }
  const review = await prisma.review.update({
    where: { id },
    data: parsed.data,
  });
  await logAudit({
    actor: auth.user,
    action: "MODERATE_REVIEW",
    entityType: "Review",
    entityId: id,
    details: `approved=${review.isApproved}`,
  });
  return NextResponse.json({ review });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }
  const { id } = await context.params;
  const deleted = await prisma.review.delete({ where: { id } });
  await logAudit({
    actor: auth.user,
    action: "DELETE_REVIEW",
    entityType: "Review",
    entityId: id,
    details: deleted.authorName,
  });
  return NextResponse.json({ ok: true });
}
