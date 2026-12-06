import { Pressable, Text, View } from "react-native";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronRight,
  Plus,
  Wallet,
} from "lucide-react-native";
import { Card, Copy } from "../../components/ui";
import { IconTile, PrimaryButton } from "../../components/feature-controls";
import { useTheme } from "../../theme/appearance";
import { formatAmount, type Currency } from "./amount";
import { type Entry, type readMoney } from "./repository";

const actions = [
  { kind: "Income", icon: ArrowDownLeft, tone: "olive" },
  { kind: "Expense", icon: ArrowUpRight, tone: "peach" },
  { kind: "Transfer", icon: ArrowLeftRight, tone: "lavender" },
] as const;

export function MoneyDashboard({
  data,
  selection,
  setSelection,
  addAccount,
  addEntry,
  editEntry,
}: {
  data?: ReturnType<typeof readMoney>;
  selection?: Currency;
  setSelection: (currency: Currency) => void;
  addAccount: () => void;
  addEntry: (kind: Entry["kind"]) => void;
  editEntry: (entry: Entry) => void;
}) {
  const { colors } = useTheme();
  const accounts = data?.accounts ?? [];
  const currencies = (["USD", "KHR"] as const).filter((value) =>
    accounts.some((account) => account.currency === value),
  );
  const currency =
    selection && currencies.includes(selection) ? selection : currencies[0];
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const currentAccounts = accounts.filter(
    (account) => account.currency === currency,
  );
  const balance = currentAccounts.reduce(
    (total, account) => total + (data?.balances.get(account.id) ?? 0n),
    0n,
  );
  const entries =
    data?.entries.filter(
      (entry) =>
        accountById.get(entry.account)?.currency === currency ||
        (entry.destination !== null &&
          accountById.get(entry.destination)?.currency === currency),
    ) ?? [];
  let income = 0n,
    expenses = 0n;
  for (const entry of entries) {
    if (entry.kind === "Income") income += BigInt(entry.amount);
    if (entry.kind === "Expense") expenses += BigInt(entry.amount);
  }

  return (
    <>
      <View
        className="gap-4 rounded-[32px] p-5"
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.line,
        }}
      >
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            <Wallet size={20} color={colors.accent} />
            <Text className="font-semibold" style={{ color: colors.ink }}>
              Total balance
            </Text>
          </View>
          <View className="flex-row gap-1">
            {currencies.map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: currency === value }}
                onPress={() => setSelection(value)}
                className="min-h-11 justify-center rounded-full px-3"
                style={{
                  backgroundColor:
                    currency === value ? colors.lavender : colors.background,
                }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: colors.ink }}
                >
                  {value}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        {currency ? (
          <>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{
                color: colors.ink,
                fontSize: 42,
                fontWeight: "700",
                fontVariant: ["tabular-nums"],
              }}
            >
              {formatAmount(balance, currency)}
            </Text>
            <View className="flex-row flex-wrap gap-3">
              <View
                className="min-w-[110px] flex-1 rounded-2xl p-3"
                style={{ backgroundColor: colors.background }}
              >
                <Text style={{ color: colors.muted, fontSize: 13 }}>
                  Income · all time
                </Text>
                <Text style={{ color: colors.ink, fontWeight: "700" }}>
                  {formatAmount(income, currency)}
                </Text>
              </View>
              <View
                className="min-w-[110px] flex-1 rounded-2xl p-3"
                style={{ backgroundColor: colors.background }}
              >
                <Text style={{ color: colors.accent, fontSize: 13 }}>
                  Expenses · all time
                </Text>
                <Text style={{ color: colors.ink, fontWeight: "700" }}>
                  {formatAmount(expenses, currency)}
                </Text>
              </View>
            </View>
          </>
        ) : (
          <>
            <Text className="text-2xl font-bold" style={{ color: colors.ink }}>
              Add your first account
            </Text>
            <Text style={{ color: colors.muted }}>
              Track cash, bank accounts, and wallets in USD or KHR.
            </Text>
            <PrimaryButton
              label="Add account"
              onPress={addAccount}
              icon={<Plus size={18} color="#302820" />}
            />
          </>
        )}
      </View>

      <View className="flex-row gap-2">
        {actions.map(({ kind, icon: Icon, tone }) => (
          <Pressable
            key={kind}
            accessibilityRole="button"
            accessibilityLabel={kind}
            onPress={() => addEntry(kind)}
            className="min-h-[82px] flex-1 items-center justify-center gap-1 rounded-[22px] p-2"
            style={{ backgroundColor: colors[tone] }}
          >
            <Icon size={22} color={colors.ink} />
            <Copy size={13} strong>
              {kind}
            </Copy>
          </Pressable>
        ))}
      </View>

      {!!currency && (
        <View className="gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <Copy size={22} strong>
              Accounts
            </Copy>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add account"
              onPress={addAccount}
              className="min-h-11 flex-row items-center gap-1 rounded-full px-3"
              style={{ backgroundColor: colors.peach }}
            >
              <Plus size={16} color={colors.accent} />
              <Copy size={13} strong>
                Add account
              </Copy>
            </Pressable>
          </View>
          {currentAccounts.map((account) => (
            <View
              key={account.id}
              className="flex-row items-center gap-3 rounded-[20px] p-3"
              style={{ backgroundColor: colors.surface }}
            >
              <IconTile tone="olive">
                <Wallet size={20} color={colors.ink} />
              </IconTile>
              <View className="flex-1">
                <Copy strong>{account.name}</Copy>
                <Copy size={13} muted>
                  {account.currency}
                </Copy>
              </View>
              <Copy strong>
                {formatAmount(
                  data?.balances.get(account.id) ?? 0n,
                  account.currency,
                )}
              </Copy>
            </View>
          ))}
        </View>
      )}

      <View className="gap-3">
        <Copy size={22} strong>
          Activity
        </Copy>
        {entries.length ? (
          entries.map((entry) => {
            const account = accountById.get(entry.account);
            const target =
              entry.destination === null
                ? undefined
                : accountById.get(entry.destination);
            if (!account) return null;
            const { icon: Icon, tone } =
              actions.find(({ kind }) => kind === entry.kind) ?? actions[0];
            const incomingTransfer =
              entry.kind === "Transfer" &&
              target?.currency === currency &&
              account.currency !== currency;
            const amount =
              incomingTransfer && target && entry.received !== null
                ? formatAmount(BigInt(entry.received), target.currency)
                : formatAmount(BigInt(entry.amount), account.currency);
            const sign =
              entry.kind === "Transfer"
                ? ""
                : entry.kind === "Income"
                  ? "+"
                  : "−";
            const date = new Date(entry.created).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            });
            return (
              <Pressable
                key={entry.id}
                accessibilityRole="button"
                accessibilityHint="Edit entry"
                onPress={() => editEntry(entry)}
                className="min-h-16 flex-row items-center gap-2 rounded-[20px] p-3"
                style={{ backgroundColor: colors.surface }}
              >
                <IconTile tone={tone}>
                  <Icon size={19} color={colors.ink} />
                </IconTile>
                <View className="flex-1">
                  <Copy strong>
                    {entry.note || entry.category || entry.kind}
                  </Copy>
                  <Copy muted size={12}>
                    {target ? `${account.name} → ${target.name}` : account.name}{" "}
                    · {date}
                    {entry.note && entry.category ? ` · ${entry.category}` : ""}
                  </Copy>
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Copy size={14} strong>
                    {sign}
                    {amount}
                  </Copy>
                </View>
                <ChevronRight size={15} color={colors.muted} />
              </Pressable>
            );
          })
        ) : (
          <Card>
            <Copy muted>Income, expenses, and transfers will appear here.</Copy>
          </Card>
        )}
      </View>
    </>
  );
}
