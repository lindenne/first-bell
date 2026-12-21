"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import {
  BrandLink,
  BrandMark,
  Button,
  Card,
  CardTitle,
  FormField,
  FormMessage,
  Input,
  Kicker,
  LocaleToggle,
  Muted,
  PageTitle,
  ThemeToggle,
} from "@/components/foundations";
import { signInAction } from "@/features/auth/actions";
import { useLocale } from "@/lib/i18n/context";
import { useSchoolProfile } from "@/lib/school/context";

export function LoginForm() {
  const { dictionary } = useLocale();
  const schoolProfile = useSchoolProfile();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await signInAction({ username, password });
      if (result && !result.ok) {
        setErrorMessage(result.error ?? "Sign in failed.");
      }
    });
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-border-default bg-canvas">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <BrandLink href="/login" className="min-w-0 gap-2.5">
            <BrandMark />
            <CardTitle
              size="sm"
              className="max-w-44 truncate whitespace-nowrap sm:max-w-64"
            >
              {schoolProfile.schoolName}
            </CardTitle>
          </BrandLink>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LocaleToggle />
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pt-6 pb-20 sm:pb-24">
        <div className="w-full max-w-md space-y-5">
          <div className="space-y-1.5 text-center">
            <Kicker>
              {schoolProfile.tagline ?? dictionary.common.appTagline}
            </Kicker>
            <PageTitle>
              {dictionary.auth.loginTitle.replace(
                dictionary.common.appName,
                schoolProfile.schoolName,
              )}
            </PageTitle>
            <Muted>{dictionary.auth.loginSubtitle}</Muted>
          </div>

          <Card className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField
                id="login-username"
                label={dictionary.auth.usernameLabel}
              >
                <Input
                  id="login-username"
                  name="username"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder={dictionary.auth.usernamePlaceholder}
                />
              </FormField>

              <FormField
                id="login-password"
                label={dictionary.auth.passwordLabel}
              >
                <Input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={dictionary.auth.passwordPlaceholder}
                />
              </FormField>

              {errorMessage ? (
                <FormMessage tone="error">{errorMessage}</FormMessage>
              ) : null}

              <Button
                type="submit"
                variant="accent"
                fullWidth
                disabled={isPending}
              >
                {isPending
                  ? dictionary.common.loading
                  : dictionary.auth.signInButton}
              </Button>
            </form>

            <Muted size="sm" className="text-center">
              {dictionary.auth.forgotNote}
            </Muted>
          </Card>

          {schoolProfile.npsn || schoolProfile.address ? (
            <Muted size="sm" className="text-center">
              {[
                schoolProfile.npsn ? `NPSN ${schoolProfile.npsn}` : null,
                schoolProfile.address,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Muted>
          ) : null}
        </div>
      </main>
    </div>
  );
}
