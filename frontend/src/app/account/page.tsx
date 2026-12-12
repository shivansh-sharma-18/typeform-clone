"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LogOut,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatResponseTimestamp } from "@/lib/results-analytics";

export default function AccountSettingsPage() {
  const router = useRouter();
  const { user, isLoading, changePassword, logout } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await logout();
      toast.success("Signed out");
      router.replace("/login");
    } finally {
      setIsSigningOut(false);
    }
  }

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");
    setSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      setError("New password must be different from your current password.");
      return;
    }

    setIsSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(
        "Password updated. All other active sessions have been signed out."
      );
      toast.success("Password updated");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update password."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-secondary">
        Loading account settings...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-secondary hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to workspace</span>
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary">
            Account settings
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Manage your profile details and account security.
          </p>
        </div>

        {/* Profile Information */}
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-4">
            <User className="h-4 w-4 text-secondary" />
            <h2 className="text-sm font-semibold text-primary">
              Profile information
            </h2>
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-secondary">Full name</dt>
              <dd className="mt-1 text-sm font-medium text-primary">
                {user.name}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-secondary">
                Email address
              </dt>
              <dd className="mt-1 text-sm font-medium text-primary">
                {user.email}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-secondary">
                Member since
              </dt>
              <dd className="mt-1 text-sm text-primary">
                {formatResponseTimestamp(user.createdAt)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex justify-end border-t border-border pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => void handleSignOut()}
              disabled={isSigningOut}
            >
              <LogOut className="h-4 w-4" />
              <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
            </Button>
          </div>
        </section>

        {/* Change Password */}
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-4">
            <KeyRound className="h-4 w-4 text-secondary" />
            <h2 className="text-sm font-semibold text-primary">
              Change password
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <Input
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter your current password"
              required
            />

            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              helperText="Minimum 8 characters."
              required
            />

            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              required
            />

            {error && (
              <p role="alert" className="text-xs font-medium text-error">
                {error}
              </p>
            )}

            {success && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-success/30 bg-success-subtle px-3 py-2 text-xs font-medium text-success"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Updating password..." : "Update password"}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

