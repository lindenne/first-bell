"use client";

import { useState, type InputHTMLAttributes } from "react";
import { useLocale } from "@/lib/i18n/context";
import { Input } from "./Input";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export function PasswordInput({
  id,
  className = "",
  ...restProps
}: PasswordInputProps) {
  const { dictionary } = useLocale();
  const [isRevealed, setIsRevealed] = useState(false);

  return (
    <div className="relative">
      <Input
        id={id}
        type={isRevealed ? "text" : "password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`pr-24 ${className}`}
        {...restProps}
      />

      <button
        type="button"
        aria-controls={id}
        aria-label={
          isRevealed
            ? dictionary.auth.hidePasswordLabel
            : dictionary.auth.showPasswordLabel
        }
        onClick={() => setIsRevealed((wasRevealed) => !wasRevealed)}
        className="absolute inset-y-0 right-0 cursor-pointer rounded-control px-4 font-heading text-label font-medium text-ink-secondary transition-colors hover:text-ink-primary"
      >
        {isRevealed ? dictionary.auth.hidePassword : dictionary.auth.showPassword}
      </button>
    </div>
  );
}
