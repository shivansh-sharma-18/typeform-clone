"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Copy,
  ExternalLink,
  Link2,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  type DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { formatResponseCount, formatUpdatedDate } from "@/lib/utils";
import type { FormSummary } from "@/types/form";

export interface FormListItemProps {
  form: FormSummary;
  onOpen: (form: FormSummary) => void;
  onRename: (form: FormSummary) => void;
  onDuplicate: (form: FormSummary) => void;
  onDelete: (form: FormSummary) => void;
  onCopyLink: (form: FormSummary) => void;
}

export function FormListItem({
  form,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
  onCopyLink,
}: FormListItemProps) {
  const router = useRouter();
  const hasValidLink = form.status === "published" && Boolean(form.shareUrl);

  const menuItems: DropdownMenuItem[] = [
    {
      id: "open",
      label: "Open form",
      icon: <ExternalLink className="h-3.5 w-3.5" />,
      onClick: () => onOpen(form),
    },
    {
      id: "results",
      label: "View results",
      icon: <BarChart3 className="h-3.5 w-3.5" />,
      onClick: () => router.push(`/forms/${form.id}/results`),
    },
    {
      id: "rename",
      label: "Rename",
      icon: <Pencil className="h-3.5 w-3.5" />,
      onClick: () => onRename(form),
    },
    {
      id: "duplicate",
      label: "Duplicate",
      icon: <Copy className="h-3.5 w-3.5" />,
      onClick: () => onDuplicate(form),
    },
    ...(hasValidLink
      ? [
          {
            id: "copy-link",
            label: "Copy link",
            icon: <Link2 className="h-3.5 w-3.5" />,
            onClick: () => onCopyLink(form),
          } satisfies DropdownMenuItem,
        ]
      : []),
    {
      id: "delete",
      label: "Delete",
      icon: <Trash2 className="h-3.5 w-3.5" />,
      variant: "danger",
      dividerBefore: true,
      onClick: () => onDelete(form),
    },
  ];

  return (
    <div className="group flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-hover/50 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      {/* Left: Swatch + Title + Question count */}
      <div className="flex min-w-0 items-center gap-3.5">
        <span
          className="h-8 w-8 shrink-0 rounded-lg border border-black/5"
          style={{ backgroundColor: form.accentColor }}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <Link
            href={`/forms/${form.id}/edit`}
            className="block truncate text-[14px] font-medium text-primary hover:underline underline-offset-4"
          >
            {form.title}
          </Link>
          <p className="mt-0.5 text-xs text-secondary tabular-nums">
            {form.questionCount}{" "}
            {form.questionCount === 1 ? "question" : "questions"}
          </p>
        </div>
      </div>

      {/* Right: Metadata + Actions */}
      <div className="flex items-center justify-between gap-2 sm:flex-nowrap sm:justify-end sm:gap-6 shrink-0">
        <div className="flex min-w-0 items-center gap-3 sm:gap-6">
          <Badge
            variant={
              form.status === "published" && !form.hasUnpublishedChanges
                ? "published"
                : form.status === "published"
                  ? "neutral"
                  : "draft"
            }
          >
            {form.status === "published"
              ? form.hasUnpublishedChanges
                ? "Changes pending"
                : "Published"
              : form.status === "unpublished"
                ? "Unpublished"
                : "Draft"}
          </Badge>

          <Link
            href={`/forms/${form.id}/results`}
            className="whitespace-nowrap shrink-0 text-left sm:min-w-28 sm:text-right hover:underline underline-offset-4"
            title="View form results"
          >
            <span className="text-[13px] text-primary tabular-nums">
              {formatResponseCount(form.responseCount)}
            </span>{" "}
            <span className="text-xs text-secondary">
              {form.responseCount === 1 ? "response" : "responses"}
            </span>
          </Link>

          <div className="hidden w-28 whitespace-nowrap shrink-0 text-right text-xs text-secondary md:block">
            Updated {formatUpdatedDate(form.updatedAt)}
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1">
          {hasValidLink ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onCopyLink(form)}
              aria-label={`Copy link for ${form.title}`}
              title="Copy form link"
              className="h-9 w-9 sm:h-8 sm:w-8"
            >
              <Link2 className="h-4 w-4" />
            </Button>
          ) : (
            <span className="hidden sm:inline-block h-8 w-8" aria-hidden="true" />
          )}

          <DropdownMenu
            align="right"
            ariaLabel={`Actions for ${form.title}`}
            items={menuItems}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                aria-label={`More actions for ${form.title}`}
                className="h-9 w-9 sm:h-8 sm:w-8"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            }
          />
        </div>
      </div>
    </div>
  );
}
