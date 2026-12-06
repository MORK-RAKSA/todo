import { WATER_GOAL_ML, WaterProgress } from "./progress";
import { addReminderTime } from "./model";
import { useCallback, useState } from "react";
import { AppState, Platform, Pressable, TextInput, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  Bell,
  ChevronLeft,
  Clock3,
  Droplet,
  Plus,
  X,
} from "lucide-react-native";
import { useSQLiteContext } from "../../database/provider";
import { Alert } from "../../components/ui/alert";
import { Action, Card, Copy, Page } from "../../components/ui";
import { IconTile, PrimaryButton } from "../../components/feature-controls";
import { useTheme } from "../../theme/appearance";
import { dayKey } from "../today/dates";
import { clockLabel, dateAtMinute } from "../planner/calendar";
import { NativeDatePicker } from "../../components/ui/native-date-picker";
import { loadWaterTimes, saveWaterTimes } from "./reminders";

type Drink = { id: number; amount: number | null; created: number };
export function WaterScreen() {
  const db = useSQLiteContext();
  const { quick } = useLocalSearchParams<{ quick?: string }>();
  const { colors } = useTheme();
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [times, setTimes] = useState<number[]>([]);
  const [picking, setPicking] = useState<number | "new">();
  const [drinkPicker, setDrinkPicker] = useState(false);
  const [drinkTime, setDrinkTime] = useState<Date>();
  const [savedTimes, setSavedTimes] = useState<number[]>([]);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const total = drinks.reduce((sum, item) => sum + (item.amount ?? 0), 0);
  const refresh = useCallback(() => {
    setDrinks(
      db.getAllSync<Drink>(
        "SELECT id, amount, created FROM water_entries WHERE day=? ORDER BY created DESC, id DESC",
        dayKey(new Date()),
      ),
    );
  }, [db]);
  useFocusEffect(
    useCallback(() => {
      try {
        refresh();
      } catch {
        setMessage("Couldn’t load water tracking.");
      }
      let focused = true;
      void loadWaterTimes()
        .then((items) => {
          if (!focused) return;
          setTimes(items);
          setSavedTimes(items);
        })
        .catch(() => {
          if (focused) setMessage("Couldn’t read water reminders.");
        });
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active")
          try {
            refresh();
          } catch {
            setMessage("Couldn’t refresh today’s log.");
          }
      });
      return () => {
        focused = false;
        subscription.remove();
      };
    }, [refresh]),
  );
  function add(amount: number) {
    if (!Number.isInteger(amount) || amount < 1 || amount > 3000)
      return setMessage("Enter a whole amount from 1 to 3,000 mL.");
    try {
      const now = drinkTime ?? new Date();
      if (now.getTime() > Date.now())
        return setMessage("Choose a time that has already passed.");
      db.runSync(
        "INSERT INTO water_entries (day,amount,created) VALUES (?,?,?)",
        dayKey(now),
        amount,
        now.getTime(),
      );
      setCustom("");
      setDrinkTime(undefined);
      setMessage("");
      refresh();
      if (quick === "1" && router.canGoBack()) router.back();
    } catch {
      setMessage("Couldn’t save the drink.");
    }
  }
  async function saveReminders(parsed: number[]) {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await saveWaterTimes(parsed))) {
        setMessage(
          Platform.OS === "web"
            ? "Water notifications are available in the native iOS app."
            : "Allow notifications in iOS Settings to schedule water reminders.",
        );
        return;
      }
      setTimes(parsed);
      setSavedTimes(parsed);
      setMessage(
        parsed.length
          ? "Daily reminders scheduled."
          : "Daily reminders turned off.",
      );
    } catch {
      setMessage("Couldn’t update reminders. Try again.");
      try {
        setSavedTimes(await loadWaterTimes());
      } catch {
        /* retain last known schedule */
      }
    } finally {
      setBusy(false);
    }
  }
  const inputStyle = { backgroundColor: colors.surface, color: colors.ink };
  return (
    <Page navigation>
      <View className="gap-4">
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
          >
            <IconTile tone="lavender">
              <ChevronLeft size={24} color={colors.ink} />
            </IconTile>
          </Pressable>
          <Copy size={36} strong>
            {quick === "1" ? "Log a drink" : "Water"}
          </Copy>
        </View>
        <Card>
          <Copy strong size={22}>
            Today’s water
          </Copy>
          <Copy strong size={33}>
            {total.toLocaleString()} mL
          </Copy>
          <Copy muted>
            Daily goal · 2 L ({WATER_GOAL_ML.toLocaleString()} mL)
          </Copy>
          <WaterProgress total={total} />
          <View className="flex-row flex-wrap gap-2">
            <Action
              label={
                drinkTime
                  ? `Time · ${clockLabel(drinkTime.getHours() * 60 + drinkTime.getMinutes(), drinkTime)}`
                  : "Time · Now"
              }
              icon={<Clock3 size={17} color={colors.accent} />}
              onPress={() => setDrinkPicker(true)}
            />
            {drinkTime && (
              <Action label="Use now" onPress={() => setDrinkTime(undefined)} />
            )}
          </View>
          {drinkPicker && (
            <NativeDatePicker
              mode="time"
              title="When did you drink?"
              initial={drinkTime ?? new Date()}
              onCancel={() => setDrinkPicker(false)}
              onConfirm={(time) => {
                setDrinkPicker(false);
                if (time.getTime() > Date.now()) {
                  setMessage("Choose a time that has already passed.");
                  return;
                }
                setDrinkTime(time);
                setMessage("");
              }}
            />
          )}
          <Copy strong>Amount (required)</Copy>
          <View className="flex-row flex-wrap gap-2">
            {[150, 250, 500].map((amount) => (
              <Action
                key={amount}
                label={`${amount} mL`}
                selected={custom === String(amount)}
                onPress={() => setCustom(String(amount))}
              />
            ))}
          </View>
          <TextInput
            accessibilityLabel="Water amount in milliliters"
            value={custom}
            onChangeText={setCustom}
            keyboardType="number-pad"
            placeholder="Enter amount in mL"
            placeholderTextColor={colors.muted}
            maxLength={4}
            className="min-h-11 rounded-xl border px-3"
            style={{ ...inputStyle, borderColor: colors.line }}
          />
          <PrimaryButton
            tone="violet"
            label="Log a drink"
            icon={<Droplet size={18} color="#FFFFFF" />}
            onPress={() => add(Number(custom))}
          />
        </Card>
        {!!message && (
          <View accessibilityRole="alert">
            <Copy>{message}</Copy>
          </View>
        )}
        {quick !== "1" && (
          <>
            <Card>
              <View className="flex-row items-center gap-2">
                <Bell size={19} color={colors.ink} />
                <Copy strong>Daily reminders</Copy>
              </View>
              {Platform.OS === "web" && (
                <Copy muted size={13}>
                  Reminders appear while Routine is open and the screen is
                  awake.
                </Copy>
              )}
              <Copy size={13} muted>
                {savedTimes.length
                  ? `${savedTimes.length} scheduled daily`
                  : "Add up to six daily reminders."}
              </Copy>
              {times.map((minutes) => {
                const label = clockLabel(minutes, new Date());
                return (
                  <View
                    key={minutes}
                    className="flex-row items-center justify-between gap-2 rounded-xl px-3"
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Edit reminder at ${label}`}
                      disabled={busy}
                      onPress={() => setPicking(minutes)}
                      className="min-h-11 flex-1 flex-row items-center gap-2"
                    >
                      <Clock3 size={16} color={colors.muted} />
                      <Copy strong>{label}</Copy>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${label}`}
                      disabled={busy}
                      onPress={() =>
                        void saveReminders(
                          times.filter((item) => item !== minutes),
                        )
                      }
                      className="h-11 w-11 items-center justify-center rounded-full"
                      style={{ backgroundColor: colors.background }}
                    >
                      <X size={17} color={colors.muted} />
                    </Pressable>
                  </View>
                );
              })}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add reminder time"
                accessibilityState={{ disabled: busy || times.length >= 6 }}
                disabled={busy || times.length >= 6}
                onPress={() => setPicking("new")}
                className="min-h-12 flex-row items-center justify-center gap-2 rounded-full"
                style={{
                  backgroundColor: colors.lavender,
                  opacity: busy || times.length >= 6 ? 0.5 : 1,
                }}
              >
                <Plus size={19} color={colors.ink} />
                <Copy strong>
                  {busy ? "Updating reminders…" : "Add reminder time"}
                </Copy>
              </Pressable>
              {picking !== undefined && (
                <NativeDatePicker
                  mode="time"
                  title={
                    picking === "new"
                      ? "Add daily reminder"
                      : "Edit daily reminder"
                  }
                  initial={dateAtMinute(picking === "new" ? 540 : picking)}
                  onCancel={() => setPicking(undefined)}
                  onConfirm={(value) => {
                    const minutes = value.getHours() * 60 + value.getMinutes();
                    const next = addReminderTime(
                      times.filter((time) => time !== picking),
                      minutes,
                    );
                    setPicking(undefined);
                    void saveReminders(next);
                  }}
                />
              )}
              {savedTimes.length > 0 && (
                <Action
                  label="Turn off reminders"
                  disabled={busy}
                  onPress={() => void saveReminders([])}
                />
              )}
            </Card>
            <Card>
              <Copy strong>Today’s log</Copy>
              {drinks.length ? (
                drinks.map((item) => {
                  const amount =
                    item.amount === null ? "Water break" : `${item.amount} mL`;
                  const time = new Date(item.created).toLocaleTimeString(
                    undefined,
                    {
                      hour: "numeric",
                      minute: "2-digit",
                    },
                  );
                  return (
                    <View
                      key={item.id}
                      className="flex-row items-center justify-between gap-2"
                    >
                      <Copy>
                        {amount} · {time}
                      </Copy>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${amount} at ${time}`}
                        className="min-h-11 justify-center rounded-xl px-3"
                        style={{ backgroundColor: colors.background }}
                        onPress={() =>
                          Alert.alert(
                            "Remove this drink?",
                            `${amount} · ${time}`,
                            [
                              { text: "Cancel", style: "cancel" },
                              {
                                text: "Remove",
                                style: "destructive",
                                onPress: () => {
                                  try {
                                    db.runSync(
                                      "DELETE FROM water_entries WHERE id=?",
                                      item.id,
                                    );
                                    refresh();
                                    setMessage("");
                                  } catch {
                                    setMessage("Couldn’t remove the drink.");
                                  }
                                },
                              },
                            ],
                          )
                        }
                      >
                        <Copy size={14} strong>
                          Remove
                        </Copy>
                      </Pressable>
                    </View>
                  );
                })
              ) : (
                <Copy muted>No water logged today.</Copy>
              )}
            </Card>
          </>
        )}
      </View>
    </Page>
  );
}
