import { prisma } from "./prisma";

export interface StockLine {
  itemType: string;
  productId: string | null;
  usedProductId: string | null;
  variantId: string | null;
  quantity: number;
}

export async function deductOrderStock(items: StockLine[]) {
  for (const item of items) {
    if (item.itemType === "USED" && item.usedProductId) {
      const updated = await prisma.usedProduct.update({
        where: { id: item.usedProductId },
        data: { stock: { decrement: item.quantity } },
      });
      if (updated.stock <= 0) {
        await prisma.usedProduct.update({
          where: { id: item.usedProductId },
          data: { stock: 0, status: "SOLD" },
        });
      }
      continue;
    }

    if (item.variantId) {
      await prisma.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { decrement: item.quantity } },
      });
    } else if (item.productId) {
      await prisma.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }
  }
}
