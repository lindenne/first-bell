"use client";

import {
  FormField,
  Input,
  TextButton,
} from "@/components/foundations";
import { generatePassword } from "@/lib/generate-password";
import { useLocale } from "@/lib/i18n/context";

interface NewPasswordFieldProps {
  id: string;
  value: string;
  onChange: (password: string) => void;
}

/** Stays readable, because the admin has to pass this password on. */
export function NewPasswordField({
  id,
  value,
  onChange,
}: NewPasswordFieldProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;

  return (
    <div className="space-y-2">
      <FormField
        id={id}
        label={dictionary.auth.passwordLabel}
        hint={copy.passwordHint}
      >
        <Input
          id={id}
          required
          minLength={6}
          maxLength={128}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </FormField>

      <TextButton onClick={() => onChange(generatePassword())}>
        {copy.makePassword}
      </TextButton>
    </div>
  );
}
