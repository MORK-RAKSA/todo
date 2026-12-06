import { Alert } from "../../components/ui/alert";
import { useCallback, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Wallet,
  Plus,
} from "lucide-react-native";
import { useSQLiteContext } from "../../database/provider";
import { Action, Card, Copy, Page } from "../../components/ui";
import { MoneyDashboard } from "./dashboard";
import { IconTile, PrimaryButton } from "../../components/feature-controls";
import { useTheme } from "../../theme/appearance";
import { parseAmount, type Currency } from "./amount";
import {
  addCategory,
  readCategories,
  readMoney,
  saveEntry,
  type Account,
  type Entry,
} from "./repository";

const kinds = ["Income", "Expense", "Transfer"] as const;

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      aria-pressed={selected}
      onPress={onPress}
      className="min-h-11 justify-center rounded-xl border px-3 py-2"
      style={{
        backgroundColor: selected ? colors.lavender : colors.background,
        borderColor: selected ? colors.accent : colors.line,
      }}
    >
      <Copy size={14} strong={selected}>
        {label}
      </Copy>
    </Pressable>
  );
}

function Field({
  label,
  value,
  change,
  placeholder,
  maxLength = 120,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  const { colors } = useTheme();
  return (
    <View className="gap-1">
      <Copy strong>{label}</Copy>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={change}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        className="min-h-12 rounded-xl border px-3 text-base"
        style={{
          color: colors.ink,
          backgroundColor: colors.background,
          borderColor: colors.line,
        }}
      />
    </View>
  );
}

function AmountField({
  label,
  value,
  change,
  currency,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  currency: Currency;
}) {
  const { colors } = useTheme();
  return (
    <View
      className="gap-2 rounded-[22px] p-4"
      style={{ backgroundColor: colors.peach }}
    >
      <Copy size={14} strong>
        {label}
      </Copy>
      <View
        className="flex-row items-center gap-2 rounded-2xl px-3"
        style={{ backgroundColor: colors.surface }}
      >
        <TextInput
          accessibilityLabel={`${label} (${currency})`}
          value={value}
          onChangeText={change}
          maxLength={20}
          inputMode={currency === "USD" ? "decimal" : "numeric"}
          keyboardType={currency === "USD" ? "decimal-pad" : "number-pad"}
          placeholder={currency === "USD" ? "0.00" : "0"}
          placeholderTextColor={colors.muted}
          className="flex-1"
          style={{
            color: colors.ink,
            minWidth: 0,
            fontSize: 24,
            height: 56,
            paddingVertical: 8,
            paddingHorizontal: 0,
            fontWeight: "700",
            fontVariant: ["tabular-nums"],
          }}
        />
        <View
          className="rounded-full px-3 py-2"
          style={{ backgroundColor: colors.background }}
        >
          <Copy size={13} strong>
            {currency}
          </Copy>
        </View>
      </View>
      <Copy size={12} muted>
        {currency === "USD" ? "Dollars and cents" : "Whole riels"}
      </Copy>
    </View>
  );
}

function AccountEditor({
  done,
  cancel,
}: {
  done: () => void;
  cancel: () => void;
}) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [opening, setOpening] = useState("");
  const [error, setError] = useState("");
  function save() {
    const amount = parseAmount(opening.trim() || "0", currency);
    if (!name.trim() || name.trim().length > 60 || amount === null) {
      setError(
        "Enter an account name up to 60 characters and a valid opening balance.",
      );
      return;
    }
    try {
      db.runSync(
        "INSERT INTO accounts (name,currency,opening) VALUES (?,?,?)",
        name.trim(),
        currency,
        amount,
      );
    } catch {
      setError("Couldn’t save the account.");
      return;
    }
    done();
  }
  return (
    <Card>
      <View className="flex-row items-center gap-3">
        <IconTile tone="olive">
          <Wallet size={21} color={colors.ink} />
        </IconTile>
        <Copy size={22} strong>
          New account
        </Copy>
      </View>
      <Field
        label="Account name"
        value={name}
        change={setName}
        maxLength={60}
        placeholder="e.g. Cash or Main bank"
      />
      <Copy strong>Currency</Copy>
      <View className="flex-row gap-2">
        {(["USD", "KHR"] as const).map((value) => (
          <Choice
            key={value}
            label={value}
            selected={currency === value}
            onPress={() => setCurrency(value)}
          />
        ))}
      </View>
      <AmountField
        label="Opening balance"
        value={opening}
        change={setOpening}
        currency={currency}
      />
      {!!error && (
        <View accessibilityRole="alert">
          <Copy>{error}</Copy>
        </View>
      )}
      <View className="flex-row items-center gap-3">
        <Action label="Cancel" onPress={cancel} />
        <View className="flex-1">
          <PrimaryButton tone="violet" label="Save account" onPress={save} />
        </View>
      </View>
    </Card>
  );
}

function AmountEditor({
  accounts,
  initialKind,
  entry,
  done,
}: {
  accounts: Account[];
  initialKind: Entry["kind"];
  entry?: Entry;
  done: () => void;
}) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const [kind, setKind] = useState(entry?.kind ?? initialKind);
  const [source, setSource] = useState(entry?.account ?? accounts[0]?.id);
  const [destination, setDestination] = useState(
    entry?.destination ?? undefined,
  );
  const account = accounts.find(({ id }) => id === source);
  const target = accounts.find(({ id }) => id === destination);
  const crossCurrency =
    kind === "Transfer" && target && account?.currency !== target.currency;
  const [amount, setAmount] = useState(() =>
    entry && account ? inputAmount(entry.amount, account.currency) : "",
  );
  const [received, setReceived] = useState(() =>
    entry?.received && target
      ? inputAmount(entry.received, target.currency)
      : "",
  );
  const [note, setNote] = useState(entry?.note ?? "");
  const [category, setCategory] = useState(entry?.category ?? "");
  const [categoryLists, setCategoryLists] = useState(() => readCategories(db));
  const [categoryName, setCategoryName] = useState<string>();
  const [categoryError, setCategoryError] = useState("");
  const [error, setError] = useState("");
  function createCategory() {
    if (kind === "Transfer" || !categoryName?.trim()) return;
    try {
      setCategory(addCategory(db, kind, categoryName));
      setCategoryLists(readCategories(db));
      setCategoryName(undefined);
      setCategoryError("");
    } catch {
      setCategoryError("Couldn’t save this category. Try again.");
    }
  }
  function save() {
    if (!account) return setError("Pick an account.");
    const parsed = parseAmount(amount, account.currency);
    if (parsed === null || parsed <= 0)
      return setError("Enter a positive amount with valid currency precision.");
    let credited: number | null = null;
    if (kind === "Transfer") {
      if (!target || target.id === account.id)
        return setError("Pick a different destination account.");
      credited = crossCurrency
        ? parseAmount(received, target.currency)
        : parsed;
      if (credited === null || credited <= 0)
        return setError(
          "Enter the positive amount received by the destination account.",
        );
    }
    try {
      saveEntry(
        db,
        {
          kind,
          account: account.id,
          destination: kind === "Transfer" ? (target?.id ?? null) : null,
          amount: parsed,
          received: credited,
          note: note.trim(),
          category: kind === "Transfer" ? null : category || null,
        },
        entry?.id,
      );
    } catch {
      setError("Couldn’t save the entry.");
      return;
    }
    done();
  }
  function remove() {
    if (!entry) return;
    Alert.alert(
      "Delete entry?",
      "This updates the affected account balances.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            try {
              db.runSync("DELETE FROM money_entries WHERE id = ?", entry.id);
            } catch {
              setError("Couldn’t delete the entry.");
              return;
            }
            done();
          },
        },
      ],
    );
  }
  const Icon =
    kind === "Income"
      ? ArrowDownLeft
      : kind === "Expense"
        ? ArrowUpRight
        : ArrowLeftRight;
  return (
    <Card>
      <View className="flex-row items-center gap-3">
        <IconTile
          tone={
            kind === "Income"
              ? "olive"
              : kind === "Expense"
                ? "peach"
                : "lavender"
          }
        >
          <Icon size={21} color={colors.ink} />
        </IconTile>
        <Copy size={22} strong>
          {entry ? "Edit" : "New"} {kind.toLowerCase()}
        </Copy>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {kinds.map((value) => (
          <Choice
            key={value}
            label={value}
            selected={value === kind}
            onPress={() => {
              if (kind === value) return;
              setCategory("");
              setCategoryName(undefined);
              setCategoryError("");
              setKind(value);
            }}
          />
        ))}
      </View>
      <Copy strong>{kind === "Transfer" ? "From account" : "Account"}</Copy>
      <View className="flex-row flex-wrap gap-2">
        {accounts.map((item) => (
          <Choice
            key={item.id}
            label={`${item.name} · ${item.currency}`}
            selected={item.id === source}
            onPress={() => {
              if (item.currency !== account?.currency) setAmount("");
              setSource(item.id);
              if (item.id === destination) setDestination(undefined);
            }}
          />
        ))}
      </View>
      {kind === "Transfer" && (
        <View className="gap-2">
          <Copy strong>To account</Copy>
          <View className="flex-row flex-wrap gap-2">
            {accounts
              .filter(({ id }) => id !== source)
              .map((item) => (
                <Choice
                  key={item.id}
                  label={`${item.name} · ${item.currency}`}
                  selected={item.id === destination}
                  onPress={() => {
                    if (item.currency !== target?.currency) setReceived("");
                    setDestination(item.id);
                  }}
                />
              ))}
          </View>
          {accounts.length < 2 && (
            <Copy muted>Add another account to transfer money.</Copy>
          )}
        </View>
      )}
      {account && (
        <AmountField
          label={kind === "Transfer" ? "Amount sent" : "Amount"}
          value={amount}
          change={setAmount}
          currency={account.currency}
        />
      )}
      {crossCurrency && (
        <AmountField
          label="Amount received"
          value={received}
          change={setReceived}
          currency={target.currency}
        />
      )}
      {kind !== "Transfer" && (
        <View className="gap-2">
          <Copy strong>Category</Copy>
          <View className="flex-row flex-wrap gap-2">
            <Choice
              label="Uncategorized"
              selected={!category}
              onPress={() => setCategory("")}
            />
            {[
              ...new Set([
                ...categoryLists[kind],
                ...(category ? [category] : []),
              ]),
            ].map((value) => (
              <Choice
                key={value}
                label={value}
                selected={category === value}
                onPress={() => setCategory(value)}
              />
            ))}
          </View>
          {categoryName === undefined ? (
            <View className="self-start">
              <Action
                label="New category"
                icon={<Plus size={16} color={colors.ink} />}
                onPress={() => setCategoryName("")}
              />
            </View>
          ) : (
            <View
              className="gap-2 rounded-2xl p-3"
              style={{ backgroundColor: colors.background }}
            >
              <Field
                label="Category name"
                value={categoryName}
                change={setCategoryName}
                maxLength={60}
                placeholder={
                  kind === "Income" ? "e.g. Side project" : "e.g. Subscriptions"
                }
              />
              {!!categoryError && (
                <View accessibilityRole="alert">
                  <Copy>{categoryError}</Copy>
                </View>
              )}
              <View className="flex-row items-center gap-2">
                <Action
                  label="Cancel category"
                  onPress={() => {
                    setCategoryName(undefined);
                    setCategoryError("");
                  }}
                />
                <View className="flex-1">
                  <PrimaryButton
                    tone="violet"
                    label="Add category"
                    disabled={!categoryName.trim()}
                    onPress={createCategory}
                  />
                </View>
              </View>
            </View>
          )}
        </View>
      )}
      <Field
        label="Note (optional)"
        value={note}
        change={setNote}
        placeholder="What was this for?"
      />
      {!!error && (
        <View accessibilityRole="alert">
          <Copy>{error}</Copy>
        </View>
      )}
      <View className="flex-row items-center gap-3">
        <Action label="Cancel" onPress={done} />
        <View className="flex-1">
          <PrimaryButton
            tone="violet"
            label={entry ? "Save changes" : `Save ${kind.toLowerCase()}`}
            onPress={save}
          />
        </View>
      </View>
      {entry && <Action label="Delete entry" onPress={remove} />}
    </Card>
  );
}

function inputAmount(amount: number, currency: Currency) {
  const value = BigInt(amount);
  return currency === "KHR"
    ? String(value)
    : `${value / 100n}.${String(value % 100n).padStart(2, "0")}`;
}

export function MoneyScreen() {
  const db = useSQLiteContext();
  const { entryKind } = useLocalSearchParams<{ entryKind?: string }>();
  const [selection, setSelection] = useState<Currency>();
  const [data, setData] = useState<ReturnType<typeof readMoney>>();
  const [error, setError] = useState(false);
  const [editor, setEditor] = useState<"Account" | Entry["kind"] | Entry>();
  const load = useCallback(() => {
    try {
      setData(readMoney(db));
      setError(false);
    } catch {
      setError(true);
    }
  }, [db]);
  useFocusEffect(load);
  useFocusEffect(
    useCallback(() => {
      if (
        entryKind === "Income" ||
        entryKind === "Expense" ||
        entryKind === "Transfer"
      ) {
        setEditor(entryKind);
        router.setParams({ entryKind: undefined });
      }
    }, [entryKind]),
  );
  const accounts = data?.accounts ?? [];
  const requestedEntry = editor !== undefined && editor !== "Account";
  function done() {
    setEditor(undefined);
    load();
  }
  return (
    <Page navigation>
      <View className="gap-5">
        <Copy size={38} strong>
          Money
        </Copy>
        {!!error && (
          <Action label="Couldn’t load money. Retry" onPress={load} />
        )}
        {editor === "Account" || (requestedEntry && accounts.length === 0) ? (
          <AccountEditor
            cancel={done}
            done={() => {
              load();
              if (!requestedEntry) setEditor(undefined);
            }}
          />
        ) : requestedEntry ? (
          <AmountEditor
            accounts={accounts}
            initialKind={typeof editor === "string" ? editor : editor.kind}
            entry={typeof editor === "object" ? editor : undefined}
            done={done}
          />
        ) : (
          <MoneyDashboard
            data={data}
            selection={selection}
            setSelection={setSelection}
            addAccount={() => setEditor("Account")}
            addEntry={setEditor}
            editEntry={setEditor}
          />
        )}
      </View>
    </Page>
  );
}
