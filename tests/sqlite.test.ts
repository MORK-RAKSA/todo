/** @jest-environment node */
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pendingMigrations } from "../src/database/migrations";

test("a fresh database retains intentions and appearance after reopening", () => {
  const directory = mkdtempSync(join(tmpdir(), "dayflow-sqlite-"));
  const file = join(directory, "dayflow.db");
  let db = new DatabaseSync(file);
  try {
    let version = 0;
    for (const migration of pendingMigrations(version)) {
      db.exec(migration);
      version += 1;
      db.exec(`PRAGMA user_version = ${version}`);
    }
    db.prepare("INSERT INTO preferences VALUES (?, ?)").run(
      "appearance",
      "dark",
    );
    db.prepare("INSERT INTO intentions VALUES (?, ?)").run(
      "2026-12-03",
      "Read before bed",
    );
    expect(() =>
      db
        .prepare("INSERT INTO intentions VALUES (?, ?)")
        .run("2026-12-03", "Duplicate"),
    ).toThrow();
    expect(() =>
      db.prepare("INSERT INTO intentions VALUES (?, ?)").run("2026-12-04", ""),
    ).toThrow();
    db.close();
    db = new DatabaseSync(file);
    expect(db.prepare("PRAGMA user_version").get()?.user_version).toBe(version);
    expect(
      db
        .prepare("SELECT value FROM preferences WHERE key = ?")
        .get("appearance")?.value,
    ).toBe("dark");
    expect(
      db.prepare("SELECT body FROM intentions WHERE day = ?").get("2026-12-03")
        ?.body,
    ).toBe("Read before bed");
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("upgrading a Phase 1 database preserves existing data and adds task storage", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(pendingMigrations(0)[0]);
    db.exec(
      "PRAGMA user_version = 1; INSERT INTO preferences VALUES ('appearance', 'dark');",
    );
    db.exec("BEGIN");
    for (const migration of pendingMigrations(1)) db.exec(migration);
    db.exec("PRAGMA user_version = 2; COMMIT;");
    const insert = db.prepare("INSERT INTO tasks (title, day) VALUES (?, ?)");
    const id = insert.run("Plan the week", "2026-12-03").lastInsertRowid;
    expect(() => insert.run("  ", null)).toThrow();
    expect(
      db.prepare("SELECT completed FROM tasks WHERE id = ?").get(id)?.completed,
    ).toBe(0);
    db.prepare("UPDATE tasks SET completed = 1 WHERE id = ?").run(id);
    expect(
      db.prepare("SELECT completed FROM tasks WHERE id = ?").get(id)?.completed,
    ).toBe(1);
    expect(
      db.prepare("SELECT value FROM preferences WHERE key = 'appearance'").get()
        ?.value,
    ).toBe("dark");
  } finally {
    db.close();
  }
});

test("database enforces transfer accounts and one active focus session", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("PRAGMA foreign_keys = ON");
    for (const migration of pendingMigrations(0)) db.exec(migration);
    db.exec(
      "INSERT INTO accounts VALUES (1, 'Cash', 'USD', 1000), (2, 'Wallet', 'KHR', 0)",
    );
    const transfer = db.prepare(
      "INSERT INTO money_entries (id,kind,account,destination,amount,received,note,created) VALUES (1, 'Transfer', 1, ?, 500, 20000, '', 1)",
    );
    expect(() => transfer.run(1)).toThrow();
    expect(() => transfer.run(3)).toThrow();
    expect(transfer.run(2).changes).toBe(1);
    expect(() =>
      db.exec("UPDATE money_entries SET category='Food' WHERE id=1"),
    ).toThrow();
    db.exec(
      "INSERT INTO money_entries (kind,account,amount,note,created,category) VALUES ('Expense',1,125,'',1,'Food')",
    );
    expect(
      db
        .prepare("SELECT category FROM money_entries WHERE kind='Expense'")
        .get()?.category,
    ).toBe("Food");
    const start = db.prepare(
      "INSERT INTO focus_sessions (phase,duration,remaining,deadline,cycle) VALUES ('Focus', 1000, 1000, 2000, 0)",
    );
    start.run();
    expect(() => start.run()).toThrow();
    const complete = db.prepare(
      "UPDATE focus_sessions SET finished = deadline, deadline = NULL WHERE finished IS NULL AND deadline <= 2000",
    );
    expect(complete.run().changes).toBe(1);
    expect(complete.run().changes).toBe(0);
  } finally {
    db.close();
  }
});

test("adding calendar times preserves dated and unscheduled tasks", () => {
  const db = new DatabaseSync(":memory:");
  try {
    const [calendarMigration] = pendingMigrations(3);
    for (const migration of pendingMigrations(0).slice(0, 3))
      db.exec(migration);
    db.exec(
      "INSERT INTO tasks (title,day) VALUES ('Existing', '2026-12-03'), ('Unscheduled', NULL)",
    );
    db.exec(calendarMigration);
    expect(
      db
        .prepare("SELECT start_minute FROM tasks WHERE title = 'Existing'")
        .get()?.start_minute,
    ).toBeNull();
    expect(() =>
      db.exec(
        "UPDATE tasks SET start_minute = 540 WHERE title = 'Unscheduled'",
      ),
    ).toThrow();
    expect(() =>
      db.exec(
        "UPDATE tasks SET start_minute = 540, end_minute = 480 WHERE title = 'Existing'",
      ),
    ).toThrow();
    expect(
      db
        .prepare(
          "UPDATE tasks SET start_minute = 540, end_minute = 600 WHERE title = 'Existing'",
        )
        .run().changes,
    ).toBe(1);
  } finally {
    db.close();
  }
});

test("reminder migration keeps measured water and accepts drinks without a volume", () => {
  const db = new DatabaseSync(":memory:");
  try {
    const all = pendingMigrations(0).slice(0, 7);
    for (const migration of all.slice(0, -1)) db.exec(migration);
    db.exec(
      "INSERT INTO water_entries (day,amount,created) VALUES ('2026-12-04',150,10)",
    );
    db.exec(all.at(-1)!);
    db.exec(
      "INSERT INTO water_entries (day,amount,created) VALUES ('2026-12-04',NULL,20)",
    );
    expect(
      db
        .prepare(
          "SELECT COUNT(*) AS count, SUM(amount) AS total FROM water_entries",
        )
        .get(),
    ).toMatchObject({ count: 2, total: 150 });
    db.exec(
      "INSERT INTO tasks (title,day,reminder_minute,reminder_mode) VALUES ('Dated','2026-12-04',500,'Both')",
    );
    expect(() =>
      db.exec(
        "INSERT INTO tasks (title,reminder_minute,reminder_mode) VALUES ('No date',500,'Both')",
      ),
    ).toThrow();
  } finally {
    db.close();
  }
});

test("expanded focus cycles retain completed sessions during schema upgrade", () => {
  const db = new DatabaseSync(":memory:");
  try {
    const all = pendingMigrations(0);
    for (const migration of all.slice(0, -1)) db.exec(migration);
    db.exec(
      "INSERT INTO focus_sessions (phase,duration,remaining,finished,cycle) VALUES ('Focus',1500000,0,100,3)",
    );
    db.exec(all.at(-1)!);
    expect(
      db
        .prepare("SELECT cycle FROM focus_sessions WHERE finished IS NOT NULL")
        .get()?.cycle,
    ).toBe(3);
    expect(
      db
        .prepare(
          "INSERT INTO focus_sessions (phase,duration,remaining,cycle) VALUES ('Focus',1500000,1500000,11)",
        )
        .run().changes,
    ).toBe(1);
    expect(() =>
      db.exec(
        "INSERT INTO focus_sessions (phase,duration,remaining,cycle) VALUES ('Focus',1500000,1500000,12)",
      ),
    ).toThrow();
  } finally {
    db.close();
  }
});

test("categorized tasks and required water amounts preserve legacy records", () => {
  const db = new DatabaseSync(":memory:");
  try {
    const version = 9;
    const all = pendingMigrations(0);
    for (const migration of all.slice(0, version - 1)) db.exec(migration);
    db.exec(
      "INSERT INTO tasks (title) VALUES ('Existing task'); INSERT INTO water_entries (day,amount,created) VALUES ('2026-12-04',NULL,10)",
    );
    db.exec(all[version - 1]);
    expect(
      db.prepare("SELECT category FROM tasks WHERE title='Existing task'").get()
        ?.category,
    ).toBe("General");
    expect(
      db.prepare("SELECT amount FROM water_entries WHERE created=10").get()
        ?.amount,
    ).toBeNull();
    expect(() =>
      db.exec(
        "INSERT INTO water_entries (day,amount,created) VALUES ('2026-12-04',NULL,20)",
      ),
    ).toThrow("Water amount is required");
    expect(
      db
        .prepare(
          "INSERT INTO water_entries (day,amount,created) VALUES ('2026-12-04',250,20)",
        )
        .run().changes,
    ).toBe(1);
  } finally {
    db.close();
  }
});
