import React from "react";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { formatBDT } from "@/lib/format";
import { StoreShell } from "@/components/store/StoreShell";
import { PrintInvoiceButton } from "@/components/store/PrintInvoiceButton";

export const dynamic = "force-dynamic";

export default async function PaymentResultPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; tran_id?: string }>;
}) {
  const sp = await searchParams;
  const status = sp.status || "success";
  const tranId = sp.tran_id || "";

  const [order, settings] = await Promise.all([
    tranId
      ? prisma.order.findUnique({
          where: { tranId },
          include: { items: true },
        })
      : Promise.resolve(null),
    getStoreSettings(),
  ]);

  const isFailed = status === "failed" || status === "cancelled" || order?.paymentStatus === "FAILED";
  const isPendingQr = order?.paymentStatus === "PENDING_VERIFICATION";
  const isPartialPaid = order?.paymentStatus === "PARTIAL_PAID";
  const isCod = order?.paymentMethod === "COD";

  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">
        <div className="bg-white border border-bre-border rounded-2xl p-5 sm:p-6 text-center space-y-3 no-print">
          {isFailed ? (
            <>
              <XCircle className="w-12 h-12 text-bre-red mx-auto" />
              <h1 className="font-display font-bold text-2xl text-bre-ink">
                Payment {status === "cancelled" ? "Cancelled" : "Failed"}
              </h1>
              <p className="text-sm text-bre-muted">
                Your card payment was not completed. No money has been charged.
              </p>
            </>
          ) : isPendingQr ? (
            <>
              <Clock className="w-12 h-12 text-amber-500 mx-auto" />
              <h1 className="font-display font-bold text-2xl text-bre-ink">
                Order Received — Pending Bangla QR Verification
              </h1>
              <p className="text-sm text-bre-muted">
                We received your Bangla QR TrxID (<span className="font-mono font-bold">{order?.qrTrxId}</span>). Our showroom team will verify & confirm your order shortly.
              </p>
            </>
          ) : isPartialPaid && order ? (
            <>
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h1 className="font-display font-bold text-2xl text-bre-ink">
                Order Confirmed — {order.advancePercent}% Advance Paid
              </h1>
              <p className="text-sm text-bre-muted">
                We received your advance deposit of{" "}
                <span className="font-bold text-bre-ink tabular-nums">{formatBDT(order.paidAmount)}</span>.
                Please keep{" "}
                <span className="font-bold text-bre-red tabular-nums">{formatBDT(order.dueOnDelivery)}</span>{" "}
                ready to pay in cash upon delivery.
              </p>
            </>
          ) : isCod ? (
            <>
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h1 className="font-display font-bold text-2xl text-bre-ink">
                Order Confirmed — Cash on Delivery
              </h1>
              <p className="text-sm text-bre-muted">
                Please keep{" "}
                <span className="font-bold text-bre-ink tabular-nums">{formatBDT(order.totalAmount)}</span>{" "}
                ready to pay at your doorstep upon delivery and warranty verification.
              </p>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h1 className="font-display font-bold text-2xl text-bre-ink">Order Confirmed!</h1>
              <p className="text-sm text-bre-muted">
                Thank you for shopping with {settings.storeName}. Keep your Order Number for warranty & tracking.
              </p>
            </>
          )}

          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-2.5 sm:gap-3 pt-2">
            {order && <PrintInvoiceButton />}
            <Link
              href="/orders/track"
              className="h-10 px-4 rounded-lg bg-bre-blue text-white text-xs font-semibold inline-flex items-center justify-center w-full sm:w-auto"
            >
              Track Order Status
            </Link>
            <Link
              href="/products"
              className="h-10 px-4 rounded-lg border border-bre-border text-xs font-semibold inline-flex items-center justify-center w-full sm:w-auto"
            >
              Continue Shopping
            </Link>
          </div>
        </div>

        {/* Printable Invoice & Official Warranty Slip */}
        {order && (
          <div className="bg-white border border-bre-border rounded-2xl p-4 sm:p-8 space-y-5 sm:space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-bre-border">
              <div className="flex items-start gap-3 min-w-0">
                <img src="/images/bre-logo.png" alt="BRE" className="h-9 sm:h-10 w-auto object-contain shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-sm sm:text-base text-bre-ink">{settings.storeName}</h2>
                  <p className="text-[11px] text-bre-muted break-words">{settings.address}</p>
                  <p className="text-[11px] text-bre-muted">
                    Hotline: {settings.phonePrimary} / {settings.phoneSecondary}
                  </p>
                </div>
              </div>
              <div className="sm:text-right text-xs shrink-0">
                <p className="font-bold text-bre-blue uppercase tracking-wider">Official Invoice</p>
                <p className="font-display font-bold text-lg text-bre-ink tabular-nums">{order.orderNumber}</p>
                <p className="text-bre-muted">{order.createdAt.toLocaleDateString("en-GB")}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="min-w-0">
                <p className="font-bold uppercase tracking-wider text-bre-muted mb-1">Billed & Shipped To</p>
                <p className="font-semibold text-bre-ink">{order.customerName}</p>
                <p className="text-bre-muted">{order.customerPhone}</p>
                <p className="text-bre-muted break-words">
                  {order.address}, {order.area}, {order.district}
                </p>
              </div>
              <div className="sm:text-right min-w-0">
                <p className="font-bold uppercase tracking-wider text-bre-muted mb-1">Payment Summary</p>
                <p className="text-bre-ink font-semibold">Method: {order.paymentMethod.replace("_", " ")}</p>
                <p className="text-bre-ink font-semibold">Status: {order.paymentStatus.replace("_", " ")}</p>
                <p className="text-bre-muted font-mono break-all">TXN: {order.tranId}</p>
              </div>
            </div>

            {/* Mobile Item List */}
            <div className="sm:hidden border border-bre-border rounded-xl divide-y divide-bre-border">
              {order.items.map((item) => (
                <div key={item.id} className="p-3 space-y-1 text-xs">
                  <p className="font-semibold text-bre-ink">{item.productName}</p>
                  {item.variantLabel && <p className="text-[11px] text-bre-muted">{item.variantLabel}</p>}
                  <div className="flex items-center justify-between pt-1 text-[11px] text-bre-muted">
                    <span className="tabular-nums">
                      {formatBDT(item.unitPrice)} × {item.quantity}
                    </span>
                    <span className="font-bold text-xs text-bre-ink tabular-nums">
                      {formatBDT(item.lineTotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Invoice Table */}
            <div className="hidden sm:block border border-bre-border rounded-xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-bre-surface border-b border-bre-border text-bre-muted">
                  <tr>
                    <th className="text-left px-3 py-2.5 font-semibold">Appliance / Item</th>
                    <th className="text-center px-3 py-2.5 font-semibold">Qty</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Unit Price</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bre-border">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-bre-ink">{item.productName}</p>
                        {item.variantLabel && <p className="text-[11px] text-bre-muted">{item.variantLabel}</p>}
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums">{item.quantity}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatBDT(item.unitPrice)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                        {formatBDT(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <div className="w-full sm:w-64 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-bre-muted">Subtotal</span>
                  <span className="tabular-nums font-semibold">{formatBDT(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatBDT(order.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-bre-muted">Delivery Fee</span>
                  <span className="tabular-nums font-semibold">{formatBDT(order.deliveryFee)}</span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-bre-border font-bold text-bre-ink">
                  <span>Grand Total</span>
                  <span className="tabular-nums text-bre-red">{formatBDT(order.totalAmount)}</span>
                </div>
                {order.dueOnDelivery > 0 && (
                  <>
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Paid / Deposit ({order.advancePercent ?? 0}%)</span>
                      <span className="tabular-nums">{formatBDT(order.paidAmount)}</span>
                    </div>
                    <div className="flex justify-between text-bre-blue font-bold">
                      <span>Cash Due on Delivery</span>
                      <span className="tabular-nums">{formatBDT(order.dueOnDelivery)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </StoreShell>
  );
}
