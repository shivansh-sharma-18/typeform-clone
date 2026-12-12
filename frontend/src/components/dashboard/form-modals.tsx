"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import type { FormSummary } from "@/types/form";

export interface CreateFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
}

export function CreateFormModal({
  open,
  onClose,
  onCreate,
}: CreateFormModalProps) {
  const [title, setTitle] = useState("Untitled form");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Please enter a form title.");
      return;
    }
    onCreate(trimmed);
    setTitle("Untitled form");
    setError("");
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a new form"
      description="Start from a blank draft in your local workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Form title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError("");
          }}
          placeholder="e.g. Customer Discovery Survey"
          error={error}
          autoFocus
        />
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Create form</Button>
        </div>
      </form>
    </Modal>
  );
}

export interface RenameFormModalProps {
  form: FormSummary | null;
  onClose: () => void;
  onRename: (formId: string, newTitle: string) => void;
}

export function RenameFormModal({
  form,
  onClose,
  onRename,
}: RenameFormModalProps) {
  const [title, setTitle] = useState(form?.title ?? "");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Form title cannot be empty.");
      return;
    }
    onRename(form.id, trimmed);
  }

  return (
    <Modal
      open={Boolean(form)}
      onClose={onClose}
      title="Rename form"
      description="Update how this form appears in your workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Form title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError("");
          }}
          error={error}
          autoFocus
        />
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save name</Button>
        </div>
      </form>
    </Modal>
  );
}

export interface DeleteFormModalProps {
  form: FormSummary | null;
  onClose: () => void;
  onConfirm: (formId: string) => void;
}

export function DeleteFormModal({
  form,
  onClose,
  onConfirm,
}: DeleteFormModalProps) {
  return (
    <Modal
      open={Boolean(form)}
      onClose={onClose}
      title="Delete form"
      description={
        form
          ? `Are you sure you want to delete "${form.title}"? This removes it from your current local session.`
          : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (form) onConfirm(form.id);
            }}
          >
            Delete form
          </Button>
        </>
      }
    >
      <p className="text-[13px] text-secondary">
        Any responses associated with this preview item will no longer be
        visible in the workspace list.
      </p>
    </Modal>
  );
}
