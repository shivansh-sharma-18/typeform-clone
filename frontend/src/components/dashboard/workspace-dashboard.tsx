"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { INITIAL_MOCK_FORMS, MOCK_WORKSPACES } from "@/data/mock-forms";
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

const ACCENT_PALETTE = [
  "#262627",
  "#3B82F6",
  "#15803D",
  "#D97706",
  "#7C3AED",
];

export function WorkspaceDashboard() {
  const router = useRouter();

  // Local-only UI state initialized from mock data until backend API is wired.
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace>(
    MOCK_WORKSPACES[0]
  );
  const [forms, setForms] = useState<FormSummary[]>(INITIAL_MOCK_FORMS);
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

  function handleCreateForm(title: string) {
    const now = new Date().toISOString();
    const newForm: FormSummary = {
      id: `frm-${crypto.randomUUID().slice(0, 8)}`,
      title,
      status: "draft",
      responseCount: 0,
      updatedAt: now,
      createdAt: now,
      questionCount: 0,
      accentColor: ACCENT_PALETTE[forms.length % ACCENT_PALETTE.length],
      questions: [],
    };

    setForms((prev) => [newForm, ...prev]);
    setIsCreateOpen(false);
    toast.success(`Created "${title}" (local preview)`);
    router.push(`/forms/${newForm.id}/edit`);
  }

  function handleRenameForm(formId: string, newTitle: string) {
    setForms((prev) =>
      prev.map((item) =>
        item.id === formId
          ? { ...item, title: newTitle, updatedAt: new Date().toISOString() }
          : item
      )
    );
    setFormToRename(null);
    toast.success(`Renamed form to "${newTitle}"`);
  }

  function handleDuplicateForm(form: FormSummary) {
    const now = new Date().toISOString();
    const duplicated: FormSummary = {
      ...form,
      id: `frm-${crypto.randomUUID().slice(0, 8)}`,
      title: `Copy of ${form.title}`,
      status: "draft",
      responseCount: 0,
      shareUrl: undefined,
      createdAt: now,
      updatedAt: now,
      questions: form.questions.map((q) => ({
        ...q,
        options: q.options?.map((opt) => ({ ...opt })),
      })),
    };

    setForms((prev) => [duplicated, ...prev]);
    toast.success(`Duplicated "${form.title}" as a draft`);
  }

  function handleDeleteForm(formId: string) {
    const target = forms.find((item) => item.id === formId);
    setForms((prev) => prev.filter((item) => item.id !== formId));
    setFormToDelete(null);
    if (target) {
      toast.success(`Deleted "${target.title}"`);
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

          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create a new form
          </Button>
        </div>

        {/* Filter & Search bar */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Filter forms by status"
            className="inline-flex w-fit items-center rounded-lg border border-border bg-surface p-0.5"
          >
            {(["all", "published", "draft"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                onClick={() => setStatusFilter(tab)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-[13px] font-medium capitalize transition-colors cursor-pointer",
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

        {/* Form listing */}
        <section
          aria-label="Workspace forms"
          className="mt-4 overflow-visible rounded-xl border border-border bg-surface"
        >
          {filteredForms.length > 0 ? (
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
