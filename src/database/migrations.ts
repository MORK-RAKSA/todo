export const migrations = [
  `CREATE TABLE preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
   CREATE TABLE intentions (day TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 240));`,
  `CREATE TABLE tasks (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 120),
     notes TEXT NOT NULL DEFAULT '' CHECK(length(notes) <= 1000),
     day TEXT,
     priority TEXT NOT NULL DEFAULT 'Normal' CHECK(priority IN ('Normal', 'High')),
     completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1))
   );
   CREATE INDEX tasks_day_idx ON tasks(day);`,
  `CREATE TABLE focus_sessions (
    id INTEGER PRIMARY KEY, phase TEXT NOT NULL CHECK(phase IN ('Focus','Short break','Long break')),
    duration INTEGER NOT NULL CHECK(duration > 0), remaining INTEGER NOT NULL CHECK(remaining >= 0),
    deadline INTEGER, finished INTEGER, cycle INTEGER NOT NULL CHECK(cycle BETWEEN 0 AND 3)
  );
  CREATE UNIQUE INDEX focus_active ON focus_sessions((1)) WHERE finished IS NULL;
  CREATE TABLE accounts (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 60),
    currency TEXT NOT NULL CHECK(currency IN ('USD','KHR')),
    opening INTEGER NOT NULL CHECK(opening BETWEEN -9007199254740991 AND 9007199254740991)
  );
  CREATE TABLE money_entries (
    id INTEGER PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('Income','Expense','Transfer')),
    account INTEGER NOT NULL REFERENCES accounts(id), destination INTEGER REFERENCES accounts(id),
    amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 9007199254740991),
    received INTEGER CHECK(received BETWEEN 1 AND 9007199254740991),
    note TEXT NOT NULL, created INTEGER NOT NULL,
    CHECK((kind = 'Transfer' AND destination IS NOT NULL AND destination <> account AND received IS NOT NULL)
      OR (kind <> 'Transfer' AND destination IS NULL AND received IS NULL))
  );
  CREATE INDEX money_entries_account ON money_entries(account);
  CREATE INDEX money_entries_destination ON money_entries(destination);`,
  `ALTER TABLE tasks ADD COLUMN start_minute INTEGER CHECK(start_minute IS NULL OR (start_minute BETWEEN 0 AND 1439 AND day IS NOT NULL));
   ALTER TABLE tasks ADD COLUMN end_minute INTEGER CHECK(end_minute IS NULL OR (end_minute BETWEEN 1 AND 1439 AND start_minute IS NOT NULL AND end_minute > start_minute));`,
  `CREATE TABLE water_entries (
     id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL,
     amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 3000), created INTEGER NOT NULL
   );
   CREATE INDEX water_entries_day ON water_entries(day, created);`,
  `ALTER TABLE money_entries ADD COLUMN category TEXT CHECK(category IS NULL OR (kind <> 'Transfer' AND length(trim(category)) BETWEEN 1 AND 60));`,
  `ALTER TABLE tasks ADD COLUMN reminder_minute INTEGER CHECK(reminder_minute IS NULL OR (reminder_minute BETWEEN 0 AND 1439 AND day IS NOT NULL));
   ALTER TABLE tasks ADD COLUMN reminder_mode TEXT CHECK(reminder_mode IS NULL OR reminder_mode IN ('Sound','Vibration','Both'));
   ALTER TABLE water_entries RENAME TO water_entries_previous;
   CREATE TABLE water_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL,
      amount INTEGER CHECK(amount IS NULL OR amount BETWEEN 1 AND 3000), created INTEGER NOT NULL
   );
   INSERT INTO water_entries (id,day,amount,created) SELECT id,day,amount,created FROM water_entries_previous;
   DROP TABLE water_entries_previous;
   CREATE INDEX water_entries_day ON water_entries(day, created);`,
  `ALTER TABLE focus_sessions RENAME TO focus_sessions_previous;
   CREATE TABLE focus_sessions (
     id INTEGER PRIMARY KEY, phase TEXT NOT NULL CHECK(phase IN ('Focus','Short break','Long break')),
     duration INTEGER NOT NULL CHECK(duration > 0), remaining INTEGER NOT NULL CHECK(remaining >= 0),
     deadline INTEGER, finished INTEGER, cycle INTEGER NOT NULL CHECK(cycle BETWEEN 0 AND 11)
   );
   INSERT INTO focus_sessions SELECT * FROM focus_sessions_previous;
   DROP TABLE focus_sessions_previous;
   CREATE UNIQUE INDEX focus_active ON focus_sessions((1)) WHERE finished IS NULL;`,
  `ALTER TABLE tasks ADD COLUMN category TEXT NOT NULL DEFAULT 'General'
     CHECK(category IN ('General','Reading','Workout','Cooking','Laundry','Cleaning','Work','Study','Errands'));
   CREATE TRIGGER water_amount_required BEFORE INSERT ON water_entries
     WHEN NEW.amount IS NULL BEGIN SELECT RAISE(ABORT, 'Water amount is required'); END;`,
  `CREATE TABLE money_categories (
    kind TEXT NOT NULL CHECK(kind IN ('Income','Expense')),
    name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 60),
    normalized TEXT NOT NULL,
    PRIMARY KEY (kind, normalized)
  );`,
];

export function pendingMigrations(version: number) {
  if (
    !Number.isInteger(version) ||
    version < 0 ||
    version > migrations.length
  ) {
    throw new Error("This database version is incompatible with Routine.");
  }
  return migrations.slice(version);
}
