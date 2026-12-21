"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  FormField,
  Input,
  PasswordInput,
} from "@/components/foundations";
import { signInAction } from "@/features/auth/actions";
import { useLocale } from "@/lib/i18n/context";

const ERROR_MESSAGE_ID = "login-error";

export function LoginForm() {
  const { dictionary } = useLocale();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const hasError = errorMessage !== null;
  const describedBy = hasError ? ERROR_MESSAGE_ID : undefined;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await signInAction({ username, password });

      if (result && !result.ok) {
        setErrorMessage(result.error ?? dictionary.auth.invalidCredentials);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormField id="login-username" label={dictionary.auth.usernameLabel}>
        <Input
          id="login-username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          aria-invalid={hasError}
          aria-describedby={describedBy}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
      </FormField>

      <FormField id="login-password" label={dictionary.auth.passwordLabel}>
        <PasswordInput
          id="login-password"
          name="password"
          autoComplete="current-password"
          required
          aria-invalid={hasError}
          aria-describedby={describedBy}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </FormField>

      {hasError ? (
        <Caption
          id={ERROR_MESSAGE_ID}
          role="alert"
          tone="danger"
          className="block"
        >
          {errorMessage}
        </Caption>
      ) : null}

      <Button
        type="submit"
        size="lg"
        fullWidth
        disabled={isPending}
        className="mt-3"
      >
        {isPending ? dictionary.auth.signingIn : dictionary.auth.signInButton}
      </Button>
    </form>
  );
}
