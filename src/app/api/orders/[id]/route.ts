import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireStaff, logAudit } from "@/lib/auth";

const patchOrderSchema = z.object({
  orderStatus: z.enum(["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"]).optional(),
  paymentStatus: z.enum(["PENDING", "PENDING_VERIFICATION", "PARTIAL_PAID", "PAID", "FAILED", "REFUNDED"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageOrders");
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid order status update" }, { status: 400 });
    }

    if (parsed.data.paymentStatus === "REFUNDED" && auth.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Only Super Admin can mark an order as Refunded" }, { status: 403 });
    }

    const order = await prisma.order.update({
      where: { id },
      data: parsed.data,
      include: { items: true },
    });

    await logAudit({
      actor: auth.user,
      action: "UPDATE_ORDER",
      entityType: "Order",
      entityId: order.orderNumber,
      details: `orderStatus=${order.orderStatus}, paymentStatus=${order.paymentStatus}`,
    });

    return NextResponse.json({ order });
  } catch (err) {
    console.error("PATCH /api/orders/[id] error:", err);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
