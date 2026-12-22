const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

/** Demo accounts have public passwords, so they may only go into a local database. */
export function assertLocalDatabase(connectionString: string | undefined): void {
  const isLocal =
    connectionString !== undefined &&
    URL.canParse(connectionString) &&
    LOCAL_HOSTS.includes(new URL(connectionString).hostname);

  if (!isLocal || process.env.NODE_ENV === "production") {
    throw new Error(
      "Demo data is only for a local database. Use `pnpm db:create-admin` for a real school.",
    );
  }
}
