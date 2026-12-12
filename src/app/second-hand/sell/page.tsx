import React from "react";
import Link from "next/link";
import { ShieldCheck, Camera, Banknote } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { StoreShell } from "@/components/store/StoreShell";
import { SellUsedForm } from "@/components/store/SellUsedForm";

export const dynamic = "force-dynamic";

export default async function SellUsedPage() {
  const [categories, session] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
    getSessionUser(),
  ]);

  return (
    <StoreShell>
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/second-hand" className="text-xs font-semibold text-bre-blue hover:underline">
            ← Back to Second-Hand Market
          </Link>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8">
            <SellUsedForm
              categories={categories}
              defaultName={session?.name || ""}
              defaultPhone={session?.phone || ""}
            />
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="bg-bre-surface border border-bre-border rounded-2xl p-5 space-y-3 text-xs">
              <h3 className="font-display font-bold text-sm text-bre-ink">How Selling Works</h3>
              <div className="flex items-start gap-2.5">
                <Camera className="w-4 h-4 text-bre-blue shrink-0 mt-0.5" />
                <p className="text-bre-muted leading-relaxed">
                  Upload <strong>1 to 3 clear photos</strong> of your appliance plus model number & honest condition notes.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Banknote className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <p className="text-bre-muted leading-relaxed">
                  Set your <strong>asking price</strong> and choose whether it is negotiable. Buyers can call you or order online with a 10%–50% advance deposit.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-bre-red shrink-0 mt-0.5" />
                <p className="text-bre-muted leading-relaxed">
                  Our Mirpur showroom team monitors live inventory, updates stock in real time, and can inspect units at our Pallabi center.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </StoreShell>
  );
}
