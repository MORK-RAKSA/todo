import type { SQLiteDatabase } from "expo-sqlite";
import { type Currency } from "./amount";

export type Account = {
  id: number;
  name: string;
  currency: Currency;
  opening: number;
};
export type Entry = {
  id: number;
  kind: "Income" | "Expense" | "Transfer";
  account: number;
  destination: number | null;
  amount: number;
  received: number | null;
  note: string;
  category: string | null;
  created: number;
};
export function readMoney(db: SQLiteDatabase) {
  const accounts = db.getAllSync<Account>("SELECT * FROM accounts ORDER BY id");
  const entries = db.getAllSync<Entry>(
    "SELECT * FROM money_entries ORDER BY created DESC, id DESC",
  );
  const balances = new Map(
    accounts.map(({ id, opening }) => [id, BigInt(opening)]),
  );
  for (const entry of entries) {
    const amount = BigInt(entry.amount);
    balances.set(
      entry.account,
      (balances.get(entry.account) ?? 0n) +
        (entry.kind === "Income" ? amount : -amount),
    );
    if (entry.destination !== null && entry.received !== null)
      balances.set(
        entry.destination,
        (balances.get(entry.destination) ?? 0n) + BigInt(entry.received),
      );
  }
  return { accounts, entries, balances };
}
export function saveEntry(
  db: SQLiteDatabase,
  entry: Omit<Entry, "id" | "created">,
  id?: number,
) {
  const fields = [
    entry.kind,
    entry.account,
    entry.destination,
    entry.amount,
    entry.received,
    entry.note,
    entry.category,
  ];
  if (id === undefined)
    db.runSync(
      "INSERT INTO money_entries (kind,account,destination,amount,received,note,category,created) VALUES (?,?,?,?,?,?,?,?)",
      ...fields,
      Date.now(),
    );
  else
    db.runSync(
      "UPDATE money_entries SET kind=?,account=?,destination=?,amount=?,received=?,note=?,category=? WHERE id=?",
      ...fields,
      id,
    );
}
