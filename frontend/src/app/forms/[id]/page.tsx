import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

async function FormPlaceholderContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <p className="mt-2 text-sm leading-relaxed text-secondary">
      Navigated to form{" "}
      <code className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs text-primary">
        {id}
      </code>
      . The form builder, respondent flow, and results views are intentionally
      deferred to upcoming modules.
    </p>
  );
}

export default function FormPlaceholderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl rounded-xl border border-border bg-surface p-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-secondary hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to workspace
        </Link>

        <h1 className="mt-6 text-xl font-semibold tracking-tight text-primary">
          Form Editor Placeholder
        </h1>

        <Suspense
          fallback={
            <p className="mt-2 text-sm text-secondary">Loading form...</p>
          }
        >
          <FormPlaceholderContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}
