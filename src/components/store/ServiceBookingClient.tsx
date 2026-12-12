"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Wrench, Truck, Building2, CheckCircle2, MapPin, Phone } from "lucide-react";

export function ServiceBookingClient({
  mirpurAreas,
  phonePrimary,
}: {
  mirpurAreas: string[];
  phonePrimary: string;
}) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceMode, setServiceMode] = useState<"HOME_REPAIR" | "MIRPUR_PICKUP" | "SHOWROOM_DROP">("HOME_REPAIR");
  const [applianceType, setApplianceType] = useState("Air Conditioner (AC)");
  const [brandName, setBrandName] = useState("");
  const [modelInfo, setModelInfo] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [mirpurArea, setMirpurArea] = useState(mirpurAreas[0] || "Mirpur 10");
  const [address, setAddress] = useState("");
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [preferredSlot, setPreferredSlot] = useState("Morning (10 AM - 1 PM)");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<{ ticketNumber: string; serviceMode: string; phone: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          serviceMode,
          applianceType,
          brandName,
          modelInfo,
          issueDescription,
          mirpurArea: serviceMode === "MIRPUR_PICKUP" ? mirpurArea : "",
          address,
          preferredDate,
          preferredSlot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit request");
        return;
      }
      setTicket(data.service);
    } catch {
      setError("Network error while booking service.");
    } finally {
      setSubmitting(false);
    }
  };

  if (ticket) {
    return (
      <div className="bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
        <h3 className="font-display font-bold text-xl text-bre-ink">
          Repair Request Confirmed
        </h3>
        <p className="text-sm text-bre-muted max-w-md mx-auto">
          Your service ticket has been registered. Our Mirpur technician coordinator will call you shortly to confirm arrival/pickup.
        </p>
        <div className="inline-block px-5 py-3 rounded-xl bg-bre-surface border border-bre-border">
          <p className="text-[11px] uppercase tracking-wider text-bre-muted font-bold">Ticket Number</p>
          <p className="font-display font-extrabold text-xl text-bre-blue tabular-nums mt-0.5">
            {ticket.ticketNumber}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href={`/orders/track?ticket=${encodeURIComponent(ticket.ticketNumber)}&phone=${encodeURIComponent(ticket.phone)}`}
            className="h-10 px-5 rounded-lg bg-bre-blue text-white text-xs font-semibold inline-flex items-center"
          >
            Track Ticket Status
          </Link>
          <button
            type="button"
            onClick={() => {
              setTicket(null);
              setIssueDescription("");
            }}
            className="h-10 px-5 rounded-lg border border-bre-border text-xs font-semibold"
          >
            Book Another Service
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-bre-border rounded-2xl p-5 sm:p-7 space-y-5">
      <div>
        <h2 className="font-display font-bold text-lg text-bre-ink">
          Book Repair or Mirpur Pickup
        </h2>
        <p className="text-xs text-bre-muted mt-0.5">
          Need urgent help? Call {phonePrimary} or submit this form for same-day scheduling.
        </p>
      </div>

      {/* Service Mode Cards */}
      <div className="grid sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setServiceMode("HOME_REPAIR")}
          className={`p-3.5 rounded-xl border text-left transition-colors ${
            serviceMode === "HOME_REPAIR"
              ? "border-bre-blue bg-blue-50/50 ring-1 ring-bre-blue"
              : "border-bre-border hover:bg-bre-surface"
          }`}
        >
          <Wrench className="w-4 h-4 text-bre-red mb-1.5" />
          <p className="text-xs font-bold text-bre-ink">Home Repairing</p>
          <p className="text-[11px] text-bre-muted mt-0.5">Technician visits your home</p>
        </button>

        <button
          type="button"
          onClick={() => setServiceMode("MIRPUR_PICKUP")}
          className={`p-3.5 rounded-xl border text-left transition-colors ${
            serviceMode === "MIRPUR_PICKUP"
              ? "border-bre-blue bg-blue-50/50 ring-1 ring-bre-blue"
              : "border-bre-border hover:bg-bre-surface"
          }`}
        >
          <Truck className="w-4 h-4 text-bre-blue mb-1.5" />
          <p className="text-xs font-bold text-bre-ink">Mirpur Home Pickup</p>
          <p className="text-[11px] text-bre-muted mt-0.5">Free doorstep pickup & return</p>
        </button>

        <button
          type="button"
          onClick={() => setServiceMode("SHOWROOM_DROP")}
          className={`p-3.5 rounded-xl border text-left transition-colors ${
            serviceMode === "SHOWROOM_DROP"
              ? "border-bre-blue bg-blue-50/50 ring-1 ring-bre-blue"
              : "border-bre-border hover:bg-bre-surface"
          }`}
        >
          <Building2 className="w-4 h-4 text-emerald-700 mb-1.5" />
          <p className="text-xs font-bold text-bre-ink">Showroom Drop-off</p>
          <p className="text-[11px] text-bre-muted mt-0.5">Bring to Pallabi Center</p>
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Full Name *</label>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Your full name"
            className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Mobile Number *</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Appliance Type *</label>
          <select
            value={applianceType}
            onChange={(e) => setApplianceType(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm bg-white"
          >
            <option>Air Conditioner (AC)</option>
            <option>Refrigerator / Fridge</option>
            <option>Deep Freezer</option>
            <option>LED / Smart TV</option>
            <option>Washing Machine</option>
            <option>Microwave Oven</option>
            <option>Voltage Stabilizer / IPS</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Brand</label>
          <input
            type="text"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="e.g. Gree, Walton, Samsung"
            className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Model / Capacity</label>
          <input
            type="text"
            value={modelInfo}
            onChange={(e) => setModelInfo(e.target.value)}
            placeholder="e.g. 1.5 Ton Inverter"
            className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
          />
        </div>
      </div>

      {serviceMode === "MIRPUR_PICKUP" && (
        <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
          <label className="flex items-center gap-1.5 text-xs font-bold text-bre-blue">
            <MapPin className="w-3.5 h-3.5" />
            <span>Select Mirpur Pickup Zone (Free Pickup)</span>
          </label>
          <select
            value={mirpurArea}
            onChange={(e) => setMirpurArea(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-blue-200 bg-white text-sm"
          >
            {mirpurAreas.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-bre-ink mb-1">Full Address *</label>
        <input
          type="text"
          required
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="House, Road, Block, Section (e.g. House 14, Road 5, Block E, Mirpur-12)"
          className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Preferred Date *</label>
          <input
            type="date"
            required
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Preferred Time Slot *</label>
          <select
            value={preferredSlot}
            onChange={(e) => setPreferredSlot(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm bg-white"
          >
            <option>Morning (10 AM - 1 PM)</option>
            <option>Afternoon (2 PM - 5 PM)</option>
            <option>Evening (5 PM - 8 PM)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-bre-ink mb-1">Problem Description *</label>
        <textarea
          required
          rows={3}
          value={issueDescription}
          onChange={(e) => setIssueDescription(e.target.value)}
          placeholder="Describe the issue (e.g. AC not cooling, water leaking, fridge compressor noise)..."
          className="w-full p-3 rounded-lg border border-bre-border text-sm"
        />
      </div>

      {error && <p className="text-xs font-semibold text-bre-red">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="inline-flex items-center gap-1.5 text-xs text-bre-muted">
          <Phone className="w-3.5 h-3.5 text-bre-blue" />
          Direct Hotline: {phonePrimary}
        </span>
        <button
          type="submit"
          disabled={submitting}
          className="h-11 px-6 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-sm font-semibold disabled:opacity-60"
        >
          {submitting ? "Submitting Request..." : "Confirm Service Booking"}
        </button>
      </div>
    </form>
  );
}
