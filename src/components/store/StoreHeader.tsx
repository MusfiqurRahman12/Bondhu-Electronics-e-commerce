"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User,
  Wrench,
  Home,
  LayoutGrid,
  Truck,
  ShieldCheck,
  X,
  Phone,
  Repeat,
} from "lucide-react";
import { useCart } from "@/components/CartContext";
import { formatBDT } from "@/lib/format";

interface SearchHit {
  id: string;
  name: string;
  slug: string;
  price: number;
  brand: { name: string };
  images: Array<{ url: string }>;
}

interface StoreHeaderProps {
  phonePrimary?: string;
  shortName?: string;
  userRole?: string | null;
}

export function StoreHeader({
  phonePrimary = "01916-154051",
  shortName = "Bondhu Electronics",
  userRole = null,
}: StoreHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { totalCount, openDrawer } = useCart();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as { products?: SearchHit[] };
        setResults((data.products || []).slice(0, 6));
        setSearchOpen(true);
      } catch {
        // ignore search error
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    setMobileSearchOpen(false);
    router.push(`/products?q=${encodeURIComponent(query.trim())}`);
  };

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/products", label: "All Products" },
    { href: "/second-hand", label: "Second-Hand" },
    { href: "/services", label: "Repair & Pickup" },
    { href: "/orders/track", label: "Track Order" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Top utility strip (Desktop) */}
      <div className="hidden md:block bg-bre-blue text-white text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-white/90">
              <Truck className="w-3.5 h-3.5" />
              Free Home Pickup in Mirpur • Same-Day Dhaka Delivery
            </span>
          </div>
          <div className="flex items-center gap-5">
            <a href={`tel:${phonePrimary.replace(/[^0-9]/g, "")}`} className="inline-flex items-center gap-1 hover:underline">
              <Phone className="w-3 h-3" />
              Hotline: {phonePrimary}
            </a>
            <Link href="/orders/track" className="hover:underline">
              Track Order / Repair
            </Link>
            {(userRole === "ADMIN" || userRole === "MANAGER") && (
              <Link href="/admin" className="font-semibold text-amber-200 hover:text-white">
                {userRole === "ADMIN" ? "Admin Console" : "Manager Console"}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-bre-border">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3">
          {/* Brand Logo — strictly Page 1 BRE mark */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/images/bre-logo.png"
              alt="Bondhu Refrigeration & Electronics"
              className="h-9 md:h-10 w-auto object-contain"
            />
            <div className="hidden sm:flex flex-col leading-tight">
              <span className="font-display font-bold text-sm md:text-base text-bre-ink tracking-tight">
                {shortName}
              </span>
              <span className="text-[11px] text-bre-muted font-medium">Mirpur • Sales & Service</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors ${
                  isActive(link.href)
                    ? "text-bre-red font-semibold"
                    : "text-bre-ink/80 hover:text-bre-blue"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Desktop Live Search */}
          <div ref={searchBoxRef} className="hidden md:block relative flex-1 max-w-sm">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-bre-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => results.length > 0 && setSearchOpen(true)}
                placeholder="Search AC, Fridge, Smart TV, Gree..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-bre-surface border border-bre-border text-sm focus:outline-none focus:border-bre-blue focus:bg-white transition-colors"
              />
            </form>
            {searchOpen && results.length > 0 && (
              <div className="absolute left-0 right-0 top-11 bg-white border border-bre-border rounded-xl shadow-lg overflow-hidden z-50">
                {results.map((hit) => (
                  <Link
                    key={hit.id}
                    href={`/products/${hit.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 hover:bg-bre-surface border-b border-bre-border last:border-0"
                  >
                    <img
                      src={hit.images[0]?.url || "/images/products/ac-gree.svg"}
                      alt={hit.name}
                      className="w-10 h-10 object-contain rounded bg-bre-surface p-1 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-bre-ink truncate">{hit.name}</p>
                      <p className="text-[11px] text-bre-muted">{hit.brand.name}</p>
                    </div>
                    <span className="text-xs font-bold text-bre-blue tabular-nums">{formatBDT(hit.price)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Search products"
              className="md:hidden p-2 rounded-lg text-bre-ink hover:bg-bre-surface"
            >
              {mobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>

            <Link
              href={userRole === "ADMIN" || userRole === "MANAGER" ? "/admin" : "/account"}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-bre-border text-xs font-semibold text-bre-ink hover:bg-bre-surface transition-colors"
            >
              {userRole === "ADMIN" || userRole === "MANAGER" ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-bre-blue" />
                  <span>{userRole === "ADMIN" ? "Admin" : "Manager"}</span>
                </>
              ) : (
                <>
                  <User className="w-4 h-4" />
                  <span>Account</span>
                </>
              )}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bre-ink text-white text-xs font-semibold hover:bg-bre-blue transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-bre-red text-white text-[11px] font-bold tabular-nums">
                {totalCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile expandable search bar */}
        {mobileSearchOpen && (
          <div className="md:hidden border-t border-bre-border bg-white px-3 py-2.5">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-bre-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search AC, Fridge, TV, Washing Machine..."
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-bre-surface border border-bre-border text-sm focus:outline-none focus:border-bre-blue"
              />
            </form>
            {results.length > 0 && (
              <div className="mt-2 border border-bre-border rounded-lg divide-y divide-bre-border max-h-64 overflow-y-auto">
                {results.map((hit) => (
                  <Link
                    key={hit.id}
                    href={`/products/${hit.slug}`}
                    onClick={() => setMobileSearchOpen(false)}
                    className="flex items-center gap-2.5 p-2 hover:bg-bre-surface"
                  >
                    <img
                      src={hit.images[0]?.url || "/images/products/ac-gree.svg"}
                      alt={hit.name}
                      className="w-9 h-9 object-contain bg-bre-surface rounded p-1"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">{hit.name}</p>
                      <p className="text-[11px] text-bre-muted">{hit.brand.name}</p>
                    </div>
                    <span className="text-xs font-bold text-bre-blue tabular-nums">{formatBDT(hit.price)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Mobile Native App Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-bre-border px-1 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-6 h-14 items-center">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              pathname === "/" ? "text-bre-red font-semibold" : "text-bre-muted"
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </Link>
          <Link
            href="/products"
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              pathname.startsWith("/products") ? "text-bre-red font-semibold" : "text-bre-muted"
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Shop</span>
          </Link>
          <Link
            href="/second-hand"
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              pathname.startsWith("/second-hand") ? "text-bre-red font-semibold" : "text-bre-muted"
            }`}
          >
            <Repeat className="w-4 h-4" />
            <span>Used</span>
          </Link>
          <Link
            href="/services"
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              pathname.startsWith("/services") ? "text-bre-red font-semibold" : "text-bre-muted"
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Repair</span>
          </Link>
          <button
            type="button"
            onClick={openDrawer}
            className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-bre-muted"
          >
            <div className="relative">
              <ShoppingBag className="w-4 h-4" />
              {totalCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[15px] h-3.5 px-1 rounded-full bg-bre-red text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {totalCount}
                </span>
              )}
            </div>
            <span>Cart</span>
          </button>
          <Link
            href={userRole === "ADMIN" || userRole === "MANAGER" ? "/admin" : "/account"}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              pathname.startsWith("/account") || pathname.startsWith("/admin")
                ? "text-bre-red font-semibold"
                : "text-bre-muted"
            }`}
          >
            <User className="w-4 h-4" />
            <span>{userRole === "ADMIN" || userRole === "MANAGER" ? "Console" : "Account"}</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
