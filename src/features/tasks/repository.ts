import { asc, desc, eq, isNull, or } from "drizzle-orm";
import { type SQLiteDatabase } from "expo-sqlite";
import { database } from "../../database/client";
import { reconcileTaskAlerts } from "./reminders";
import { tasks } from "../../database/schema";

export type Task = typeof tasks.$inferSelect;
export type TaskDraft = Pick<
  Task,
  | "title"
  | "category"
  | "notes"
  | "day"
  | "priority"
  | "startMinute"
  | "endMinute"
  | "reminderMinute"
  | "reminderMode"
>;

export function listTasks(
  connection: SQLiteDatabase,
  day?: string,
  includeUnscheduled = false,
) {
  return database(connection)
    .select()
    .from(tasks)
    .where(
      day === undefined
        ? undefined
        : includeUnscheduled
          ? or(eq(tasks.day, day), isNull(tasks.day))
          : eq(tasks.day, day),
    )
    .orderBy(
      asc(tasks.completed),
      desc(tasks.priority),
      asc(tasks.day),
      desc(tasks.id),
    )
    .all();
}

export function readTask(connection: SQLiteDatabase, id: number) {
  return database(connection)
    .select()
    .from(tasks)
    .where(eq(tasks.id, id))
    .get();
}

export function saveTask(
  connection: SQLiteDatabase,
  draft: TaskDraft,
  id?: number,
) {
  const db = database(connection);
  if (id === undefined) return db.insert(tasks).values(draft).run();
  return db.update(tasks).set(draft).where(eq(tasks.id, id)).run();
}

export function setCompleted(
  connection: SQLiteDatabase,
  id: number,
  completed: boolean,
) {
  const result = database(connection)
    .update(tasks)
    .set({ completed })
    .where(eq(tasks.id, id))
    .run();
  void reconcileTaskAlerts(connection).catch(() => {});
  return result;
}

export function deleteTask(connection: SQLiteDatabase, id: number) {
  const result = database(connection)
    .delete(tasks)
    .where(eq(tasks.id, id))
    .run();
  void reconcileTaskAlerts(connection).catch(() => {});
  return result;
}
