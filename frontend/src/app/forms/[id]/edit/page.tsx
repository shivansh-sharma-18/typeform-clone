import { Suspense } from "react";
import { EditFormView } from "@/components/builder/edit-form-view";

async function EditFormLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditFormView formId={id} />;
}

export default function EditFormPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-secondary">
          Loading form builder...
        </div>
      }
    >
      <EditFormLoader params={params} />
    </Suspense>
  );
}
