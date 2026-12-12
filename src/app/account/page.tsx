import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatBDT } from "@/lib/format";
import { StoreShell } from "@/components/store/StoreShell";
import { LogoutButton } from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/auth/login?next=/account");
  }

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <StoreShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white border border-bre-border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-bre-blue">
              {user.role} Account
            </span>
            <h1 className="font-display font-bold text-xl text-bre-ink">{user.name}</h1>
            <p className="text-xs text-bre-muted">
              {user.email} {user.phone ? `• ${user.phone}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {(user.role === "ADMIN" || user.role === "MANAGER") && (
              <Link
                href="/admin"
                className="h-9 px-4 rounded-lg bg-bre-blue text-white text-xs font-semibold inline-flex items-center"
              >
                Open {user.role === "ADMIN" ? "Admin" : "Manager"} Console
              </Link>
            )}
            <LogoutButton />
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-display font-bold text-lg text-bre-ink">Your Order History</h2>
          {orders.length === 0 ? (
            <div className="bg-bre-surface border border-bre-border rounded-2xl p-8 text-center text-sm text-bre-muted">
              You have not placed any orders yet.{" "}
              <Link href="/products" className="text-bre-blue font-semibold hover:underline">
                Browse appliances
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="bg-white border border-bre-border rounded-xl p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-display font-bold text-sm text-bre-ink">{o.orderNumber}</span>
                      <span className="ml-2 text-bre-muted">{o.createdAt.toLocaleDateString("en-GB")}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-bre-surface border border-bre-border font-semibold">
                        {o.paymentMethod.replace("_", " ")} • {o.paymentStatus}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-bre-blue text-white font-semibold">
                        {o.orderStatus}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-bre-muted">
                    {o.items.map((i) => `${i.productName} ×${i.quantity}`).join(", ")}
                  </div>
                  <div className="flex justify-between items-center pt-1 text-xs">
                    <Link
                      href={`/payment/result?status=success&tran_id=${encodeURIComponent(o.tranId)}`}
                      className="font-semibold text-bre-blue hover:underline"
                    >
                      View Invoice
                    </Link>
                    <span className="font-display font-bold text-sm text-bre-red tabular-nums">
                      {formatBDT(o.totalAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </StoreShell>
  );
}
