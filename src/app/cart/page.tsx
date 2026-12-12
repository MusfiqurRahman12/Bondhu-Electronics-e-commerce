import React from "react";
import { StoreShell } from "@/components/store/StoreShell";
import { CartPageClient } from "@/components/store/CartPageClient";

export const dynamic = "force-dynamic";

export default function CartPage() {
  return (
    <StoreShell>
      <CartPageClient />
    </StoreShell>
  );
}
