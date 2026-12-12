import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [heroSlides, configs, featuredProducts] = await Promise.all([
      prisma.heroSlide.findMany({
        orderBy: { sortOrder: "asc" },
        include: { product: { select: { id: true, name: true, slug: true, price: true } } },
      }),
      prisma.sliderConfig.findMany(),
      prisma.product.findMany({
        where: { isFeatured: true, isActive: true, isArchived: false },
        orderBy: [{ featuredOrder: "asc" }, { createdAt: "desc" }],
        include: {
          brand: true,
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: { orderBy: { sortOrder: "asc" } },
        },
      }),
    ]);

    return NextResponse.json({ heroSlides, configs, featuredProducts });
  } catch (err) {
    console.error("GET /api/sliders error:", err);
    return NextResponse.json({ error: "Failed to load sliders" }, { status: 500 });
  }
}
