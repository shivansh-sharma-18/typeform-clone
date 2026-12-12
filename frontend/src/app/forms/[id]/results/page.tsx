import { Suspense } from "react";
import { ResultsView } from "@/components/results/results-view";

async function ResultsLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ResultsView formId={id} />;
}

export default function FormResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-secondary">
          Loading results...
        </div>
      }
    >
      <ResultsLoader params={params} />
    </Suspense>
  );
}
