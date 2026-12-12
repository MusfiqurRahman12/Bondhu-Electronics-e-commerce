import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateSslcommerzTransaction } from "@/lib/sslcommerz";

export async function POST(request: Request) {
  const formData = await request.formData().catch(() => null);
  const tranId = String(formData?.get("tran_id") || "");
  const valId = String(formData?.get("val_id") || "");

  if (tranId && valId && (await validateSslcommerzTransaction(valId))) {
    await prisma.order.updateMany({
      where: { tranId, paymentStatus: { not: "PAID" } },
      data: { paymentStatus: "PAID", orderStatus: "CONFIRMED" },
    });
  }
  return NextResponse.json({ received: true });
}
