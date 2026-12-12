"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageSearch, Wrench, Search } from "lucide-react";
import { formatBDT } from "@/lib/format";

interface TrackedOrder {
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  area: string;
  address: string;
  createdAt: string;
  items: Array<{ id: string; productName: string; variantLabel: string | null; quantity: number; lineTotal: number }>;
}

interface TrackedService {
  ticketNumber: string;
  customerName: string;
  serviceMode: string;
  applianceType: string;
  brandName: string;
  status: string;
  estimatedCost: number | null;
  preferredDate: string;
  preferredSlot: string;
  adminNotes: string;
}

function TrackInner() {
  const sp = useSearchParams();
  const [mode, setMode] = useState<"ORDER" | "SERVICE">(sp.get("ticket") ? "SERVICE" : "ORDER");
  const [refId, setRefId] = useState(sp.get("ticket") || sp.get("order") || "");
  const [phone, setPhone] = useState(sp.get("phone") || "");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [service, setService] = useState<TrackedService | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const performLookup = async (targetMode: "ORDER" | "SERVICE", idVal: string, phoneVal: string) => {
    if (!idVal.trim() || !phoneVal.trim()) return;
    setBusy(true);
    setError(null);
    setOrder(null);
    setService(null);
    try {
      const url =
        targetMode === "ORDER"
          ? `/api/orders?orderNumber=${encodeURIComponent(idVal)}&phone=${encodeURIComponent(phoneVal)}`
          : `/api/services?ticket=${encodeURIComponent(idVal)}&phone=${encodeURIComponent(phoneVal)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No matching record found");
        return;
      }
      if (targetMode === "ORDER") setOrder(data.order);
      else setService(data.service);
    } catch {
      setError("Failed to look up record");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const initialTicket = sp.get("ticket");
    const initialOrder = sp.get("order");
    const initialPhone = sp.get("phone");
    if (initialTicket && initialPhone) {
      performLookup("SERVICE", initialTicket, initialPhone);
    } else if (initialOrder && initialPhone) {
      performLookup("ORDER", initialOrder, initialPhone);
    }
  }, [sp]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(mode, refId, phone);
  };

  const orderSteps = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-bre-ink">Track Order or Repair Ticket</h1>
        <p className="text-xs text-bre-muted mt-1">
          Check real-time fulfillment status for appliances or Mirpur repair/pickup tickets.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-bre-surface border border-bre-border">
        <button
          type="button"
          onClick={() => {
            setMode("ORDER");
            setError(null);
          }}
          className={`h-10 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 ${
            mode === "ORDER" ? "bg-white shadow-sm text-bre-blue" : "text-bre-muted"
          }`}
        >
          <PackageSearch className="w-4 h-4" />
          <span>Product Order (BRE-...)</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("SERVICE");
            setError(null);
          }}
          className={`h-10 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 ${
            mode === "SERVICE" ? "bg-white shadow-sm text-bre-blue" : "text-bre-muted"
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Repair Ticket (SRV-...)</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-bre-border rounded-2xl p-5 grid sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5">
          <label className="block text-[11px] font-semibold text-bre-muted mb-1">
            {mode === "ORDER" ? "Order Number" : "Ticket Number"}
          </label>
          <input
            type="text"
            required
            value={refId}
            onChange={(e) => setRefId(e.target.value)}
            placeholder={mode === "ORDER" ? "BRE-2026-1001" : "SRV-2026-1001"}
            className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm font-mono uppercase"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-[11px] font-semibold text-bre-muted mb-1">Phone Number</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01715009988"
            className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
          />
        </div>
        <div className="sm:col-span-3 flex items-end">
          <button
            type="submit"
            disabled={busy}
            className="w-full h-10 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Search className="w-4 h-4" />
            <span>{busy ? "Checking..." : "Track"}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-bre-red">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white border border-bre-border rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bre-border pb-4">
            <div>
              <p className="text-xs text-bre-muted">Order Number</p>
              <p className="font-display font-bold text-lg text-bre-ink">{order.orderNumber}</p>
            </div>
            <div className="text-right">
              <span className="px-2.5 py-1 rounded bg-bre-blue text-white text-xs font-bold">
                {order.orderStatus}
              </span>
              <p className="text-[11px] text-bre-muted mt-1">
                Payment: {order.paymentMethod.replace("_", " ")} ({order.paymentStatus.replace("_", " ")})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5 text-center">
            {orderSteps.map((step, idx) => {
              const currentIdx = orderSteps.indexOf(order.orderStatus);
              const active = idx <= currentIdx;
              return (
                <div key={step} className="space-y-1">
                  <div className={`h-1.5 rounded-full ${active ? "bg-bre-red" : "bg-gray-200"}`} />
                  <p className={`text-[10px] font-semibold ${active ? "text-bre-ink" : "text-bre-muted"}`}>
                    {step}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="divide-y divide-bre-border text-xs">
            {order.items.map((i) => (
              <div key={i.id} className="py-2 flex justify-between">
                <span>
                  {i.productName} {i.variantLabel ? `(${i.variantLabel})` : ""} × {i.quantity}
                </span>
                <span className="font-bold tabular-nums">{formatBDT(i.lineTotal)}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-sm font-bold pt-2 border-t border-bre-border">
            <span>Total</span>
            <span className="text-bre-red tabular-nums">{formatBDT(order.totalAmount)}</span>
          </div>
        </div>
      )}

      {service && (
        <div className="bg-white border border-bre-border rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-bre-border pb-3">
            <div>
              <p className="text-xs text-bre-muted">Repair Ticket</p>
              <p className="font-display font-bold text-lg text-bre-ink">{service.ticketNumber}</p>
            </div>
            <span className="px-3 py-1 rounded bg-bre-blue text-white text-xs font-bold">
              {service.status.replace("_", " ")}
            </span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <p>
              <span className="text-bre-muted">Service Mode: </span>
              <span className="font-semibold">{service.serviceMode.replace("_", " ")}</span>
            </p>
            <p>
              <span className="text-bre-muted">Appliance: </span>
              <span className="font-semibold">
                {service.brandName} {service.applianceType}
              </span>
            </p>
            <p>
              <span className="text-bre-muted">Schedule: </span>
              <span className="font-semibold">
                {service.preferredDate} • {service.preferredSlot}
              </span>
            </p>
            <p>
              <span className="text-bre-muted">Estimated Cost: </span>
              <span className="font-semibold tabular-nums">
                {service.estimatedCost ? formatBDT(service.estimatedCost) : "Pending inspection"}
              </span>
            </p>
          </div>
          {service.adminNotes && (
            <div className="p-3 rounded-lg bg-bre-surface text-xs">
              <span className="font-bold text-bre-blue">Technician Coordinator Note: </span>
              <span>{service.adminNotes}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TrackOrderClient() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading tracker...</div>}>
      <TrackInner />
    </Suspense>
  );
}
