import { Suspense } from "react";
import { RespondentView } from "@/components/respondent/respondent-view";

async function RespondentLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RespondentView formId={id} />;
}

export default function PublicFormPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-secondary">
          Loading form...
        </div>
      }
    >
      <RespondentLoader params={params} />
    </Suspense>
  );
}
