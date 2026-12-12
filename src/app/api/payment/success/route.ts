import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateSslcommerzTransaction } from "@/lib/sslcommerz";
import { deductOrderStock } from "@/lib/orderStock";

async function markPaidAndDeductStock(tranId: string, gatewayData?: Record<string, unknown>) {
  const order = await prisma.order.findUnique({
    where: { tranId },
    include: { items: true },
  });
  if (!order) return null;

  if (order.paymentStatus !== "PAID" && order.paymentStatus !== "PARTIAL_PAID") {
    const finalPayStatus = order.dueOnDelivery > 0 ? "PARTIAL_PAID" : "PAID";
    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: finalPayStatus,
        orderStatus: order.orderStatus === "PENDING" ? "CONFIRMED" : order.orderStatus,
        gatewayDataJson: gatewayData ? JSON.stringify(gatewayData) : order.gatewayDataJson,
      },
    });
    await deductOrderStock(order.items);
  }
  return order;
}

export async function POST(request: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const formData = await request.formData();
  const tranId = String(formData.get("tran_id") || request.nextUrl.searchParams.get("tran_id") || "");
  const valId = String(formData.get("val_id") || "");

  const isValid = await validateSslcommerzTransaction(valId);
  if (!isValid && process.env.SSLCOMMERZ_STORE_ID) {
    return NextResponse.redirect(`${appUrl}/payment/result?status=failed&tran_id=${encodeURIComponent(tranId)}`, {
      status: 303,
    });
  }

  await markPaidAndDeductStock(tranId, { val_id: valId, status: "VALIDATED" });
  return NextResponse.redirect(`${appUrl}/payment/result?status=success&tran_id=${encodeURIComponent(tranId)}`, {
    status: 303,
  });
}
