import React, { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { StoreShell } from "@/components/store/StoreShell";
import { CatalogClient } from "@/components/store/CatalogClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const [products, categories, brands] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true, isArchived: false },
      orderBy: [{ featuredOrder: "asc" }, { createdAt: "desc" }],
      include: {
        brand: true,
        category: true,
        subcategory: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      include: {
        children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.brand.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <StoreShell>
      <Suspense fallback={<div className="p-8 text-sm text-bre-muted">Loading catalog...</div>}>
        <CatalogClient initialProducts={products} categories={categories} brands={brands} />
      </Suspense>
    </StoreShell>
  );
}
