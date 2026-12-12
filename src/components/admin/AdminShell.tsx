"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  SlidersHorizontal,
  FolderTree,
  Award,
  ShoppingCart,
  Wrench,
  MessageSquare,
  Users,
  Settings,
  ScrollText,
  Menu,
  X,
  ExternalLink,
  LogOut,
  Repeat,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";

export function AdminShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user.role === "ADMIN";
  const p = user.permissions;

  const navItems = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, show: true },
    { href: "/admin/products", label: "Products & Variations", icon: Package, show: isAdmin || p.canManageProducts },
    { href: "/admin/second-hand", label: "Second-Hand Market", icon: Repeat, show: isAdmin || p.canManageSecondHand },
    {
      href: "/admin/sliders",
      label: "Featured Slider & Hero",
      icon: SlidersHorizontal,
      show: isAdmin || p.canManageFeatured || p.canManageSliderTiming,
    },
    { href: "/admin/categories", label: "Categories & Subcats", icon: FolderTree, show: isAdmin || p.canManageCategories },
    { href: "/admin/brands", label: "Brands & Loop", icon: Award, show: isAdmin || p.canManageBrands },
    { href: "/admin/orders", label: "Orders & Bangla QR", icon: ShoppingCart, show: isAdmin || p.canManageOrders },
    {
      href: "/admin/services",
      label: "Repairs, Pickup & Videos",
      icon: Wrench,
      show: isAdmin || p.canManageServices || p.canManageVideos,
    },
    {
      href: "/admin/marketing",
      label: "Reviews & Coupons",
      icon: MessageSquare,
      show: isAdmin || p.canManageReviews || p.canManageCoupons,
    },
    { href: "/admin/managers", label: "Manager Profiles", icon: Users, show: isAdmin, adminOnly: true },
    { href: "/admin/settings", label: "Payments & Settings", icon: Settings, show: isAdmin, adminOnly: true },
    { href: "/admin/audit", label: "Audit Logs", icon: ScrollText, show: isAdmin, adminOnly: true },
  ].filter((item) => item.show);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth/login");
    router.refresh();
  };

  const SidebarBody = (
    <div className="flex flex-col h-full bg-white border-r border-bre-border">
      <div className="p-4 border-b border-bre-border flex items-center justify-between">
        <Link href="/admin" className="flex items-center gap-2.5">
          <img src="/images/bre-logo.png" alt="BRE" className="h-8 w-auto object-contain" />
          <div>
            <p className="font-display font-bold text-xs text-bre-ink leading-tight">BRE Operations</p>
            <span
              className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                isAdmin ? "bg-bre-red text-white" : "bg-bre-blue text-white"
              }`}
            >
              {isAdmin ? "Super Admin" : "Manager"}
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-bre-muted"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                active
                  ? "bg-bre-blue text-white"
                  : "text-bre-ink/80 hover:bg-bre-surface hover:text-bre-ink"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.adminOnly && !active && (
                <span className="text-[9px] uppercase text-bre-red font-bold">Admin</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-bre-border space-y-2">
        <div className="px-2 py-1.5 rounded-lg bg-bre-surface text-[11px]">
          <p className="font-semibold text-bre-ink truncate">{user.name}</p>
          <p className="text-bre-muted truncate">{user.email}</p>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <Link
            href="/"
            className="h-8 rounded-lg border border-bre-border flex items-center justify-center gap-1 text-[11px] font-semibold text-bre-ink hover:bg-bre-surface"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="h-8 rounded-lg border border-bre-border flex items-center justify-center gap-1 text-[11px] font-semibold text-bre-red hover:bg-red-50"
          >
            <LogOut className="w-3 h-3" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bre-surface flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{SidebarBody}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">{SidebarBody}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="h-14 bg-white border-b border-bre-border px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-bre-border"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display font-bold text-sm text-bre-ink">
              Bondhu Electronics Control Center
            </span>
          </div>
          <Link
            href="/"
            className="text-xs font-semibold text-bre-blue hover:underline inline-flex items-center gap-1"
          >
            <span>View Live Store</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
