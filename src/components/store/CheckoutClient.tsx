"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, QrCode, Banknote, ShieldCheck, Tag, Lock, ChevronDown, ChevronUp } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { formatBDT } from "@/lib/format";
import type { StoreSettings } from "@/lib/settings";

export function CheckoutClient({ settings }: { settings: StoreSettings }) {
  const router = useRouter();
  const { selectedItems, selectedSubtotal, clearSelected } = useCart();

  const defaultMethod = settings.enableVisa
    ? "VISA"
    : settings.enableMastercard
    ? "MASTERCARD"
    : settings.enableBanglaQr
    ? "BANGLA_QR"
    : "COD";

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [division, setDivision] = useState("Dhaka");
  const [district, setDistrict] = useState("Dhaka");
  const [area, setArea] = useState("Mirpur");
  const [deliveryZone, setDeliveryZone] = useState<"DHAKA_CITY" | "DHAKA_SUBURB" | "OUTSIDE_DHAKA">("DHAKA_CITY");
  const [address, setAddress] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string>("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const defaultAdvanceMethod: "VISA" | "MASTERCARD" | "BANGLA_QR" = settings.enableVisa
    ? "VISA"
    : settings.enableMastercard
    ? "MASTERCARD"
    : "BANGLA_QR";

  const [paymentMethod, setPaymentMethod] = useState<"VISA" | "MASTERCARD" | "BANGLA_QR" | "COD">(defaultMethod);
  const [advancePercent, setAdvancePercent] = useState<number>(settings.usedCodDefaultPercent || 20);
  const [advanceMethod, setAdvanceMethod] = useState<"VISA" | "MASTERCARD" | "BANGLA_QR">(defaultAdvanceMethod);
  const [qrTrxId, setQrTrxId] = useState("");
  const [qrSenderNote, setQrSenderNote] = useState("");
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usedItems = selectedItems.filter((i) => i.itemType === "USED");
  const hasUsedItems = usedItems.length > 0;
  const usedSubtotal = usedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  let deliveryFee = settings.deliveryFeeDhaka;
  if (deliveryZone === "DHAKA_SUBURB") deliveryFee = settings.deliveryFeeSuburb;
  else if (deliveryZone === "OUTSIDE_DHAKA") deliveryFee = settings.deliveryFeeOutside;
  if (selectedSubtotal >= settings.freeDeliveryThreshold && deliveryZone === "DHAKA_CITY") {
    deliveryFee = 0;
  }

  const totalAmount = Math.max(0, selectedSubtotal - discountAmount + deliveryFee);

  const isPartialCod = paymentMethod === "COD" && hasUsedItems;
  const minPct = Math.max(10, settings.usedCodMinPercent);
  const maxPct = Math.min(50, settings.usedCodMaxPercent);
  const clampedPct = Math.min(maxPct, Math.max(minPct, advancePercent));
  const advanceDepositAmount = isPartialCod
    ? Math.min(totalAmount, Math.max(100, Math.round((usedSubtotal * clampedPct) / 100)))
    : paymentMethod === "COD"
    ? 0
    : totalAmount;
  const dueOnDeliveryAmount = Math.max(0, totalAmount - advanceDepositAmount);

  const handleApplyCoupon = async () => {
    setCouponMsg(null);
    if (!couponInput.trim()) return;
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput, subtotal: selectedSubtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponMsg(data.error || "Invalid coupon");
        setAppliedCoupon("");
        setDiscountAmount(0);
        return;
      }
      setAppliedCoupon(data.coupon.code);
      setDiscountAmount(data.discountAmount);
      setCouponMsg(`Applied ${data.coupon.code}: -${formatBDT(data.discountAmount)}`);
    } catch {
      setCouponMsg("Failed to apply coupon");
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) return;
    setBusy(true);
    setError(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          division,
          district,
          area,
          deliveryZone,
          address,
          deliveryNote,
          couponCode: appliedCoupon,
          paymentMethod,
          ...(isPartialCod ? { advancePercent: clampedPct, advanceMethod } : {}),
          qrTrxId,
          qrSenderNote,
          items: selectedItems.map((i) => ({
            itemType: i.itemType ?? "NEW",
            productId: i.itemType === "USED" ? null : i.productId,
            usedProductId: i.itemType === "USED" ? (i.usedProductId ?? i.productId) : null,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not place order");
        return;
      }

      clearSelected();

      if (data.gatewayUrl) {
        if (data.gatewayUrl.startsWith("http")) {
          window.location.href = data.gatewayUrl;
        } else {
          router.push(data.gatewayUrl);
        }
        return;
      }

      router.push(`/payment/result?status=success&tran_id=${encodeURIComponent(data.order.tranId)}`);
    } catch {
      setError("Network error while placing order");
    } finally {
      setBusy(false);
    }
  };

  if (selectedItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="font-display font-bold text-2xl text-bre-ink">No items selected for checkout</h1>
        <p className="text-sm text-bre-muted">
          Include at least one product in your cart before checking out.
        </p>
        <Link
          href="/cart"
          className="inline-flex h-10 px-6 rounded-lg bg-bre-blue text-white text-xs font-semibold items-center"
        >
          Back to Cart
        </Link>
      </div>
    );
  }

  const ctaLabel = busy
    ? "Processing..."
    : isPartialCod
    ? `Pay ${formatBDT(advanceDepositAmount)} Advance (${advanceMethod.replace("_", " ")})`
    : paymentMethod === "VISA" || paymentMethod === "MASTERCARD"
    ? `Pay ${formatBDT(totalAmount)} via ${paymentMethod}`
    : `Confirm Order (${formatBDT(totalAmount)})`;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8 pb-28 lg:pb-10">
      <div className="flex items-center justify-between gap-2 mb-4 sm:mb-6">
        <h1 className="font-display font-bold text-xl sm:text-2xl text-bre-ink">Secure Checkout</h1>
        <Link href="/cart" className="text-xs font-semibold text-bre-blue hover:underline shrink-0">
          Edit Cart
        </Link>
      </div>

      {/* Mobile Collapsible Order Summary Accordion */}
      <div className="lg:hidden mb-4 bg-bre-surface border border-bre-border rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-bre-blue">
            {mobileSummaryOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            <span>
              {mobileSummaryOpen ? "Hide" : "Show"} Order Summary ({selectedItems.length})
            </span>
          </span>
          <span className="font-display font-bold text-base text-bre-red tabular-nums">
            {formatBDT(totalAmount)}
          </span>
        </button>

        {mobileSummaryOpen && (
          <div className="px-4 pb-4 pt-1 border-t border-bre-border space-y-3 bg-white">
            <div className="divide-y divide-bre-border max-h-48 overflow-y-auto">
              {selectedItems.map((item) => (
                <div key={item.key} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-bre-ink truncate">{item.name}</p>
                    <p className="text-[11px] text-bre-muted">
                      {item.variantLabel ? `${item.variantLabel} • ` : ""}Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-bold text-bre-ink tabular-nums shrink-0">
                    {formatBDT(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="space-y-1 text-xs pt-2 border-t border-bre-border">
              <div className="flex justify-between">
                <span className="text-bre-muted">Subtotal</span>
                <span className="font-semibold tabular-nums">{formatBDT(selectedSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount ({appliedCoupon})</span>
                  <span className="tabular-nums">-{formatBDT(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-bre-muted">Delivery Fee</span>
                <span className="font-semibold tabular-nums">
                  {deliveryFee === 0 ? "FREE" : formatBDT(deliveryFee)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <form
        id="bre-checkout-form"
        onSubmit={handlePlaceOrder}
        className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start"
      >
        <div className="lg:col-span-7 min-w-0 space-y-5 sm:space-y-6">
          {/* Shipping Info */}
          <div className="bg-white border border-bre-border rounded-2xl p-4 sm:p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-bre-ink">1. Customer & Delivery Details</h2>

            <div className="grid sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-semibold text-bre-ink mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Recipient full name"
                  className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-bre-ink mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-semibold text-bre-ink mb-1">Delivery Zone *</label>
                <select
                  value={deliveryZone}
                  onChange={(e) =>
                    setDeliveryZone(e.target.value as "DHAKA_CITY" | "DHAKA_SUBURB" | "OUTSIDE_DHAKA")
                  }
                  className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm bg-white"
                >
                  <option value="DHAKA_CITY">Dhaka City ({formatBDT(settings.deliveryFeeDhaka)})</option>
                  <option value="DHAKA_SUBURB">Dhaka Suburbs ({formatBDT(settings.deliveryFeeSuburb)})</option>
                  <option value="OUTSIDE_DHAKA">Outside Dhaka ({formatBDT(settings.deliveryFeeOutside)})</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-bre-ink mb-1">Division</label>
                <select
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm bg-white"
                >
                  <option>Dhaka</option>
                  <option>Chattogram</option>
                  <option>Rajshahi</option>
                  <option>Khulna</option>
                  <option>Sylhet</option>
                  <option>Rangpur</option>
                  <option>Barishal</option>
                  <option>Mymensingh</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-bre-ink mb-1">Area / Thana *</label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Mirpur 12"
                  className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label className="block text-xs font-semibold text-bre-ink mb-1">District</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-bre-ink mb-1">Email (for receipt)</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="optional@example.com"
                  className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-bre-ink mb-1">Street Address *</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, Road, Block, Flat number"
                className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-bre-ink mb-1">Delivery / Installation Note</label>
              <input
                type="text"
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                placeholder="e.g. Call before arriving, need AC installation support"
                className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
              />
            </div>
          </div>

          {/* Payment Methods */}
          <div className="bg-white border border-bre-border rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base text-bre-ink">2. Payment Method</h2>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                <Lock className="w-3.5 h-3.5 shrink-0" /> SSLCommerz / Bank Verified
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {settings.enableVisa && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("VISA")}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    paymentMethod === "VISA"
                      ? "border-bre-blue bg-blue-50/50 ring-1 ring-bre-blue"
                      : "border-bre-border hover:bg-bre-surface"
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-bre-blue mb-1.5" />
                  <p className="text-xs font-bold text-bre-ink">VISA Card</p>
                  <p className="text-[11px] text-bre-muted leading-tight mt-0.5">Debit / Credit / EMI</p>
                </button>
              )}

              {settings.enableMastercard && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("MASTERCARD")}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    paymentMethod === "MASTERCARD"
                      ? "border-bre-blue bg-blue-50/50 ring-1 ring-bre-blue"
                      : "border-bre-border hover:bg-bre-surface"
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-bre-red mb-1.5" />
                  <p className="text-xs font-bold text-bre-ink">MasterCard</p>
                  <p className="text-[11px] text-bre-muted leading-tight mt-0.5">Local & Intl Cards</p>
                </button>
              )}

              {settings.enableBanglaQr && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("BANGLA_QR")}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    paymentMethod === "BANGLA_QR"
                      ? "border-bre-blue bg-blue-50/50 ring-1 ring-bre-blue"
                      : "border-bre-border hover:bg-bre-surface"
                  }`}
                >
                  <QrCode className="w-5 h-5 text-bre-blue mb-1.5" />
                  <p className="text-xs font-bold text-bre-ink">Bangla QR</p>
                  <p className="text-[11px] text-bre-muted leading-tight mt-0.5">0% Fee • Any Bank/MFS</p>
                </button>
              )}

              {settings.enableCod && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("COD")}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    paymentMethod === "COD"
                      ? "border-bre-blue bg-blue-50/50 ring-1 ring-bre-blue"
                      : "border-bre-border hover:bg-bre-surface"
                  }`}
                >
                  <Banknote className="w-5 h-5 text-emerald-700 mb-1.5" />
                  <p className="text-xs font-bold text-bre-ink">Cash on Delivery</p>
                  <p className="text-[11px] text-bre-muted leading-tight mt-0.5">
                    {hasUsedItems ? `${minPct}–${maxPct}% advance req.` : "Pay at doorstep"}
                  </p>
                </button>
              )}
            </div>

            {(paymentMethod === "BANGLA_QR" || (isPartialCod && advanceMethod === "BANGLA_QR")) && (
              <div className="p-3.5 sm:p-4 rounded-xl bg-bre-surface border border-bre-border grid sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 flex justify-center">
                  <img
                    src={settings.banglaQrImageUrl || "/images/bangla-qr-sample.svg"}
                    alt="BRE Bangla QR"
                    className="w-40 sm:w-48 max-w-full h-auto rounded-lg border border-bre-border bg-white p-1"
                  />
                </div>
                <div className="sm:col-span-7 min-w-0 space-y-3">
                  <div>
                    <p className="text-xs font-bold text-bre-blue break-words">
                      {settings.banglaQrAccountLabel}
                    </p>
                    <p className="text-xs text-bre-muted mt-1 leading-relaxed">
                      Scan with Pubali Bank, Citytouch, EBL Skybanking, bKash, or Nagad and pay exactly{" "}
                      <span className="font-bold text-bre-ink tabular-nums">
                        {formatBDT(isPartialCod ? advanceDepositAmount : totalAmount)}
                      </span>
                      {isPartialCod && " (partial advance deposit)"}.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-bre-ink mb-1">
                      Transaction ID (TrxID) *
                    </label>
                    <input
                      type="text"
                      required
                      value={qrTrxId}
                      onChange={(e) => setQrTrxId(e.target.value)}
                      placeholder="e.g. BQR9482710"
                      className="w-full h-10 sm:h-9 px-3 rounded-lg bg-white border border-bre-border text-base sm:text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-bre-ink mb-1">
                      Sender Bank / App & Last 4 Digits
                    </label>
                    <input
                      type="text"
                      value={qrSenderNote}
                      onChange={(e) => setQrSenderNote(e.target.value)}
                      placeholder="e.g. Pubali PI Banking • 4421"
                      className="w-full h-10 sm:h-9 px-3 rounded-lg bg-white border border-bre-border text-base sm:text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === "COD" && !hasUsedItems && (
              <div className="p-3.5 sm:p-4 rounded-xl bg-bre-surface border border-bre-border flex items-start gap-3 text-xs">
                <Banknote className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <p className="font-bold text-bre-ink">Cash on Delivery (Pay at Doorstep)</p>
                  <p className="text-bre-muted leading-relaxed">
                    Pay{" "}
                    <span className="font-bold text-bre-ink tabular-nums">{formatBDT(totalAmount)}</span>{" "}
                    in cash upon delivery after inspecting your appliance and official warranty seal.
                  </p>
                </div>
              </div>
            )}

            {isPartialCod && (
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-4 text-xs">
                <div className="flex items-start gap-2.5">
                  <Banknote className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-bre-ink">
                      Second-Hand Cash on Delivery — {minPct}% to {maxPct}% Advance Required
                    </p>
                    <p className="text-bre-muted leading-relaxed mt-0.5">
                      To dispatch second-hand items for Cash on Delivery, pay a partial advance ({minPct}%–{maxPct}% of the used item price) now and pay the remaining{" "}
                      <span className="font-bold text-bre-ink tabular-nums">
                        {formatBDT(dueOnDeliveryAmount)}
                      </span>{" "}
                      in cash to the delivery rider.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-bre-ink">Choose Advance Percentage ({clampedPct}%)</label>
                    <span className="font-bold text-bre-red tabular-nums">
                      Pay Today: {formatBDT(advanceDepositAmount)}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[10, 20, 30, 50]
                      .filter((pct) => pct >= minPct && pct <= maxPct)
                      .map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setAdvancePercent(pct)}
                          className={`h-9 rounded-lg border font-bold tabular-nums ${
                            clampedPct === pct
                              ? "border-bre-blue bg-bre-blue text-white"
                              : "border-bre-border bg-white text-bre-ink hover:bg-bre-surface"
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                  </div>
                  <input
                    type="range"
                    min={minPct}
                    max={maxPct}
                    step={5}
                    value={clampedPct}
                    onChange={(e) => setAdvancePercent(Number(e.target.value))}
                    className="w-full accent-bre-red"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="font-semibold text-bre-ink">Pay Advance Deposit Via:</p>
                  <div className="grid grid-cols-3 gap-2">
                    {settings.enableVisa && (
                      <button
                        type="button"
                        onClick={() => setAdvanceMethod("VISA")}
                        className={`h-9 rounded-lg border font-semibold ${
                          advanceMethod === "VISA"
                            ? "border-bre-blue bg-white text-bre-blue ring-1 ring-bre-blue"
                            : "border-bre-border bg-white text-bre-ink"
                        }`}
                      >
                        VISA Card
                      </button>
                    )}
                    {settings.enableMastercard && (
                      <button
                        type="button"
                        onClick={() => setAdvanceMethod("MASTERCARD")}
                        className={`h-9 rounded-lg border font-semibold ${
                          advanceMethod === "MASTERCARD"
                            ? "border-bre-blue bg-white text-bre-blue ring-1 ring-bre-blue"
                            : "border-bre-border bg-white text-bre-ink"
                        }`}
                      >
                        MasterCard
                      </button>
                    )}
                    {settings.enableBanglaQr && (
                      <button
                        type="button"
                        onClick={() => setAdvanceMethod("BANGLA_QR")}
                        className={`h-9 rounded-lg border font-semibold ${
                          advanceMethod === "BANGLA_QR"
                            ? "border-bre-blue bg-white text-bre-blue ring-1 ring-bre-blue"
                            : "border-bre-border bg-white text-bre-ink"
                        }`}
                      >
                        Bangla QR
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 min-w-0 bg-bre-surface border border-bre-border rounded-2xl p-4 sm:p-5 space-y-4 lg:sticky lg:top-20">
          <h2 className="font-display font-bold text-base text-bre-ink">
            Order Summary ({selectedItems.length} item{selectedItems.length === 1 ? "" : "s"})
          </h2>

          <div className="divide-y divide-bre-border max-h-64 overflow-y-auto">
            {selectedItems.map((item) => (
              <div key={item.key} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-11 h-11 rounded bg-white border border-bre-border p-1 object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-bre-ink truncate">{item.name}</p>
                    <p className="text-[11px] text-bre-muted">
                      {item.variantLabel ? `${item.variantLabel} • ` : ""}Qty {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-bre-ink tabular-nums shrink-0">
                  {formatBDT(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div className="pt-2 border-t border-bre-border space-y-2">
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Tag className="w-3.5 h-3.5 text-bre-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (try BRE10)"
                  className="w-full h-10 sm:h-9 pl-8 pr-3 rounded-lg bg-white border border-bre-border text-base sm:text-xs uppercase"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="h-10 sm:h-9 px-3.5 rounded-lg border border-bre-border bg-white text-xs font-semibold hover:border-bre-blue shrink-0"
              >
                Apply
              </button>
            </div>
            {couponMsg && <p className="text-[11px] font-medium text-bre-blue">{couponMsg}</p>}
          </div>

          <div className="space-y-2 pt-2 border-t border-bre-border text-xs">
            <div className="flex justify-between">
              <span className="text-bre-muted">Subtotal</span>
              <span className="font-semibold tabular-nums">{formatBDT(selectedSubtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Discount ({appliedCoupon})</span>
                <span className="tabular-nums">-{formatBDT(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-bre-muted">Delivery Fee</span>
              <span className="font-semibold tabular-nums">
                {deliveryFee === 0 ? "FREE" : formatBDT(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between text-base pt-2 border-t border-bre-border">
              <span className="font-display font-bold text-bre-ink">Total Payable</span>
              <span className="font-display font-extrabold text-xl text-bre-red tabular-nums">
                {formatBDT(totalAmount)}
              </span>
            </div>
            {isPartialCod && (
              <div className="pt-2 border-t border-bre-border space-y-1 text-xs">
                <div className="flex justify-between text-bre-blue font-bold">
                  <span>Advance Deposit Today ({clampedPct}%)</span>
                  <span className="tabular-nums">{formatBDT(advanceDepositAmount)}</span>
                </div>
                <div className="flex justify-between text-bre-muted font-semibold">
                  <span>Cash Due on Delivery</span>
                  <span className="tabular-nums">{formatBDT(dueOnDeliveryAmount)}</span>
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-xs font-semibold text-bre-red">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-sm font-semibold disabled:opacity-60"
          >
            {ctaLabel}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-bre-muted text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>Official Brand Warranty Slip included with delivery</span>
          </p>
        </div>
      </form>

      {/* Mobile Sticky Bottom Checkout Action Bar */}
      <div className="lg:hidden fixed bottom-14 left-0 right-0 z-30 bg-white border-t border-bre-border px-3 py-2.5 shadow-lg">
        {error && <p className="text-[11px] font-semibold text-bre-red mb-1.5 truncate">{error}</p>}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-bre-muted uppercase tracking-wide">
              {isPartialCod ? `${clampedPct}% Advance Today` : `${paymentMethod.replace("_", " ")} • Total`}
            </p>
            <p className="font-display font-extrabold text-lg text-bre-red tabular-nums leading-tight">
              {formatBDT(isPartialCod ? advanceDepositAmount : totalAmount)}
            </p>
          </div>
          <button
            type="submit"
            form="bre-checkout-form"
            disabled={busy}
            className="h-11 px-5 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-xs sm:text-sm font-semibold shrink-0 disabled:opacity-60"
          >
            {busy
              ? "Processing..."
              : isPartialCod
              ? `Pay Advance`
              : paymentMethod === "VISA" || paymentMethod === "MASTERCARD"
              ? `Pay ${paymentMethod}`
              : "Confirm Order"}
          </button>
        </div>
      </div>
    </div>
  );
}
