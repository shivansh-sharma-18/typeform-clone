"use client";

import { Toaster } from "sonner";

export function ToastProvider() {
  return (
    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#FFFFFF",
          color: "#262627",
          border: "1px solid #E5E5E5",
          borderRadius: "8px",
          fontSize: "13px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.06)",
        },
      }}
    />
  );
}
