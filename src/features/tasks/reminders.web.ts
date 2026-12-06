import type { SQLiteDatabase } from "expo-sqlite";

export async function allowTaskAlerts() {
  return false;
}

export async function reconcileTaskAlerts(_db: SQLiteDatabase) {}

export function subscribeToTaskVibration() {
  return { remove() {} };
}
