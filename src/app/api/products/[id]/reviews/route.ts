import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const reviewSchema = z.object({
  authorName: z.string().min(2).max(80),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().max(120).optional().default(""),
  comment: z.string().min(5).max(1500),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter your name, rating, and review comment" }, { status: 400 });
    }

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const session = await getSessionUser();
    let isVerifiedPurchase = false;
    if (session) {
      const priorOrder = await prisma.orderItem.findFirst({
        where: { productId: id, order: { userId: session.id, paymentStatus: "PAID" } },
      });
      isVerifiedPurchase = Boolean(priorOrder);
    }

    const review = await prisma.review.create({
      data: {
        productId: id,
        userId: session?.id ?? null,
        authorName: parsed.data.authorName.trim(),
        rating: parsed.data.rating,
        title: parsed.data.title.trim(),
        comment: parsed.data.comment.trim(),
        isVerifiedPurchase,
        isApproved: true,
      },
    });

    const stats = await prisma.review.aggregate({
      where: { productId: id, isApproved: true },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.product.update({
      where: { id },
      data: {
        ratingAvg: Number((stats._avg.rating ?? 5).toFixed(1)),
        reviewCount: stats._count.rating,
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error("POST /api/products/[id]/reviews error:", err);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
