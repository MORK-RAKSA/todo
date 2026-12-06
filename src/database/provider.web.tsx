import { createContext, useContext, useEffect, useState } from "react";
import type { ComponentProps } from "react";
import type {
  SQLiteDatabase,
  SQLiteProvider as NativeProvider,
} from "expo-sqlite";
import initSqlJs from "sql.js";
import type { SqlJsStatic, SqlValue } from "sql.js";
import { pendingMigrations } from "./migrations";

const Connection = createContext<SQLiteDatabase | null>(null);

export function useSQLiteContext() {
  const connection = useContext(Connection);
  if (!connection) throw new Error("Routine's database is unavailable.");
  return connection;
}

function openSnapshot(
  WebDatabase: SqlJsStatic["Database"],
  stored: string | null,
) {
  const bytes = stored
    ? Uint8Array.from(atob(stored), (byte) => byte.charCodeAt(0))
    : undefined;
  const sqlite = new WebDatabase(bytes);
  sqlite.run("PRAGMA foreign_keys = ON");
  return sqlite;
}

function browserConnection(
  WebDatabase: SqlJsStatic["Database"],
  storageKey: string,
) {
  let stored = localStorage.getItem(storageKey);
  let sqlite = openSnapshot(WebDatabase, stored);
  let inTransaction = false;

  function persist() {
    const bytes = sqlite.export();
    // sql.js reopens the database after export, resetting connection pragmas.
    sqlite.run("PRAGMA foreign_keys = ON");
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 8192)
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    try {
      if (localStorage.getItem(storageKey) !== stored)
        throw new Error("Routine data changed in another window. Try again.");
      const next = btoa(binary);
      localStorage.setItem(storageKey, next);
      stored = next;
    } catch (error) {
      restore(localStorage.getItem(storageKey));
      throw error;
    }
  }

  function restore(snapshot: string | null) {
    const replacement = openSnapshot(WebDatabase, snapshot);
    sqlite.close();
    sqlite = replacement;
    stored = snapshot;
  }

  function refresh() {
    const current = localStorage.getItem(storageKey);
    if (current !== stored) restore(current);
  }

  function execute(sql: string, params: SqlValue[] = []) {
    if (!inTransaction) refresh();
    const statement = sqlite.prepare(sql);
    const columns = statement.getColumnNames();
    const rows: SqlValue[][] = [];
    try {
      statement.bind(params);
      while (statement.step()) rows.push(statement.get());
    } finally {
      statement.free();
    }
    const changes = sqlite.getRowsModified();
    const lastInsertRowId = Number(
      sqlite.exec("SELECT last_insert_rowid()")[0].values[0][0],
    );
    if (!inTransaction && /^(insert|update|delete|replace)\b/i.test(sql.trim()))
      persist();
    const objects = () =>
      rows.map((row) =>
        Object.fromEntries(columns.map((name, i) => [name, row[i]])),
      );
    return { changes, lastInsertRowId, objects, rows };
  }

  function withTransactionSync(task: () => void) {
    refresh();
    sqlite.run("BEGIN");
    inTransaction = true;
    try {
      task();
      sqlite.run("COMMIT");
    } catch (error) {
      sqlite.run("ROLLBACK");
      throw error;
    } finally {
      inTransaction = false;
    }
    persist();
  }

  const connection = {
    runSync(sql: string, ...params: SqlValue[]) {
      return execute(sql, params);
    },
    getAllSync(sql: string, ...params: SqlValue[]) {
      return execute(sql, params).objects();
    },
    getFirstSync(sql: string, ...params: SqlValue[]) {
      return execute(sql, params).objects()[0] ?? null;
    },
    prepareSync(sql: string) {
      return {
        executeSync(params: SqlValue[]) {
          const result = execute(sql, params);
          return {
            changes: result.changes,
            lastInsertRowId: result.lastInsertRowId,
            getAllSync: result.objects,
            getFirstSync: () => result.objects()[0] ?? null,
          };
        },
        executeForRawResultSync(params: SqlValue[]) {
          const result = execute(sql, params);
          return { getAllSync: () => result.rows };
        },
      };
    },
    withTransactionSync,
  };
  try {
    const version = Number(sqlite.exec("PRAGMA user_version")[0].values[0][0]);
    const migrations = pendingMigrations(version);
    if (migrations.length) {
      withTransactionSync(() => {
        for (const migration of migrations) sqlite.run(migration);
        sqlite.run(`PRAGMA user_version = ${version + migrations.length}`);
      });
    }
  } catch (error) {
    sqlite.close();
    throw error;
  }
  // The browser adapter implements the methods Routine and Drizzle use.
  return {
    connection: connection as unknown as SQLiteDatabase,
    close: () => sqlite.close(),
  };
}

let sqliteModule: Promise<SqlJsStatic> | undefined;

async function openConnection(name: string) {
  const manifest = document.querySelector<HTMLLinkElement>(
    'link[rel="manifest"]',
  );
  const base = new URL(".", manifest?.href ?? location.href);
  sqliteModule ??= initSqlJs({
    locateFile: () => new URL("sql-wasm-browser.wasm", base).href,
  }).catch((error) => {
    sqliteModule = undefined;
    throw error;
  });
  const { Database: WebDatabase } = await sqliteModule;
  if (window.matchMedia("(display-mode: standalone)").matches)
    void navigator.storage?.persist?.().catch(() => {});

  return browserConnection(WebDatabase, `routine:${base.pathname}:${name}`);
}

export function SQLiteProvider({
  children,
  databaseName,
  onError,
}: ComponentProps<typeof NativeProvider>) {
  const [connection, setConnection] = useState<SQLiteDatabase | null>(null);
  useEffect(() => {
    let active = true;
    let close: (() => void) | undefined;
    void openConnection(databaseName).then(
      (database) => {
        if (active) {
          close = database.close;
          setConnection(database.connection);
        } else {
          database.close();
        }
      },
      (error: Error) => {
        if (active) onError?.(error);
      },
    );
    return () => {
      active = false;
      close?.();
    };
  }, [databaseName, onError]);

  return connection ? (
    <Connection.Provider value={connection}>{children}</Connection.Provider>
  ) : null;
}
