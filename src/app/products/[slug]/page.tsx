import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StoreShell } from "@/components/store/StoreShell";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      brand: true,
      category: true,
      subcategory: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { sortOrder: "asc" } },
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product || product.isArchived || !product.isActive) {
    notFound();
  }

  const serialized = {
    ...product,
    reviews: product.reviews.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };

  return (
    <StoreShell>
      <ProductDetailClient product={serialized} />
    </StoreShell>
  );
}
