import React from "react";
import { prisma } from "@/lib/prisma";
import { expireOverdueUsedListings } from "@/lib/secondHand";
import { StoreShell } from "@/components/store/StoreShell";
import { SecondHandCatalogClient } from "@/components/store/SecondHandCatalogClient";

export const dynamic = "force-dynamic";

export default async function SecondHandPage() {
  await expireOverdueUsedListings();

  const [items, categories] = await Promise.all([
    prisma.usedProduct.findMany({
      where: { status: "ACTIVE", stock: { gt: 0 } },
      orderBy: { createdAt: "desc" },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const serialized = items.map((i) => ({
    ...i,
    expiresAt: i.expiresAt ? i.expiresAt.toISOString() : null,
    createdAt: i.createdAt.toISOString(),
    updatedAt: i.updatedAt.toISOString(),
  }));

  return (
    <StoreShell>
      <SecondHandCatalogClient initialItems={serialized} categories={categories} />
    </StoreShell>
  );
}
