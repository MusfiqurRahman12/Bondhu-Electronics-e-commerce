import { prisma } from "./prisma";

export async function expireOverdueUsedListings() {
  const now = new Date();
  await prisma.usedProduct.updateMany({
    where: {
      status: "ACTIVE",
      expiresAt: { lte: now },
    },
    data: { status: "EXPIRED" },
  });
}
