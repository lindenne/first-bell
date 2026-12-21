"use client";

import { KeyRound, Plus, ShieldCheck, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  Badge,
  Body,
  Button,
  Card,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  FilePicker,
  FilterPills,
  FormField,
  FormMessage,
  Input,
  Kicker,
  Label,
  Mono,
  PageTitle,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TablePagination,
  TableRow,
  TableToolbar,
  Textarea,
} from "@/components/foundations";
import {
  createUserAction,
  importStudentsCsvAction,
  resetUserPasswordAction,
  toggleTeacherCounselorAction,
  toggleUserActiveAction,
} from "@/features/admin/actions";
import type {
  AdminUserRow,
  CsvImportActionResult,
} from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

interface AdminUsersViewProps {
  users: AdminUserRow[];
}

type RoleFilter = "all" | "student" | "teacher" | "admin";

const USERS_PAGE_SIZE = 15;

export function AdminUsersView({ users }: AdminUsersViewProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.admin;

  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newRole, setNewRole] = useState<"student" | "teacher" | "admin">(
    "student",
  );
  const [newPassword, setNewPassword] = useState("");

  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [csvDefaultPassword, setCsvDefaultPassword] = useState("student123");
  const [csvFileNames, setCsvFileNames] = useState<string[]>([]);
  const [importSummary, setImportSummary] =
    useState<CsvImportActionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredUsers = users.filter((userItem) => {
    const matchesRole = roleFilter === "all" || userItem.role === roleFilter;
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const matchesSearch =
      normalizedQuery.length === 0 ||
      userItem.fullName.toLowerCase().includes(normalizedQuery) ||
      userItem.username.toLowerCase().includes(normalizedQuery);

    return matchesRole && matchesSearch;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / USERS_PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const visibleUsers = filteredUsers.slice(
    (safePage - 1) * USERS_PAGE_SIZE,
    safePage * USERS_PAGE_SIZE,
  );

  function handleCreateUser(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await createUserAction({
        username: newUsername,
        fullName: newFullName,
        role: newRole,
        password: newPassword,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to create user.");

        return;
      }

      setNewUsername("");
      setNewFullName("");
      setNewPassword("");
      setIsCreateOpen(false);
      router.refresh();
    });
  }

  function handleResetPassword(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTarget) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await resetUserPasswordAction({
        userId: resetTarget.id,
        newPassword: resetPasswordValue,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to reset password.");

        return;
      }

      setResetPasswordValue("");
      setResetTarget(null);
      router.refresh();
    });
  }

  function handleToggleActive(userId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await toggleUserActiveAction(userId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update account status.");

        return;
      }

      router.refresh();
    });
  }

  function handleToggleCounselor(userId: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await toggleTeacherCounselorAction(userId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to update counselor role.");

        return;
      }

      router.refresh();
    });
  }

  function handleImportCsv(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setImportSummary(null);

    startTransition(async () => {
      const result = await importStudentsCsvAction({
        csvText,
        defaultPassword: csvDefaultPassword,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "CSV import failed.");

        return;
      }

      setImportSummary(result);
      setCsvText("");
      setCsvFileNames([]);
      router.refresh();
    });
  }

  async function handleCsvFilesSelected(files: File[]) {
    const firstFile = files[0];
    if (!firstFile) {
      return;
    }

    setCsvFileNames([firstFile.name]);
    const fileContent = await firstFile.text();
    setCsvText(fileContent);
  }

  function getRoleBadgeTone(role: AdminUserRow["role"]) {
    if (role === "teacher") {
      return "blue" as const;
    }

    if (role === "admin") {
      return "green" as const;
    }

    return "orange" as const;
  }

  const roleOptions: Array<{ value: RoleFilter; label: string }> = [
    { value: "all", label: dictionary.common.all },
    { value: "student", label: dictionary.roles.student },
    { value: "teacher", label: dictionary.roles.teacher },
    { value: "admin", label: dictionary.roles.admin },
  ];

  const createRoleOptions: Array<{
    value: "student" | "teacher" | "admin";
    label: string;
  }> = [
    { value: "student", label: dictionary.roles.student },
    { value: "teacher", label: dictionary.roles.teacher },
    { value: "admin", label: dictionary.roles.admin },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default pb-5">
        <div className="space-y-1">
          <Kicker>{copy.kicker}</Kicker>
          <PageTitle>{copy.users}</PageTitle>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Dialog
            open={isImportOpen}
            onOpenChange={(open) => {
              setIsImportOpen(open);
              setErrorMessage(null);
              setImportSummary(null);
            }}
          >
            <DialogTrigger asChild>
              <Button variant="secondary" size="sm">
                <Upload className="h-3.5 w-3.5" />
                <span>{copy.importCsvAction}</span>
              </Button>
            </DialogTrigger>

            <DialogContent
              title={copy.importCsvTitle}
              description={copy.importCsvDescription}
              closeLabel={dictionary.common.close}
            >
              <form onSubmit={handleImportCsv} className="space-y-4">
                <FormField
                  id="csv-default-password"
                  label={copy.defaultPasswordLabel}
                >
                  <Input
                    id="csv-default-password"
                    type="text"
                    required
                    minLength={6}
                    value={csvDefaultPassword}
                    onChange={(event) =>
                      setCsvDefaultPassword(event.target.value)
                    }
                  />
                </FormField>

                <FilePicker
                  id="csv-file-input"
                  label={copy.loadCsvFileLabel}
                  accept=".csv,text/csv,text/plain"
                  fileNames={csvFileNames}
                  onFilesSelected={handleCsvFilesSelected}
                />

                <FormField id="csv-raw-text" label={copy.csvInputLabel}>
                  <Textarea
                    id="csv-raw-text"
                    required
                    rows={5}
                    value={csvText}
                    onChange={(event) => setCsvText(event.target.value)}
                    placeholder={copy.csvInputPlaceholder}
                  />
                </FormField>

                {errorMessage ? (
                  <FormMessage tone="error">{errorMessage}</FormMessage>
                ) : null}

                {importSummary?.ok ? (
                  <FormMessage tone="success" className="space-y-1.5">
                    <span>
                      Created {importSummary.createdCount ?? 0} students,
                      enrolled {importSummary.enrolledCount ?? 0}, skipped{" "}
                      {importSummary.skippedCount ?? 0}.
                    </span>

                    {(importSummary.warnings ?? []).slice(0, 5).map((warning) => (
                      <span key={warning} className="block text-ink-primary">
                        {warning}
                      </span>
                    ))}
                  </FormMessage>
                ) : null}

                <div className="flex justify-end gap-2 pt-1">
                  <DialogClose asChild>
                    <Button variant="secondary" size="sm">
                      {dictionary.common.cancel}
                    </Button>
                  </DialogClose>

                  <Button
                    type="submit"
                    variant="accent"
                    size="sm"
                    disabled={isPending}
                  >
                    {isPending
                      ? dictionary.common.loading
                      : copy.importCsvAction}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog
            open={isCreateOpen}
            onOpenChange={(open) => {
              setIsCreateOpen(open);
              setErrorMessage(null);
            }}
          >
            <DialogTrigger asChild>
              <Button variant="accent" size="sm">
                <Plus className="h-3.5 w-3.5" />
                <span>{copy.createUser}</span>
              </Button>
            </DialogTrigger>

          <DialogContent
            title={copy.createUser}
            closeLabel={dictionary.common.close}
          >
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="block">{copy.roleColumn}</Label>

                <FilterPills
                  contained
                  options={createRoleOptions}
                  value={newRole}
                  onChange={setNewRole}
                />
              </div>

              <FormField id="new-user-username" label={copy.usernameColumn}>
                <Input
                  id="new-user-username"
                  required
                  value={newUsername}
                  onChange={(event) => setNewUsername(event.target.value)}
                  placeholder="e.g. 260720"
                />
              </FormField>

              <FormField id="new-user-name" label={copy.nameColumn}>
                <Input
                  id="new-user-name"
                  required
                  value={newFullName}
                  onChange={(event) => setNewFullName(event.target.value)}
                  placeholder="Full name"
                />
              </FormField>

              <FormField
                id="new-user-password"
                label={dictionary.auth.passwordLabel}
              >
                <Input
                  id="new-user-password"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Min. 6 characters"
                />
              </FormField>

              {errorMessage ? (
                <FormMessage tone="error">{errorMessage}</FormMessage>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <DialogClose asChild>
                  <Button variant="secondary" size="sm">
                    {dictionary.common.cancel}
                  </Button>
                </DialogClose>

                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  disabled={isPending}
                >
                  {isPending
                    ? dictionary.common.loading
                    : dictionary.common.save}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </header>

      {errorMessage && !isCreateOpen && !resetTarget ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <Card padded={false} className="overflow-hidden">
        <TableToolbar>
          <FilterPills
            options={roleOptions}
            value={roleFilter}
            onChange={(nextRole) => {
              setRoleFilter(nextRole);
              setCurrentPage(1);
            }}
          />

          <Input
            type="search"
            compact
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setCurrentPage(1);
            }}
            placeholder={dictionary.common.searchPlaceholder}
            className="w-full sm:w-60"
          />
        </TableToolbar>

        <DataTable>
          <TableHead>
            <TableHeaderCell>{copy.usernameColumn}</TableHeaderCell>
            <TableHeaderCell>{copy.nameColumn}</TableHeaderCell>
            <TableHeaderCell>{copy.roleColumn}</TableHeaderCell>
            <TableHeaderCell>{copy.statusColumn}</TableHeaderCell>
            <TableHeaderCell align="right">{copy.actionColumn}</TableHeaderCell>
          </TableHead>

          <TableBody>
            {visibleUsers.length === 0 ? (
              <TableEmptyRow colSpan={5} message={dictionary.common.noData} />
            ) : (
              visibleUsers.map((userItem) => (
                <TableRow key={userItem.id}>
                  <TableCell>
                    <Mono emphasis>{userItem.username}</Mono>
                  </TableCell>

                  <TableCell>
                    <Body>{userItem.fullName}</Body>
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={getRoleBadgeTone(userItem.role)}>
                        {dictionary.roles[userItem.role]}
                      </Badge>

                      {userItem.role === "teacher" && userItem.isCounselor ? (
                        <Badge tone="green">
                          {dictionary.reports.counselorBadge}
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge tone={userItem.isActive ? "green" : "neutral"}>
                      {userItem.isActive
                        ? dictionary.common.active
                        : dictionary.common.inactive}
                    </Badge>
                  </TableCell>

                  <TableCell align="right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      {userItem.role === "teacher" ? (
                        <Button
                          size="sm"
                          variant={userItem.isCounselor ? "primary" : "ghost"}
                          disabled={isPending}
                          onClick={() => handleToggleCounselor(userItem.id)}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>{dictionary.reports.counselorBadge}</span>
                        </Button>
                      ) : null}

                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => {
                          setResetTarget(userItem);
                          setResetPasswordValue("");
                          setErrorMessage(null);
                        }}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>{copy.resetPassword}</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isPending}
                        onClick={() => handleToggleActive(userItem.id)}
                      >
                        {userItem.isActive
                          ? dictionary.common.inactive
                          : dictionary.common.active}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </DataTable>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredUsers.length}
          pageSize={USERS_PAGE_SIZE}
          previousLabel={dictionary.common.previous}
          nextLabel={dictionary.common.next}
          onPageChange={setCurrentPage}
        />
      </Card>

      <Dialog
        open={resetTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setResetTarget(null);
            setErrorMessage(null);
          }
        }}
      >
        <DialogContent
          title={copy.resetPassword}
          description={
            resetTarget
              ? `${resetTarget.fullName} (${resetTarget.username})`
              : undefined
          }
          closeLabel={dictionary.common.close}
        >
          <form onSubmit={handleResetPassword} className="space-y-4">
            <FormField
              id="reset-password-input"
              label={dictionary.auth.passwordLabel}
            >
              <Input
                id="reset-password-input"
                type="password"
                required
                minLength={6}
                value={resetPasswordValue}
                onChange={(event) => setResetPasswordValue(event.target.value)}
                placeholder="Min. 6 characters"
              />
            </FormField>

            {errorMessage ? (
              <FormMessage tone="error">{errorMessage}</FormMessage>
            ) : null}

            <div className="flex justify-end gap-2 pt-1">
              <DialogClose asChild>
                <Button variant="secondary" size="sm">
                  {dictionary.common.cancel}
                </Button>
              </DialogClose>

              <Button
                type="submit"
                variant="accent"
                size="sm"
                disabled={isPending}
              >
                {isPending
                  ? dictionary.common.loading
                  : dictionary.common.save}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
