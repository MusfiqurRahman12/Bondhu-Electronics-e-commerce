import React from "react";
import { MapPin, ShieldCheck, Truck, Wrench } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { StoreShell } from "@/components/store/StoreShell";
import { YouTubeVideoCard } from "@/components/store/YouTubeVideoCard";
import { ServiceBookingClient } from "@/components/store/ServiceBookingClient";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const [settings, videos] = await Promise.all([
    getStoreSettings(),
    prisma.serviceVideo.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  return (
    <StoreShell>
      <div className="bg-bre-surface border-b border-bre-border py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <span className="inline-flex items-center px-2.5 py-1 rounded bg-bre-blue text-white text-[11px] font-bold uppercase tracking-wider">
            BRE Servicing Center • Mirpur, Dhaka
          </span>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-bre-ink">
            Home Repairing & Mirpur Appliance Pickup Service
          </h1>
          <p className="text-sm text-bre-muted max-w-2xl leading-relaxed">
            Certified servicing for Air Conditioners, Refrigerators, Deep Freezers, Smart TVs, Washing Machines, and Microwaves. Choose doorstep home repair or free pickup & return anywhere in Mirpur.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Booking Grid */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <ServiceBookingClient
              mirpurAreas={settings.mirpurAreas}
              phonePrimary={settings.phonePrimary}
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-bre-border rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-bre-ink flex items-center gap-2">
                <Truck className="w-4 h-4 text-bre-blue" />
                <span>Mirpur Free Home Pickup Areas</span>
              </h3>
              <p className="text-xs text-bre-muted">
                Our pickup van collects heavy appliances safely from your home in Mirpur, repairs them at our Pallabi service lab, and delivers them back tested:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {settings.mirpurAreas.map((area) => (
                  <span
                    key={area}
                    className="px-2.5 py-1 rounded-md bg-bre-surface border border-bre-border text-xs font-medium text-bre-ink"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-white border border-bre-border rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-bre-ink flex items-center gap-2">
                <Wrench className="w-4 h-4 text-bre-red" />
                <span>Transparent Service Rates</span>
              </h3>
              <div className="divide-y divide-bre-border text-xs">
                <div className="py-2 flex justify-between">
                  <span className="text-bre-muted">Home Inspection / Diagnosis (Mirpur)</span>
                  <span className="font-bold text-bre-ink tabular-nums">৳300 – ৳500</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-bre-muted">AC Master Jet Wash (Indoor + Outdoor)</span>
                  <span className="font-bold text-bre-ink tabular-nums">৳1,200</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-bre-muted">AC Split Installation (Standard)</span>
                  <span className="font-bold text-bre-ink tabular-nums">৳2,000</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-bre-muted">Mirpur Doorstep Pickup & Return</span>
                  <span className="font-bold text-emerald-700">FREE</span>
                </div>
              </div>
              <div className="pt-1 flex items-center gap-2 text-[11px] text-emerald-700 font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>30-Day Service Workmanship Warranty on all repairs</span>
              </div>
            </div>

            <div className="bg-bre-surface border border-bre-border rounded-2xl p-5 space-y-2 text-xs">
              <p className="font-bold text-bre-ink flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-bre-red" />
                <span>Service Center Address</span>
              </p>
              <p className="text-bre-muted leading-relaxed">{settings.address}</p>
            </div>
          </div>
        </div>

        {/* Dynamic Repair & Pickup Video Gallery */}
        {videos.length > 0 && (
          <section className="pt-6 border-t border-bre-border space-y-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-bre-red">
                Watch Our Technicians
              </span>
              <h2 className="font-display font-bold text-xl text-bre-ink">
                Repair & Servicing Video Demonstrations
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {videos.map((v) => (
                <YouTubeVideoCard
                  key={v.id}
                  title={v.title}
                  subtitle={v.subtitle}
                  youtubeId={v.youtubeId}
                  posterImageUrl={v.posterImageUrl}
                  categoryLabel={v.category}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </StoreShell>
  );
}
