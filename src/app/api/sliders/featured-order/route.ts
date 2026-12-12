import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";

const featuredOrderSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string().min(1),
      isFeatured: z.boolean(),
      featuredOrder: z.coerce.number().int().min(1).max(9999),
    })
  ),
});

export async function PATCH(request: Request) {
  const auth = await requireStaff("canManageFeatured");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const body = await request.json();
    const parsed = featuredOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid featured order payload" }, { status: 400 });
    }

    await prisma.$transaction(
      parsed.data.items.map((item) =>
        prisma.product.update({
          where: { id: item.productId },
          data: {
            isFeatured: item.isFeatured,
            featuredOrder: item.featuredOrder,
          },
        })
      )
    );

    await logAudit({
      actor: auth.user,
      action: "UPDATE_FEATURED_ORDER",
      entityType: "Product",
      details: `Updated featured rotation order for ${parsed.data.items.length} product(s)`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/sliders/featured-order error:", err);
    return NextResponse.json({ error: "Failed to update featured order" }, { status: 500 });
  }
}
