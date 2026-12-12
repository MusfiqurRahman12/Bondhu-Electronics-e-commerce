import React from "react";
import Link from "next/link";
import { Package, ShoppingCart, Wrench, QrCode, AlertTriangle, TrendingUp, Repeat } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatBDT } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const user = await getSessionUser();
  const isAdmin = user?.role === "ADMIN";

  const [
    totalProducts,
    lowStockCount,
    totalOrders,
    pendingQrCount,
    openServicesCount,
    pendingUsedCount,
    paidOrders,
    recentOrders,
    recentServices,
  ] = await Promise.all([
    prisma.product.count({ where: { isArchived: false } }),
    prisma.product.count({ where: { isArchived: false, stock: { lte: 5 } } }),
    prisma.order.count(),
    prisma.order.count({ where: { paymentMethod: "BANGLA_QR", paymentStatus: "PENDING_VERIFICATION" } }),
    prisma.serviceRequest.count({
      where: { status: { in: ["PENDING", "CONFIRMED", "TECHNICIAN_ASSIGNED", "PICKED_UP", "IN_REPAIR"] } },
    }),
    prisma.usedProduct.count({ where: { status: "PENDING_APPROVAL" } }),
    isAdmin ? prisma.order.findMany({ where: { paymentStatus: "PAID" }, select: { totalAmount: true } }) : Promise.resolve([]),
    prisma.order.findMany({ take: 5, orderBy: { createdAt: "desc" } }),
    prisma.serviceRequest.findMany({ take: 5, orderBy: { createdAt: "desc" } }),
  ]);

  const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-bre-ink">
          Welcome, {user?.name}
        </h1>
        <p className="text-xs text-bre-muted mt-0.5">
          {isAdmin
            ? "Super Admin view — full revenue analytics, manager governance, payment settings & catalog control."
            : "Manager operations view — manage products, featured slider, orders, Mirpur pickups & repair videos."}
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {isAdmin && (
          <div className="bg-white border border-bre-border rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-bre-muted">
              <span>Paid Revenue</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-display font-bold text-xl text-bre-ink tabular-nums">
              {formatBDT(totalRevenue)}
            </p>
          </div>
        )}
        <div className="bg-white border border-bre-border rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-bre-muted">
            <span>Active Products</span>
            <Package className="w-4 h-4 text-bre-blue" />
          </div>
          <p className="mt-2 font-display font-bold text-xl text-bre-ink tabular-nums">{totalProducts}</p>
        </div>
        <div className="bg-white border border-bre-border rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-bre-muted">
            <span>Low Stock (≤5)</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="mt-2 font-display font-bold text-xl text-bre-ink tabular-nums">{lowStockCount}</p>
        </div>
        <div className="bg-white border border-bre-border rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-bre-muted">
            <span>Total Orders</span>
            <ShoppingCart className="w-4 h-4 text-bre-blue" />
          </div>
          <p className="mt-2 font-display font-bold text-xl text-bre-ink tabular-nums">{totalOrders}</p>
        </div>
        <div className="bg-white border border-bre-border rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-bre-muted">
            <span>Pending QR Verify</span>
            <QrCode className="w-4 h-4 text-bre-red" />
          </div>
          <p className="mt-2 font-display font-bold text-xl text-bre-red tabular-nums">{pendingQrCount}</p>
        </div>
        <div className="bg-white border border-bre-border rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-bre-muted">
            <span>Open Repairs/Pickup</span>
            <Wrench className="w-4 h-4 text-bre-red" />
          </div>
          <p className="mt-2 font-display font-bold text-xl text-bre-ink tabular-nums">{openServicesCount}</p>
        </div>
        <Link
          href="/admin/second-hand"
          className="bg-white border border-bre-border hover:border-bre-blue rounded-xl p-4 block transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-bre-muted">
            <span>Pending Used Requests</span>
            <Repeat className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2 font-display font-bold text-xl text-amber-600 tabular-nums">
            {pendingUsedCount}
          </p>
        </Link>
      </div>

      {/* Recent Orders & Service Tickets */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border border-bre-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-bre-ink">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-bre-blue hover:underline">
              Manage Orders →
            </Link>
          </div>
          <div className="divide-y divide-bre-border text-xs">
            {recentOrders.length === 0 ? (
              <p className="py-4 text-bre-muted">No orders placed yet.</p>
            ) : (
              recentOrders.map((o) => (
                <div key={o.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-bre-ink">{o.orderNumber} — {o.customerName}</p>
                    <p className="text-[11px] text-bre-muted">
                      {o.paymentMethod.replace("_", " ")} • {o.paymentStatus}
                    </p>
                  </div>
                  <span className="font-bold text-bre-ink tabular-nums">{formatBDT(o.totalAmount)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-bre-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-bre-ink">Repair & Mirpur Pickup Queue</h2>
            <Link href="/admin/services" className="text-xs font-semibold text-bre-blue hover:underline">
              Manage Repairs →
            </Link>
          </div>
          <div className="divide-y divide-bre-border text-xs">
            {recentServices.length === 0 ? (
              <p className="py-4 text-bre-muted">No service tickets yet.</p>
            ) : (
              recentServices.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-bre-ink">
                      {s.ticketNumber} — {s.applianceType}
                    </p>
                    <p className="text-[11px] text-bre-muted">
                      {s.serviceMode.replace("_", " ")} • {s.customerName}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-bre-surface border border-bre-border font-semibold text-[11px]">
                    {s.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
