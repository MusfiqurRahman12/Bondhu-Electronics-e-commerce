import React from "react";
import { StoreShell } from "@/components/store/StoreShell";
import TrackOrderClient from "@/components/store/TrackOrderClient";

export const dynamic = "force-dynamic";

export default function TrackPage() {
  return (
    <StoreShell>
      <TrackOrderClient />
    </StoreShell>
  );
}
