"use client";

import { useState } from "react";
import {
  Button,
  ButtonLink,
  Caption,
  FilterRow,
  Input,
  Notice,
  PageHeader,
  RowLink,
  RowList,
  Select,
} from "@/components/foundations";
import type { AdminOption, AdminUserRow, UserRole } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { CreateUserDialog } from "./CreateUserDialog";
import { describeUser } from "./describe-user";

const PAGE_SIZE = 50;
const EVERY_CLASS = "all";
const WITHOUT_CLASS = "none";
const ROLES: UserRole[] = ["student", "teacher", "admin"];

interface AdminUsersProps {
  users: AdminUserRow[];
  classes: AdminOption[];
  initialRole?: UserRole;
  startsWithoutClass?: boolean;
}

export function AdminUsers({
  users,
  classes,
  initialRole = "student",
  startsWithoutClass = false,
}: AdminUsersProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.admin.people;
  const [role, setRole] = useState<UserRole>(initialRole);
  const [className, setClassName] = useState(
    startsWithoutClass ? WITHOUT_CLASS : EVERY_CLASS,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [shownCount, setShownCount] = useState(PAGE_SIZE);

  const importKind = role === "teacher" ? "teacher" : "student";
  const searchText = searchQuery.trim().toLowerCase();
  const matchingUsers = users.filter((user) => {
    const isInClass =
      role !== "student" ||
      className === EVERY_CLASS ||
      (className === WITHOUT_CLASS
        ? user.className === null && user.isActive
        : user.className === className);

    return (
      user.role === role &&
      isInClass &&
      `${user.fullName} ${user.username}`.toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="space-y-8">
      <PageHeader title={dictionary.admin.users}>
        <ButtonLink href={`/admin/users/import?kind=${importKind}`}>
          {copy.importMany}
        </ButtonLink>

        <CreateUserDialog key={role} initialRole={role} classes={classes} />
      </PageHeader>

      <div className="space-y-4">
        <FilterRow
          label={copy.roleLabel}
          options={ROLES.map((roleOption) => ({
            value: roleOption,
            label: copy.groups[roleOption],
            count: users.filter((user) => user.role === roleOption).length,
          }))}
          value={role}
          onChange={(nextRole) => {
            setRole(nextRole);
            setShownCount(PAGE_SIZE);
          }}
        />

        <div className="flex flex-wrap gap-3">
          <Input
            type="search"
            aria-label={copy.searchLabel}
            placeholder={copy.searchLabel}
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setShownCount(PAGE_SIZE);
            }}
            className="sm:max-w-sm"
          />

          {role === "student" ? (
            <Select
              aria-label={copy.classLabel}
              fullWidth={false}
              value={className}
              onChange={(event) => {
                setClassName(event.target.value);
                setShownCount(PAGE_SIZE);
              }}
            >
              <option value={EVERY_CLASS}>{copy.everyClass}</option>
              <option value={WITHOUT_CLASS}>{copy.withoutClass}</option>

              {classes.map((schoolClass) => (
                <option key={schoolClass.id} value={schoolClass.name}>
                  {schoolClass.name}
                </option>
              ))}
            </Select>
          ) : null}
        </div>
      </div>

      {matchingUsers.length === 0 ? (
        <Notice>{searchText ? dictionary.admin.noMatch : copy.empty}</Notice>
      ) : (
        <RowList>
          {matchingUsers.slice(0, shownCount).map((user) => (
            <li key={user.id}>
              <RowLink href={`/admin/users/${user.id}`}>
                <span className="grid min-w-0 flex-1 gap-x-6 gap-y-0.5 sm:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_minmax(0,5fr)]">
                  <Caption
                    tone={user.isActive ? "primary" : "secondary"}
                    emphasis
                    className="truncate"
                  >
                    {user.fullName}
                  </Caption>

                  <Caption className="truncate">{user.username}</Caption>

                  <Caption className="sm:text-right">
                    {describeUser(user, dictionary)}
                  </Caption>
                </span>
              </RowLink>
            </li>
          ))}
        </RowList>
      )}

      {matchingUsers.length > shownCount ? (
        <Button
          variant="secondary"
          onClick={() => setShownCount((count) => count + PAGE_SIZE)}
        >
          {fillCopy(copy.showMore, {
            count: matchingUsers.length - shownCount,
          })}
        </Button>
      ) : null}
    </div>
  );
}
