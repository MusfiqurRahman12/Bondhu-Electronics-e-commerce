"use client";

import React from "react";
import { Printer } from "lucide-react";

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-10 px-4 rounded-lg border border-bre-border bg-white text-xs font-semibold text-bre-ink hover:border-bre-blue inline-flex items-center justify-center gap-2 w-full sm:w-auto"
    >
      <Printer className="w-4 h-4" />
      <span>Print Invoice & Warranty Slip</span>
    </button>
  );
}
