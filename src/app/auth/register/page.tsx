"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create account");
        return;
      }
      router.push("/account");
      router.refresh();
    } catch {
      setError("Network error while creating account");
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
          <h1 className="font-display font-bold text-xl text-bre-ink">Create Customer Account</h1>
          <p className="text-xs text-bre-muted">Track your orders & official warranties</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-bre-ink mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-bre-ink mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-bre-ink mb-1">Mobile Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-bre-ink mb-1">Password *</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-bre-border text-sm"
            />
          </div>
          {error && <p className="text-xs font-semibold text-bre-red">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-sm font-semibold disabled:opacity-60"
          >
            {busy ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p className="text-center text-xs text-bre-muted">
          Already have an account?{" "}
          <Link href="/auth/login" className="font-semibold text-bre-blue hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
