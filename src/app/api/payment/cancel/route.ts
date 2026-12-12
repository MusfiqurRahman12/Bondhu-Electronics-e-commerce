import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const formData = await request.formData().catch(() => null);
  const tranId = String(formData?.get("tran_id") || request.nextUrl.searchParams.get("tran_id") || "");
  if (tranId) {
    await prisma.order.updateMany({
      where: { tranId, paymentStatus: { not: "PAID" } },
      data: { paymentStatus: "FAILED", orderStatus: "CANCELLED" },
    });
  }
  return NextResponse.redirect(`${appUrl}/payment/result?status=cancelled&tran_id=${encodeURIComponent(tranId)}`, {
    status: 303,
  });
}
