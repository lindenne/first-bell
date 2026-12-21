"use client";

import { LogOut } from "lucide-react";
import { useTransition } from "react";
import { Button, MenuButton } from "@/components/foundations";
import { signOutAction } from "@/features/auth/actions";
import { useLocale } from "@/lib/i18n/context";
import { disableBrowserPush } from "@/lib/push-client";

interface SignOutButtonProps {
  compact?: boolean;
  isMenuItem?: boolean;
  variant?: "ghost" | "secondary";
  className?: string;
}

export function SignOutButton({
  compact = false,
  isMenuItem = false,
  variant = "ghost",
  className,
}: SignOutButtonProps) {
  const { dictionary } = useLocale();
  const [isPending, startTransition] = useTransition();

  function handleSignOut() {
    startTransition(async () => {
      try {
        // Detach this browser push endpoint so the next account on this device never gets stale alerts.
        await disableBrowserPush();
      } catch {
        // Proceed with sign out even if browser push cleanup fails.
      }

      await signOutAction();
    });
  }

  if (isMenuItem) {
    return (
      <MenuButton disabled={isPending} onClick={handleSignOut}>
        {dictionary.common.signOut}
      </MenuButton>
    );
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={compact ? "sm" : "md"}
      disabled={isPending}
      onClick={handleSignOut}
      className={className}
    >
      {compact ? <LogOut className="h-3.5 w-3.5" /> : null}
      <span className={compact ? "hidden sm:inline" : undefined}>
        {dictionary.common.signOut}
      </span>
    </Button>
  );
}
