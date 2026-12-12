"use client";

import { Toaster } from "sonner";

export function ToastProvider() {
  return (
    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: "var(--tf-surface)",
          color: "var(--tf-text-primary)",
          border: "1px solid var(--tf-border)",
          borderRadius: "8px",
          fontSize: "13px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.14)",
        },
      }}
    />
  );
}
