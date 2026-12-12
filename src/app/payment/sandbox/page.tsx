"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Lock, ShieldCheck, CheckCircle2, XCircle } from "lucide-react";
import { formatBDT } from "@/lib/format";

interface SandboxOrder {
  orderNumber: string;
  tranId: string;
  totalAmount: number;
  paidAmount?: number;
  dueOnDelivery?: number;
  advancePercent?: number | null;
  customerName: string;
  paymentMethod: string;
}

function SandboxInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const tranId = sp.get("tran_id") || "";
  const method = sp.get("method") || "VISA";

  const [order, setOrder] = useState<SandboxOrder | null>(null);
  const [cardNumber, setCardNumber] = useState(
    method === "MASTERCARD" ? "5412 7512 3412 8899" : "4532 7810 4412 4242"
  );
  const [expiry, setExpiry] = useState("12/28");
  const [cvv, setCvv] = useState("345");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!tranId) return;
    fetch(`/api/orders?tranId=${encodeURIComponent(tranId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.order) setOrder(d.order);
      })
      .catch(() => {});
  }, [tranId]);

  const complete = async (outcome: "PAID" | "FAILED" | "CANCELLED") => {
    setBusy(true);
    try {
      const res = await fetch("/api/payment/sandbox-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tranId,
          outcome,
          cardLast4: cardNumber.replace(/\s+/g, "").slice(-4) || "4242",
        }),
      });
      const data = await res.json();
      router.push(
        `/payment/result?status=${encodeURIComponent(data.status || "success")}&tran_id=${encodeURIComponent(tranId)}`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-bre-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-bre-border rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-bre-blue text-white px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">
              SSLCommerz Sandbox Gateway
            </p>
            <h1 className="font-display font-bold text-base">
              Bondhu Refrigeration & Electronics
            </h1>
          </div>
          <Lock className="w-5 h-5 text-blue-200" />
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {order && (
            <div className="p-3.5 rounded-xl bg-bre-surface border border-bre-border flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="text-bre-muted">Order {order.orderNumber}</p>
                <p className="font-semibold text-bre-ink truncate">{order.customerName}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-bre-muted">
                  {order.dueOnDelivery && order.dueOnDelivery > 0
                    ? `Advance Deposit (${order.advancePercent || 20}%)`
                    : "Payable Amount"}
                </p>
                <p className="font-display font-bold text-lg text-bre-red tabular-nums">
                  {formatBDT(order.paidAmount && order.paidAmount > 0 ? order.paidAmount : order.totalAmount)}
                </p>
                {order.dueOnDelivery && order.dueOnDelivery > 0 ? (
                  <p className="text-[11px] text-bre-muted tabular-nums">
                    Due on delivery: {formatBDT(order.dueOnDelivery)}
                  </p>
                ) : null}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-bre-ink">
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-bre-blue shrink-0" />
                <span>{method === "MASTERCARD" ? "MasterCard" : "VISA"} Card Details (Test Mode)</span>
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-bre-muted mb-1">Card Number</label>
              <input
                type="text"
                inputMode="numeric"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-bre-muted mb-1">Expiry (MM/YY)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-bre-muted mb-1">CVV / CVC</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm font-mono"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => complete("PAID")}
              className="w-full h-11 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Authorize & Complete Payment</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => complete("FAILED")}
                className="h-10 sm:h-9 rounded-lg border border-red-200 text-bre-red text-xs font-semibold hover:bg-red-50 inline-flex items-center justify-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Simulate Decline</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => complete("CANCELLED")}
                className="h-10 sm:h-9 rounded-lg border border-bre-border text-bre-muted text-xs font-semibold hover:bg-bre-surface"
              >
                Cancel Payment
              </button>
            </div>
          </div>

          <p className="text-[11px] text-center text-bre-muted flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-bre-blue" />
            <span>Interactive Sandbox Simulator — configure SSLCOMMERZ_STORE_ID for live</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SandboxPaymentPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading payment gateway...</div>}>
      <SandboxInner />
    </Suspense>
  );
}
