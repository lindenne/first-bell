"use client";

import Link from "next/link";
import { PopoverMenu } from "./PopoverMenu";
import type { NavMenuItem } from "./types";

interface NavMenuProps {
  label: string;
  items: NavMenuItem[];
}

export function NavMenu({ label, items }: NavMenuProps) {
  return (
    <PopoverMenu label={label} opensOnHover>
      {(closeMenu) => (
        <ul>
          {items.map((menuItem) => (
            <li key={`${menuItem.href} ${menuItem.title}`}>
              <Link
                href={menuItem.href}
                onClick={closeMenu}
                className="block rounded-md px-3 py-2.5 font-heading text-caption transition-colors hover:bg-subtle"
              >
                <span className="block font-medium">{menuItem.title}</span>

                <span className="block text-ink-secondary">
                  {menuItem.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PopoverMenu>
  );
}
