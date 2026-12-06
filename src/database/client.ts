import type { SQLiteDatabase } from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite/driver";
import { pendingMigrations } from "./migrations";
import * as schema from "./schema";

export const database = (connection: SQLiteDatabase) =>
  drizzle(connection, { schema });

export async function initialize(connection: SQLiteDatabase) {
  await connection.execAsync(
    "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;",
  );
  const foreignKeys = await connection.getFirstAsync<{ foreign_keys: number }>(
    "PRAGMA foreign_keys",
  );
  if (foreignKeys?.foreign_keys !== 1)
    throw new Error("Could not enable database integrity checks.");
  await connection.withExclusiveTransactionAsync(async (transaction) => {
    const row = await transaction.getFirstAsync<{ user_version: number }>(
      "PRAGMA user_version",
    );
    if (!row) throw new Error("Could not read the database version.");
    let version = row.user_version;
    for (const sql of pendingMigrations(version)) {
      await transaction.execAsync(sql);
      version += 1;
      await transaction.execAsync(`PRAGMA user_version = ${version}`);
    }
  });
}
