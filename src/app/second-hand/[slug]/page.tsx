import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { expireOverdueUsedListings } from "@/lib/secondHand";
import { StoreShell } from "@/components/store/StoreShell";
import { UsedProductDetailClient } from "@/components/store/UsedProductDetailClient";

export const dynamic = "force-dynamic";

export default async function UsedProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await expireOverdueUsedListings();
  const { slug } = await params;

  const item = await prisma.usedProduct.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!item || item.status !== "ACTIVE") {
    notFound();
  }

  const serialized = {
    ...item,
    expiresAt: item.expiresAt ? item.expiresAt.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };

  return (
    <StoreShell>
      <UsedProductDetailClient item={serialized} />
    </StoreShell>
  );
}
