"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Check, LogOut, User } from "lucide-react";
import { toast } from "sonner";
import { ThemeSwitcher } from "@/components/common/theme-switcher";
import { useAuth } from "@/components/providers/auth-provider";
import { DropdownMenu, type DropdownMenuItem } from "@/components/ui/dropdown-menu";
import type { Workspace } from "@/types/form";

export interface DashboardHeaderProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  onSelectWorkspace: (workspace: Workspace) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DashboardHeader({
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
}: DashboardHeaderProps) {
  const router = useRouter();
  const { user, logout } = useAuth();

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
      toast.info(`Switched to "${ws.name}"`);
    },
  }));

  async function handleLogout() {
    await logout();
    toast.success("Signed out");
    router.replace("/login");
  }

  const profileItems: DropdownMenuItem[] = [
    {
      id: "profile-identity",
      label: user ? `${user.name} (${user.email})` : "Account",
      icon: <User className="h-3.5 w-3.5" />,
      onClick: () => router.push("/account"),
    },
    {
      id: "profile-logout",
      label: "Log out",
      icon: <LogOut className="h-3.5 w-3.5" />,
      variant: "danger",
      dividerBefore: true,
      onClick: () => void handleLogout(),
    },
  ];

  const initials = user ? getInitials(user.name) : "U";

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
              className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-action-fg"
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

        {/* Right: User identity + Theme switcher + Profile menu */}
        <nav
          aria-label="Workspace navigation"
          className="flex items-center gap-2.5 sm:gap-3.5"
        >
          {user && (
            <span className="hidden sm:inline text-xs text-secondary truncate max-w-[180px]">
              {user.email}
            </span>
          )}

          <ThemeSwitcher />

          <DropdownMenu
            align="right"
            ariaLabel="Account menu"
            items={profileItems}
            trigger={
              <button
                type="button"
                aria-label="Open profile menu"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-xs font-semibold text-primary transition-colors hover:bg-hover cursor-pointer"
              >
                {initials}
              </button>
            }
          />
        </nav>
      </div>
    </header>
  );
}
