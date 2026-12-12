"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, FileText, Plus, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { useForms } from "@/components/providers/forms-provider";
import { Button } from "@/components/ui/button";
import { MOCK_WORKSPACES } from "@/data/mock-forms";
import { cn } from "@/lib/utils";
import type { FormStatus, FormSummary, Workspace } from "@/types/form";
import { DashboardHeader } from "./dashboard-header";
import { FormListItem } from "./form-list-item";
import {
  CreateFormModal,
  DeleteFormModal,
  RenameFormModal,
} from "./form-modals";

type StatusFilter = "all" | FormStatus;

export function WorkspaceDashboard() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const {
    forms,
    isLoading,
    error,
    refreshForms,
    createForm,
    renameForm,
    duplicateForm,
    deleteForm,
  } = useForms();

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  const [activeWorkspace, setActiveWorkspace] = useState<Workspace>(
    MOCK_WORKSPACES[0]
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formToRename, setFormToRename] = useState<FormSummary | null>(null);
  const [formToDelete, setFormToDelete] = useState<FormSummary | null>(null);

  const filteredForms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return forms.filter((form) => {
      const matchesStatus =
        statusFilter === "all" || form.status === statusFilter;
      const matchesQuery =
        !query || form.title.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [forms, searchQuery, statusFilter]);

  function handleOpenForm(form: FormSummary) {
    router.push(`/forms/${form.id}/edit`);
  }

  async function handleCreateForm(title: string) {
    try {
      const newForm = await createForm(title);
      setIsCreateOpen(false);
      toast.success(`Created "${title}"`);
      router.push(`/forms/${newForm.id}/edit`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create form."
      );
    }
  }

  async function handleRenameForm(formId: string, newTitle: string) {
    try {
      await renameForm(formId, newTitle);
      setFormToRename(null);
      toast.success(`Renamed form to "${newTitle}"`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to rename form."
      );
    }
  }

  async function handleDuplicateForm(form: FormSummary) {
    try {
      await duplicateForm(form.id);
      toast.success(`Duplicated "${form.title}" as a draft`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to duplicate form."
      );
    }
  }

  async function handleDeleteForm(formId: string) {
    const target = forms.find((item) => item.id === formId);
    try {
      await deleteForm(formId);
      setFormToDelete(null);
      if (target) {
        toast.success(`Deleted "${target.title}"`);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete form."
      );
    }
  }

  async function handleCopyLink(form: FormSummary) {
    if (!form.shareUrl) {
      toast.error("Publish this form first to generate a shareable link.");
      return;
    }

    try {
      await navigator.clipboard.writeText(form.shareUrl);
      toast.success("Form link copied to clipboard");
    } catch {
      toast.error("Unable to access clipboard in this browser.");
    }
  }

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-secondary">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <DashboardHeader
        workspaces={MOCK_WORKSPACES}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={setActiveWorkspace}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Workspace title row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-primary">
              {activeWorkspace.name}
            </h1>
            <p className="mt-1 text-sm text-secondary">
              {forms.length} {forms.length === 1 ? "form" : "forms"} in this
              workspace
            </p>
          </div>

          <Button onClick={() => setIsCreateOpen(true)} className="w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            Create a new form
          </Button>
        </div>

        {/* Filter & Search bar */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Filter forms by status"
            className="inline-flex w-full sm:w-fit items-center rounded-lg border border-border bg-surface p-0.5"
          >
            {(["all", "published", "draft"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                onClick={() => setStatusFilter(tab)}
                className={cn(
                  "flex-1 sm:flex-initial rounded-md px-3 py-1.5 text-[13px] font-medium capitalize transition-colors cursor-pointer",
                  statusFilter === tab
                    ? "bg-hover text-primary"
                    : "text-secondary hover:text-primary"
                )}
              >
                {tab === "all" ? "All" : tab === "published" ? "Published" : "Drafts"}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search forms..."
              aria-label="Search forms"
              className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-[13px] text-primary placeholder:text-secondary/70 transition-colors focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error/30 bg-error-subtle px-4 py-3 text-sm text-error"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refreshForms()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </Button>
          </div>
        )}

        {/* Form listing */}
        <section
          aria-label="Workspace forms"
          className="mt-4 overflow-visible rounded-xl border border-border bg-surface"
        >
          {isLoading ? (
            <div className="divide-y divide-border">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="flex items-center justify-between px-5 py-4 animate-pulse"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="h-8 w-8 rounded-lg bg-hover" />
                    <div className="space-y-1.5">
                      <div className="h-4 w-44 rounded bg-hover" />
                      <div className="h-3 w-20 rounded bg-hover" />
                    </div>
                  </div>
                  <div className="h-5 w-24 rounded-full bg-hover" />
                </div>
              ))}
            </div>
          ) : filteredForms.length > 0 ? (
            <div className="divide-y divide-border">
              {filteredForms.map((form) => (
                <FormListItem
                  key={form.id}
                  form={form}
                  onOpen={handleOpenForm}
                  onRename={setFormToRename}
                  onDuplicate={handleDuplicateForm}
                  onDelete={setFormToDelete}
                  onCopyLink={handleCopyLink}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-secondary">
                <FileText className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-sm font-medium text-primary">
                {searchQuery || statusFilter !== "all"
                  ? "No matching forms"
                  : "No forms yet"}
              </h2>
              <p className="mt-1 max-w-sm text-[13px] text-secondary">
                {searchQuery || statusFilter !== "all"
                  ? "Try clearing your search or switching the status filter."
                  : "Create your first form to start collecting responses."}
              </p>
              {!searchQuery && statusFilter === "all" && (
                <Button
                  className="mt-5"
                  size="sm"
                  onClick={() => setIsCreateOpen(true)}
                >
                  <Plus className="h-4 w-4" />
                  Create a new form
                </Button>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Modals */}
      <CreateFormModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateForm}
      />

      {/* Keyed by form.id so the input resets cleanly when switching forms */}
      <RenameFormModal
        key={formToRename?.id ?? "rename-closed"}
        form={formToRename}
        onClose={() => setFormToRename(null)}
        onRename={handleRenameForm}
      />

      <DeleteFormModal
        form={formToDelete}
        onClose={() => setFormToDelete(null)}
        onConfirm={handleDeleteForm}
      />
    </div>
  );
}
