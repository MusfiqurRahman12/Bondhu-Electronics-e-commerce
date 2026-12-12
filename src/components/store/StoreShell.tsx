import React from "react";
import { getSessionUser } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";
import { StoreHeader } from "./StoreHeader";
import { CartDrawer } from "./CartDrawer";
import { QuickViewModal } from "./QuickViewModal";
import { StoreFooter } from "./StoreFooter";

export async function StoreShell({ children }: { children: React.ReactNode }) {
  const [session, settings] = await Promise.all([getSessionUser(), getStoreSettings()]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <StoreHeader
        phonePrimary={settings.phonePrimary}
        shortName={settings.shortName}
        userRole={session?.role ?? null}
      />
      <main className="flex-1 pb-16 md:pb-0">{children}</main>
      <StoreFooter settings={settings} />
      <CartDrawer />
      <QuickViewModal />
    </div>
  );
}
