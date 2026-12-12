import React from "react";
import { getStoreSettings } from "@/lib/settings";
import { StoreShell } from "@/components/store/StoreShell";
import { CheckoutClient } from "@/components/store/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const settings = await getStoreSettings();
  return (
    <StoreShell>
      <CheckoutClient settings={settings} />
    </StoreShell>
  );
}
