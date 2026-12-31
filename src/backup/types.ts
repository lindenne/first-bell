/** Somewhere off the server that keeps copies. */
export interface BackupStore {
  description: string;
  put(name: string, content: Buffer): Promise<void>;
  get(name: string): Promise<Buffer>;
  list(prefix: string): Promise<string[]>;
}

export interface BackupResult {
  backupName: string;
  databaseBytes: number;
  newFileCount: number;
  storedFileCount: number;
  /** Files the database mentions that are neither on disk nor in an older backup. */
  missingFiles: string[];
  mentionedFileCount: number;
}

export interface RestoreResult {
  backupName: string;
  tableCount: number;
  restoredFileCount: number;
}
