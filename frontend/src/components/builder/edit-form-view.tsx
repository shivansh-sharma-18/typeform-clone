"use client";

import Link from "next/link";
import { ArrowLeft, FileWarning } from "lucide-react";
import { useForms } from "@/components/providers/forms-provider";
import { FormBuilder } from "./form-builder";

export function EditFormView({ formId }: { formId: string }) {
  const { getFormById } = useForms();
  const form = getFormById(formId);

  if (!form) {
    return (
      <div className="min-h-screen bg-background px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-md rounded-xl border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-secondary">
            <FileWarning className="h-5 w-5" />
          </div>

          <h1 className="mt-4 text-lg font-semibold tracking-tight text-primary">
            Form not found
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-secondary">
            No form with ID{" "}
            <code className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs text-primary">
              {formId}
            </code>{" "}
            was found in the current workspace session.
          </p>

          <Link
            href="/"
            className="mt-6 inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-action px-4 text-sm font-medium text-white transition-colors hover:bg-[#3A3A3C]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to workspace
          </Link>
        </div>
      </div>
    );
  }

  return <FormBuilder key={form.id} initialForm={form} />;
}
