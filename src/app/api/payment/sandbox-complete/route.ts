import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { deductOrderStock } from "@/lib/orderStock";

const schema = z.object({
  tranId: z.string().min(1),
  outcome: z.enum(["PAID", "FAILED", "CANCELLED"]),
  cardLast4: z.string().max(4).optional().default("4242"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid sandbox confirmation" }, { status: 400 });
    }

    const { tranId, outcome, cardLast4 } = parsed.data;
    const order = await prisma.order.findUnique({
      where: { tranId },
      include: { items: true },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (outcome === "PAID") {
      if (order.paymentStatus !== "PAID" && order.paymentStatus !== "PARTIAL_PAID") {
        const finalPayStatus = order.dueOnDelivery > 0 ? "PARTIAL_PAID" : "PAID";
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: finalPayStatus,
            orderStatus: "CONFIRMED",
            gatewayDataJson: JSON.stringify({
              gateway: "SSLCOMMERZ_SANDBOX_SIMULATOR",
              cardLast4,
              chargedAmount: order.paidAmount || order.totalAmount,
              verifiedAt: new Date().toISOString(),
            }),
          },
        });
        await deductOrderStock(order.items);
      }
      return NextResponse.json({ ok: true, status: "success", orderNumber: order.orderNumber });
    }

    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "FAILED",
        orderStatus: outcome === "CANCELLED" ? "CANCELLED" : order.orderStatus,
      },
    });
    return NextResponse.json({ ok: true, status: outcome.toLowerCase(), orderNumber: order.orderNumber });
  } catch (err) {
    console.error("Sandbox complete error:", err);
    return NextResponse.json({ error: "Payment verification failed" }, { status: 500 });
  }
}
