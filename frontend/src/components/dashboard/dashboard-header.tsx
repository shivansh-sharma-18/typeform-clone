"use client";

import Link from "next/link";
import { ChevronDown, Check, User, HelpCircle } from "lucide-react";
import { DropdownMenu, type DropdownMenuItem } from "@/components/ui/dropdown-menu";
import type { Workspace } from "@/types/form";
import { toast } from "sonner";

export interface DashboardHeaderProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  onSelectWorkspace: (workspace: Workspace) => void;
}

export function DashboardHeader({
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
}: DashboardHeaderProps) {
  const workspaceItems: DropdownMenuItem[] = workspaces.map((ws) => ({
    id: ws.id,
    label: `${ws.name} (${ws.plan})`,
    icon:
      ws.id === activeWorkspace.id ? (
        <Check className="h-3.5 w-3.5 text-primary" />
      ) : (
        <span className="h-3.5 w-3.5" />
      ),
    onClick: () => {
      onSelectWorkspace(ws);
      toast.info(`Switched to "${ws.name}" (local preview)`);
    },
  }));

  const profileItems: DropdownMenuItem[] = [
    {
      id: "profile-account",
      label: "Account settings",
      icon: <User className="h-3.5 w-3.5" />,
      onClick: () => toast.info("Account settings are not connected yet."),
    },
    {
      id: "profile-help",
      label: "Help & documentation",
      icon: <HelpCircle className="h-3.5 w-3.5" />,
      onClick: () => toast.info("Help center placeholder."),
      dividerBefore: true,
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Brand identity + Workspace selector */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 text-primary transition-opacity hover:opacity-80"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-white"
              aria-hidden="true"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="2" y="3" width="12" height="2.4" rx="1.2" fill="currentColor" />
                <rect x="6.8" y="5.4" width="2.4" height="8" rx="1.2" fill="currentColor" />
              </svg>
            </span>
            <span className="text-[15px] font-semibold tracking-tight">
              Typeform
            </span>
          </Link>

          <span className="text-border select-none" aria-hidden="true">
            /
          </span>

          <DropdownMenu
            align="left"
            ariaLabel="Select workspace"
            items={workspaceItems}
            trigger={
              <button
                type="button"
                className="inline-flex max-w-[180px] sm:max-w-none items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-medium text-primary transition-colors hover:bg-hover cursor-pointer"
              >
                <span className="truncate">{activeWorkspace.name}</span>
                <span className="shrink-0 rounded bg-background px-1.5 py-0.5 text-[11px] font-medium text-secondary border border-border">
                  {activeWorkspace.plan}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-secondary" />
              </button>
            }
          />
        </div>

        {/* Right: Navigation + Creator profile placeholder */}
        <nav
          aria-label="Workspace navigation"
          className="flex items-center gap-3 sm:gap-4"
        >
          <span className="hidden sm:inline-flex items-center rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-secondary">
            Local preview
          </span>

          <DropdownMenu
            align="right"
            ariaLabel="Creator profile menu"
            items={profileItems}
            trigger={
              <button
                type="button"
                aria-label="Open profile menu"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-xs font-semibold text-primary transition-colors hover:bg-hover cursor-pointer"
              >
                SC
              </button>
            }
          />
        </nav>
      </div>
    </header>
  );
}
