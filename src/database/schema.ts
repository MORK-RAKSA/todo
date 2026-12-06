import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const preferences = sqliteTable("preferences", {
  key: text().primaryKey().notNull(),
  value: text().notNull(),
});

export const intentions = sqliteTable("intentions", {
  day: text().primaryKey().notNull(),
  body: text().notNull(),
});

export const tasks = sqliteTable(
  "tasks",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    title: text().notNull(),
    notes: text().notNull().default(""),
    day: text(),
    category: text({
      enum: [
        "General",
        "Reading",
        "Workout",
        "Cooking",
        "Laundry",
        "Cleaning",
        "Work",
        "Study",
        "Errands",
      ],
    })
      .notNull()
      .default("General"),
    startMinute: integer("start_minute"),
    endMinute: integer("end_minute"),
    reminderMinute: integer("reminder_minute"),
    reminderMode: text("reminder_mode", {
      enum: ["Sound", "Vibration", "Both"],
    }),
    priority: text({ enum: ["Normal", "High"] })
      .notNull()
      .default("Normal"),
    completed: integer({ mode: "boolean" }).notNull().default(false),
  },
  (table) => [index("tasks_day_idx").on(table.day)],
);
