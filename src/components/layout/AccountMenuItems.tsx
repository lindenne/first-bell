"use client";

import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { MenuButton } from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";
import { useTheme } from "@/lib/theme/context";

export function AccountMenuItems() {
  const { locale, dictionary, setLocale } = useLocale();
  const { theme, toggleTheme } = useTheme();

  const nextLocale = locale === "en" ? "id" : "en";

  return (
    <div>
      <MenuButton lang={nextLocale} onClick={() => setLocale(nextLocale)}>
        {nextLocale === "id" ? "Bahasa Indonesia" : "English"}
      </MenuButton>

      <MenuButton onClick={toggleTheme}>
        {theme === "light"
          ? dictionary.common.switchToDark
          : dictionary.common.switchToLight}
      </MenuButton>

      <ChangePasswordDialog isMenuItem />

      <SignOutButton isMenuItem />
    </div>
  );
}
