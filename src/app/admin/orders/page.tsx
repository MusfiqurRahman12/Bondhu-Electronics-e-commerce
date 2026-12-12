"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { formatBDT } from "@/lib/format";

interface OrderRow {
  id: string;
  orderNumber: string;
  tranId: string;
  customerName: string;
  customerPhone: string;
  area: string;
  address: string;
  totalAmount: number;
  paidAmount?: number;
  dueOnDelivery?: number;
  advancePercent?: number | null;
  advanceMethod?: string | null;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  qrTrxId: string | null;
  qrSenderNote: string | null;
  createdAt: string;
  items: Array<{ id: string; productName: string; variantLabel: string | null; quantity: number }>;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [filter, setFilter] = useState("ALL");

  const load = async () => {
    const res = await fetch("/api/orders");
    const data = await res.json();
    setOrders(data.orders || []);
  };

  useEffect(() => {
    load();
  }, []);

  const updateOrder = async (id: string, patch: { orderStatus?: string; paymentStatus?: string }) => {
    await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    load();
  };

  const visible = orders.filter((o) => {
    if (filter === "PENDING_QR") return o.paymentStatus === "PENDING_VERIFICATION";
    if (filter === "PAID") return o.paymentStatus === "PAID";
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-bre-ink">Orders & Bangla QR Verification</h1>
          <p className="text-xs text-bre-muted">
            Verify Bangla QR transactions, update shipping progress, and open printable invoices.
          </p>
        </div>

        <div className="flex gap-1.5 text-xs">
          {[
            { id: "ALL", label: "All Orders" },
            { id: "PENDING_QR", label: "Pending QR Verify" },
            { id: "PAID", label: "Paid" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg border font-semibold ${
                filter === tab.id ? "bg-bre-blue text-white border-bre-blue" : "bg-white border-bre-border"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="bg-white border border-bre-border rounded-xl p-8 text-center text-sm text-bre-muted">
            No orders match this filter yet.
          </div>
        ) : (
          visible.map((o) => (
            <div key={o.id} className="bg-white border border-bre-border rounded-xl p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-sm text-bre-ink">{o.orderNumber}</span>
                    <span className="px-2 py-0.5 rounded bg-bre-surface border border-bre-border font-semibold">
                      {o.paymentMethod.replace("_", " ")}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        o.paymentStatus === "PAID"
                          ? "bg-emerald-50 text-emerald-700"
                          : o.paymentStatus === "PENDING_VERIFICATION"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-gray-100 text-bre-muted"
                      }`}
                    >
                      {o.paymentStatus}
                    </span>
                  </div>
                  <p className="text-bre-muted mt-1">
                    {o.customerName} • {o.customerPhone} • {o.address}, {o.area}
                  </p>
                  {o.qrTrxId && (
                    <p className="mt-1 text-bre-blue font-mono font-semibold">
                      Bangla QR TrxID: {o.qrTrxId} {o.qrSenderNote ? `(${o.qrSenderNote})` : ""}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="font-display font-bold text-lg text-bre-red tabular-nums">
                    {formatBDT(o.totalAmount)}
                  </p>
                  {o.dueOnDelivery && o.dueOnDelivery > 0 ? (
                    <p className="text-[11px] text-bre-blue font-semibold tabular-nums">
                      Paid: {formatBDT(o.paidAmount || 0)} • Due: {formatBDT(o.dueOnDelivery)}
                    </p>
                  ) : null}
                  <Link
                    href={`/payment/result?status=success&tran_id=${encodeURIComponent(o.tranId)}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-bre-blue hover:underline font-semibold"
                  >
                    <span>Invoice</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              <div className="text-bre-muted border-t border-bre-border pt-2">
                {o.items.map((i) => `${i.productName} ${i.variantLabel ? `(${i.variantLabel})` : ""} ×${i.quantity}`).join(" • ")}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-bre-muted">Order Status:</span>
                  <select
                    value={o.orderStatus}
                    onChange={(e) => updateOrder(o.id, { orderStatus: e.target.value })}
                    className="h-8 px-2.5 rounded-lg border border-bre-border bg-white font-semibold"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="PACKED">PACKED</option>
                    <option value="SHIPPED">SHIPPED</option>
                    <option value="DELIVERED">DELIVERED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>

                {o.paymentStatus === "PENDING_VERIFICATION" && (
                  <button
                    type="button"
                    onClick={() =>
                      updateOrder(o.id, {
                        paymentStatus: o.dueOnDelivery && o.dueOnDelivery > 0 ? "PARTIAL_PAID" : "PAID",
                        orderStatus: "CONFIRMED",
                      })
                    }
                    className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      Verify {o.advanceMethod ? `${o.advancePercent}% QR Advance` : "Bangla QR"} & Confirm
                    </span>
                  </button>
                )}
                {o.paymentStatus === "PARTIAL_PAID" && (
                  <button
                    type="button"
                    onClick={() => updateOrder(o.id, { paymentStatus: "PAID", orderStatus: "DELIVERED" })}
                    className="h-8 px-3.5 rounded-lg bg-bre-blue hover:bg-bre-blueDark text-white font-semibold"
                  >
                    Mark Cash Balance Collected
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
