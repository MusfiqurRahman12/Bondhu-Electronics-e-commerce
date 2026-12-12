"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";

function LoginFormInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextPath = sp.get("next") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }
      if (nextPath) {
        router.push(nextPath);
      } else if (data.user.role === "ADMIN" || data.user.role === "MANAGER") {
        router.push("/admin");
      } else {
        router.push("/account");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-bre-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-bre-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block">
            <img src="/images/bre-logo.png" alt="BRE" className="h-12 w-auto mx-auto object-contain" />
          </Link>
          <h1 className="font-display font-bold text-xl text-bre-ink">
            Sign in to Bondhu Electronics
          </h1>
          <p className="text-xs text-bre-muted">Customer Account, Manager & Admin Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-bre-ink mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm focus:outline-none focus:border-bre-blue"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-bre-ink mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm focus:outline-none focus:border-bre-blue"
            />
          </div>

          {error && <p className="text-xs font-semibold text-bre-red">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>{busy ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>

        <div className="p-3.5 rounded-xl bg-bre-surface border border-bre-border space-y-2 text-[11px]">
          <p className="font-bold text-bre-ink uppercase tracking-wider">Quick Access Demo Accounts</p>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEmail("admin@brebd.com");
                setPassword("Admin@123");
              }}
              className="px-2 py-1.5 rounded bg-white border border-bre-border font-semibold text-bre-blue hover:border-bre-blue"
            >
              Super Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("manager@brebd.com");
                setPassword("Manager@123");
              }}
              className="px-2 py-1.5 rounded bg-white border border-bre-border font-semibold text-bre-ink hover:border-bre-blue"
            >
              Manager
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("customer@brebd.com");
                setPassword("Customer@123");
              }}
              className="px-2 py-1.5 rounded bg-white border border-bre-border font-semibold text-bre-muted hover:border-bre-blue"
            >
              Customer
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-bre-muted space-y-1">
          <p>
            New customer?{" "}
            <Link href="/auth/register" className="font-semibold text-bre-blue hover:underline">
              Create an account
            </Link>
          </p>
          <p>
            <Link href="/" className="hover:underline">
              ← Return to Storefront
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
