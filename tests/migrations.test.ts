import { migrations, pendingMigrations } from "../src/database/migrations";

test("fresh installs get all migrations and current installs get none", () => {
  expect(pendingMigrations(0)).toEqual(migrations);
  expect(pendingMigrations(migrations.length)).toEqual([]);
});
test.each([-1, 0.5, migrations.length + 1])(
  "rejects incompatible version %s",
  (version) => {
    expect(() => pendingMigrations(version)).toThrow("incompatible");
  },
);
