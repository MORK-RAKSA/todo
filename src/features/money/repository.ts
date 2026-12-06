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

const defaultCategories = {
  Income: ["Salary", "Freelance", "Gift", "Other"],
  Expense: ["Food", "Transport", "Bills", "Shopping", "Health", "Other"],
};
type CategoryKind = keyof typeof defaultCategories;

export function readCategories(db: SQLiteDatabase) {
  const saved = db.getAllSync<{ kind: CategoryKind; name: string }>(
    "SELECT kind, name FROM money_categories ORDER BY name COLLATE NOCASE",
  );
  return {
    Income: [
      ...defaultCategories.Income,
      ...saved.filter(({ kind }) => kind === "Income").map(({ name }) => name),
    ],
    Expense: [
      ...defaultCategories.Expense,
      ...saved.filter(({ kind }) => kind === "Expense").map(({ name }) => name),
    ],
  };
}

export function addCategory(
  db: SQLiteDatabase,
  kind: CategoryKind,
  value: string,
) {
  const name = value.trim().replace(/\s+/g, " ");
  const normalized = name.normalize("NFKC").toLowerCase();
  if (normalized === "uncategorized") return "";
  if (!name || name.length > 60) throw new Error("Invalid category name.");
  const preset = defaultCategories[kind].find(
    (item) => item.toLowerCase() === normalized,
  );
  if (preset) return preset;
  db.runSync(
    "INSERT INTO money_categories (kind, name, normalized) VALUES (?, ?, ?) ON CONFLICT (kind, normalized) DO NOTHING",
    kind,
    name,
    normalized,
  );
  return (
    db.getFirstSync<{ name: string }>(
      "SELECT name FROM money_categories WHERE kind = ? AND normalized = ?",
      kind,
      normalized,
    )?.name ?? name
  );
}
