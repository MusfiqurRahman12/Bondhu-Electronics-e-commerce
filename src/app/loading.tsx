import React from "react";
import { BreLoader } from "@/components/store/BreLoader";

export default function Loading() {
  return (
    <div className="min-h-[70vh] w-full flex items-center justify-center bg-white">
      <BreLoader mode="route" />
    </div>
  );
}
