import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function GET() {
  const auth = await requireStaff();
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  const [
    totalProducts,
    lowStockCount,
    totalOrders,
    pendingQrOrders,
    pendingServices,
    paidOrders,
    recentOrders,
    recentServices,
  ] = await Promise.all([
    prisma.product.count({ where: { isArchived: false } }),
    prisma.product.count({ where: { isArchived: false, stock: { lte: 5 } } }),
    prisma.order.count(),
    prisma.order.count({ where: { paymentMethod: "BANGLA_QR", paymentStatus: "PENDING_VERIFICATION" } }),
    prisma.serviceRequest.count({ where: { status: { in: ["PENDING", "CONFIRMED", "TECHNICIAN_ASSIGNED", "PICKED_UP", "IN_REPAIR"] } } }),
    prisma.order.findMany({
      where: { paymentStatus: "PAID" },
      select: { totalAmount: true, paymentMethod: true },
    }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        totalAmount: true,
        paymentMethod: true,
        paymentStatus: true,
        orderStatus: true,
        createdAt: true,
      },
    }),
    prisma.serviceRequest.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const isAdmin = auth.user.role === "ADMIN";
  const totalRevenue = isAdmin ? paidOrders.reduce((s, o) => s + o.totalAmount, 0) : null;

  const paymentBreakdown = isAdmin
    ? paidOrders.reduce<Record<string, number>>((acc, o) => {
        acc[o.paymentMethod] = (acc[o.paymentMethod] || 0) + o.totalAmount;
        return acc;
      }, {})
    : null;

  return NextResponse.json({
    stats: {
      totalProducts,
      lowStockCount,
      totalOrders,
      pendingQrOrders,
      pendingServices,
      totalRevenue,
      paymentBreakdown,
    },
    recentOrders,
    recentServices,
  });
}
