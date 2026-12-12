import React from "react";
import Link from "next/link";
import { MapPin, Phone, Mail, ShieldCheck, Wrench } from "lucide-react";
import type { StoreSettings } from "@/lib/settings";

export function StoreFooter({ settings }: { settings: StoreSettings }) {
  return (
    <footer className="bg-bre-ink text-gray-300 border-t border-gray-800 pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2.5 bg-white rounded-lg px-2.5 py-1.5">
            <img
              src="/images/bre-logo.png"
              alt={settings.storeName}
              className="h-8 w-auto object-contain"
            />
          </div>
          <h3 className="font-display font-bold text-white text-base">{settings.storeName}</h3>
          <p className="text-xs text-gray-400 leading-relaxed">
            Authorized sales, genuine brand warranties, home repairing & free Mirpur appliance pickup service.
          </p>
        </div>

        <div className="space-y-2.5 text-xs">
          <h4 className="font-display font-bold text-white uppercase tracking-wider text-xs">
            Showroom & Service Center
          </h4>
          <p className="flex items-start gap-2 text-gray-400 leading-relaxed">
            <MapPin className="w-4 h-4 text-bre-red shrink-0 mt-0.5" />
            <span>{settings.address}</span>
          </p>
          <p className="flex items-center gap-2 text-gray-300">
            <Phone className="w-4 h-4 text-bre-red shrink-0" />
            <span>
              {settings.phonePrimary} / {settings.phoneSecondary}
            </span>
          </p>
          <p className="flex items-center gap-2 text-gray-400">
            <Mail className="w-4 h-4 text-bre-red shrink-0" />
            <span>{settings.email}</span>
          </p>
        </div>

        <div className="space-y-2 text-xs">
          <h4 className="font-display font-bold text-white uppercase tracking-wider text-xs">
            Customer Links
          </h4>
          <ul className="space-y-1.5 text-gray-400">
            <li>
              <Link href="/products" className="hover:text-white">
                All Electronics & Appliances
              </Link>
            </li>
            <li>
              <Link href="/second-hand" className="hover:text-white">
                Second-Hand Electronics Market
              </Link>
            </li>
            <li>
              <Link href="/second-hand/sell" className="hover:text-white">
                Sell Your Used Product
              </Link>
            </li>
            <li>
              <Link href="/services" className="hover:text-white">
                Home Repair & Mirpur Pickup
              </Link>
            </li>
            <li>
              <Link href="/orders/track" className="hover:text-white">
                Track Product Order & Repair
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-white">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link href="/auth/login" className="hover:text-white">
                Staff / Account Login
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3 text-xs">
          <h4 className="font-display font-bold text-white uppercase tracking-wider text-xs">
            Accepted Payments
          </h4>
          <div className="flex flex-wrap gap-2">
            {settings.enableVisa && (
              <span className="px-2.5 py-1 rounded bg-gray-800 border border-gray-700 text-white font-semibold">
                VISA
              </span>
            )}
            {settings.enableMastercard && (
              <span className="px-2.5 py-1 rounded bg-gray-800 border border-gray-700 text-white font-semibold">
                MasterCard
              </span>
            )}
            {settings.enableBanglaQr && (
              <span className="px-2.5 py-1 rounded bg-bre-blue text-white font-semibold">
                Bangla QR
              </span>
            )}
            {settings.enableCod && (
              <span className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold">
                Cash on Delivery
              </span>
            )}
          </div>
          <div className="pt-1 flex items-center gap-2 text-gray-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>100% Official Brand Warranty</span>
          </div>
          <div className="flex items-center gap-2 text-gray-400">
            <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Mirpur Doorstep Repair & Pickup</span>
          </div>
        </div>
      </div>
      <div className="border-t border-gray-800 py-4 text-center text-[11px] text-gray-500">
        © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
      </div>
    </footer>
  );
}
