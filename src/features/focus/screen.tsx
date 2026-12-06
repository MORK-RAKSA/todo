import { Alert } from "../../components/ui/alert";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  Platform,
  Modal,
  ScrollView,
  Pressable,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "../../database/provider";
import * as Haptics from "expo-haptics";
import {
  Settings2,
  Coffee,
  BellRing,
  Check,
  Volume2,
  VolumeX,
  Vibrate,
  X,
  Minus,
  Plus,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react-native";
import { IconTile, PrimaryButton } from "../../components/feature-controls";
import Svg, { Circle } from "react-native-svg";
import { Action, Card, Copy, Page } from "../../components/ui";
import { useTheme } from "../../theme/appearance";
import {
  durations,
  completionOptions,
  readCompletionAlert,
  readSessionCount,
  type CompletionAlert,
  nextPhase,
  remainingMs,
  readDurations,
  parseDuration,
  type Phase,
} from "./model";

import { allowFocusSound, previewFocusSound, updateFocusSound } from "./alerts";

type Session = {
  id: number;
  phase: Phase;
  duration: number;
  remaining: number;
  deadline: number | null;
  cycle: number;
  finished: number | null;
};
const supportsVibration =
  Platform.OS !== "web" ||
  (typeof navigator !== "undefined" && typeof navigator.vibrate === "function");

function availableAlert(alert: CompletionAlert): CompletionAlert {
  if (supportsVibration) return alert;
  return alert === "Both" ? "Sound" : alert === "Vibration" ? "Silent" : alert;
}

const ring = 2 * Math.PI * 100;
export function FocusScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const dial = Math.min(262, width - 88);
  const [active, setActive] = useState<Session | null>(null);
  const [last, setLast] = useState<Session | null>(null);
  const [showFinished, setShowFinished] = useState(false);
  const [sessionCount, setSessionCount] = useState(4);
  const [draftCount, setDraftCount] = useState(4);
  const [today, setToday] = useState({ count: 0, minutes: 0 });
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState(false);
  const [settings, setSettings] = useState(durations);
  const [draft, setDraft] = useState<Record<Phase, string>>();
  const [alert, setAlert] = useState<CompletionAlert>(
    availableAlert("Vibration"),
  );
  const [draftAlert, setDraftAlert] = useState<CompletionAlert>(
    availableAlert("Vibration"),
  );
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [soundError, setSoundError] = useState(false);
  const shouldPlaySound = alert === "Sound" || alert === "Both";
  const previousDeadline = useRef<number | null>(null);
  const vibration = useRef(supportsVibration);
  const [settingsError, setSettingsError] = useState("");
  const phases = Object.keys(durations) as Phase[];
  async function saveDurations() {
    if (!draft || saving) return;
    const focus = parseDuration(draft.Focus);
    const shortBreak = parseDuration(draft["Short break"]);
    const longBreak = parseDuration(draft["Long break"]);
    if (focus === null || shortBreak === null || longBreak === null) {
      setSettingsError("Enter whole minutes from 1 to 180.");
      return;
    }
    const value = {
      Focus: focus,
      "Short break": shortBreak,
      "Long break": longBreak,
    };
    setSaving(true);
    try {
      if (
        (draftAlert === "Sound" || draftAlert === "Both") &&
        !(await allowFocusSound())
      ) {
        setSettingsError(
          Platform.OS === "web"
            ? "This browser could not enable timer sound."
            : "Allow notifications in iOS Settings to enable sound.",
        );
        return;
      }
      db.runSync(
        "INSERT INTO preferences (key,value) VALUES ('focus_durations',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
        JSON.stringify({ ...value, alert: draftAlert, sessions: draftCount }),
      );
      setSettings(value);
      setSessionCount(draftCount);
      vibration.current = draftAlert === "Vibration" || draftAlert === "Both";
      setAlert(draftAlert);
      setDraft(undefined);
    } catch {
      setSettingsError("Couldn’t save timer settings.");
    } finally {
      setSaving(false);
    }
  }
  const refresh = useCallback(() => {
    const time = Date.now();
    setNow(time);
    try {
      const elapsed = db.getFirstSync<{ deadline: number }>(
        "SELECT deadline FROM focus_sessions WHERE finished IS NULL AND deadline <= ?",
        time,
      );
      const result = db.runSync(
        "UPDATE focus_sessions SET finished = deadline, remaining = 0, deadline = NULL WHERE finished IS NULL AND deadline <= ?",
        time,
      );
      setActive(
        db.getFirstSync<Session>(
          "SELECT * FROM focus_sessions WHERE finished IS NULL",
        ),
      );
      setLast(
        db.getFirstSync<Session>(
          "SELECT * FROM focus_sessions WHERE finished IS NOT NULL AND id > COALESCE((SELECT CAST(value AS INTEGER) FROM preferences WHERE key = 'focus_cycle_reset'),0) ORDER BY id DESC LIMIT 1",
        ),
      );
      if (result.changes) setShowFinished(true);
      const midnight = new Date(time);
      midnight.setHours(0, 0, 0, 0);
      const stats = db.getFirstSync<{ count: number; duration: number }>(
        "SELECT COUNT(*) AS count, COALESCE(SUM(duration),0) AS duration FROM focus_sessions WHERE phase = 'Focus' AND finished BETWEEN ? AND ?",
        midnight.getTime(),
        time,
      );
      setToday({
        count: stats?.count ?? 0,
        minutes: Math.round((stats?.duration ?? 0) / 60_000),
      });
      setError(false);
      if (
        result.changes &&
        vibration.current &&
        elapsed &&
        time - elapsed.deadline < 4000 &&
        AppState.currentState === "active"
      )
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
    } catch {
      setError(true);
    }
  }, [db]);
  useFocusEffect(
    useCallback(() => {
      try {
        const value = db.getFirstSync<{ value: string }>(
          "SELECT value FROM preferences WHERE key='focus_durations'",
        )?.value;
        const completion = availableAlert(readCompletionAlert(value));
        vibration.current = completion === "Vibration" || completion === "Both";
        setSettings(readDurations(value));
        setSessionCount(readSessionCount(value));
        setAlert(completion);
        refresh();
        setHydrated(true);
      } catch {
        setError(true);
      }
      const appState = AppState.addEventListener("change", (state) => {
        if (state === "active") refresh();
      });
      return () => appState.remove();
    }, [db, refresh]),
  );
  const deadline = active?.deadline ?? null;
  useEffect(() => {
    if (!hydrated) return;
    const previous = previousDeadline.current;
    previousDeadline.current = deadline;
    if (deadline === null && previous !== null && previous <= Date.now())
      return;
    let live = true;
    void updateFocusSound(deadline, shouldPlaySound)
      .then(() => {
        if (live) setSoundError(false);
      })
      .catch(() => {
        if (live) setSoundError(true);
      });
    return () => {
      live = false;
    };
  }, [deadline, hydrated, shouldPlaySound]);
  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => {
      const time = Date.now();
      if (time >= deadline) refresh();
      else setNow(time);
    }, 250);
    return () => clearInterval(timer);
  }, [deadline, refresh]);
  const next = last
    ? nextPhase(last.phase, last.cycle, sessionCount)
    : { phase: "Focus" as const, cycle: 0 };
  const phase = active?.phase ?? next.phase;
  const duration = active?.duration ?? settings[phase] * 60_000;
  const remaining = active
    ? remainingMs(active.deadline, active.remaining, now)
    : duration;
  const seconds = Math.ceil(remaining / 1000);
  function toggle() {
    setShowFinished(false);
    try {
      if (Platform.OS === "web" && shouldPlaySound && !active?.deadline) {
        void allowFocusSound().then((enabled) => setSoundError(!enabled));
      }
      const time = Date.now();
      if (!active)
        db.runSync(
          "INSERT INTO focus_sessions (phase,duration,remaining,deadline,cycle) VALUES (?,?,?,?,?)",
          phase,
          duration,
          duration,
          time + duration,
          next.cycle,
        );
      else if (active.deadline === null)
        db.runSync(
          "UPDATE focus_sessions SET deadline = ? WHERE id = ? AND deadline IS NULL AND finished IS NULL",
          time + active.remaining,
          active.id,
        );
      else
        db.runSync(
          "UPDATE focus_sessions SET remaining = ?, deadline = NULL WHERE id = ? AND deadline > ? AND finished IS NULL",
          active.deadline - time,
          active.id,
          time,
        );
      refresh();
    } catch {
      setError(true);
    }
  }
  function reset() {
    if (!active) return;
    try {
      db.runSync(
        "DELETE FROM focus_sessions WHERE id = ? AND finished IS NULL AND (deadline IS NULL OR deadline > ?)",
        active.id,
        Date.now(),
      );
      refresh();
    } catch {
      setError(true);
    }
  }
  function resetCycle() {
    Alert.alert(
      "Reset focus cycle?",
      "The current timer stops and the cycle returns to session one. Today’s totals stay saved.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset cycle",
          style: "destructive",
          onPress: () => {
            try {
              db.withTransactionSync(() => {
                db.runSync("DELETE FROM focus_sessions WHERE finished IS NULL");
                db.runSync(
                  "INSERT INTO preferences (key,value) SELECT 'focus_cycle_reset',CAST(COALESCE(MAX(id),0) AS TEXT) FROM focus_sessions WHERE finished IS NOT NULL ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                );
              });
              setShowFinished(false);
              setDraft(undefined);
              refresh();
            } catch {
              setError(true);
            }
          },
        },
      ],
    );
  }
  const cycle = Math.min(active?.cycle ?? next.cycle, sessionCount - 1);
  const playing = deadline !== null;
  const control = active ? (playing ? "Pause" : "Resume") : "Start";
  const PhaseIcon = phase === "Focus" ? Timer : Coffee;
  return (
    <Page navigation>
      <View className="gap-5">
        <View className="flex-row items-center justify-between">
          <Copy size={38} strong>
            Focus
          </Copy>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Timer settings"
            onPress={() => {
              setSettingsError("");
              setDraftAlert(alert);
              setDraftCount(sessionCount);
              setDraft(
                draft
                  ? undefined
                  : {
                      Focus: String(settings.Focus),
                      "Short break": String(settings["Short break"]),
                      "Long break": String(settings["Long break"]),
                    },
              );
            }}
          >
            <IconTile tone="lavender">
              <Settings2 size={22} color={colors.ink} />
            </IconTile>
          </Pressable>
        </View>
        {draft && (
          <Modal
            visible
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={() => {
              if (!saving) setDraft(undefined);
            }}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: 22,
                paddingTop: 24,
                paddingBottom: 56,
                gap: 16,
              }}
              style={{ backgroundColor: colors.background }}
            >
              <View className="flex-row items-center justify-between gap-3">
                <Copy size={25} strong>
                  Focus settings
                </Copy>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close settings"
                  disabled={saving}
                  className="h-11 w-11 items-center justify-center rounded-full"
                  style={{ backgroundColor: colors.surface }}
                  onPress={() => setDraft(undefined)}
                >
                  <X size={20} color={colors.ink} />
                </Pressable>
              </View>
              <Card>
                <View className="flex-row items-center justify-between gap-2">
                  <Copy strong>Sessions per cycle</Copy>
                  <View className="flex-row items-center gap-1">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remove a session"
                      disabled={draftCount <= 1}
                      onPress={() =>
                        setDraftCount((count) => Math.max(1, count - 1))
                      }
                      className="h-11 w-11 items-center justify-center rounded-full"
                      style={{ backgroundColor: colors.background }}
                    >
                      <Minus size={18} color={colors.ink} />
                    </Pressable>
                    <Copy strong>{draftCount}</Copy>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Add a session"
                      disabled={draftCount >= 12}
                      onPress={() =>
                        setDraftCount((count) => Math.min(12, count + 1))
                      }
                      className="h-11 w-11 items-center justify-center rounded-full"
                      style={{ backgroundColor: colors.background }}
                    >
                      <Plus size={18} color={colors.ink} />
                    </Pressable>
                  </View>
                </View>
                {active && (
                  <Copy muted size={13}>
                    Changes apply to your next session.
                  </Copy>
                )}
                {phases.map((item) => (
                  <View
                    key={item}
                    className="flex-row items-center justify-between gap-3"
                  >
                    <Copy strong>{item}</Copy>
                    <View className="flex-row items-center gap-2">
                      <TextInput
                        accessibilityLabel={`${item} minutes`}
                        value={draft[item]}
                        onChangeText={(value) =>
                          setDraft({ ...draft, [item]: value })
                        }
                        keyboardType="number-pad"
                        className="min-h-11 w-20 rounded-xl px-3 text-base"
                        maxLength={3}
                        style={{
                          color: colors.ink,
                          backgroundColor: colors.surface,
                        }}
                      />
                      <Copy muted size={13}>
                        min
                      </Copy>
                    </View>
                  </View>
                ))}
                <Copy strong>When the timer ends</Copy>
                <View className="flex-row justify-between gap-2">
                  {completionOptions.map((choice) => {
                    const unavailable =
                      !supportsVibration &&
                      (choice === "Vibration" || choice === "Both");
                    const Icon =
                      choice === "Silent"
                        ? VolumeX
                        : choice === "Sound"
                          ? Volume2
                          : choice === "Vibration"
                            ? Vibrate
                            : BellRing;
                    return (
                      <Pressable
                        key={choice}
                        accessibilityRole="button"
                        accessibilityLabel={choice}
                        aria-pressed={choice === draftAlert}
                        disabled={saving || unavailable}
                        onPress={() => setDraftAlert(choice)}
                        className="min-h-11 flex-1 items-center justify-center rounded-xl"
                        style={{
                          opacity: unavailable ? 0.4 : 1,
                          backgroundColor:
                            choice === draftAlert
                              ? colors.lavender
                              : colors.background,
                        }}
                      >
                        <Icon size={20} color={colors.ink} />
                      </Pressable>
                    );
                  })}
                </View>
                {Platform.OS === "web" &&
                  (draftAlert === "Sound" || draftAlert === "Both") && (
                    <Copy muted size={12}>
                      Keep Routine open with the screen awake and media volume
                      up.
                    </Copy>
                  )}
                {!supportsVibration && (
                  <Copy muted size={12}>
                    Vibration is unavailable in this browser. Choose Sound for
                    an audible alert.
                  </Copy>
                )}
                {(draftAlert === "Vibration" || draftAlert === "Both") && (
                  <Copy muted size={12}>
                    {Platform.OS === "web"
                      ? "Vibration depends on your browser and device."
                      : "Vibration plays while Routine is open."}
                  </Copy>
                )}
                {Platform.OS === "web" &&
                  (draftAlert === "Sound" || draftAlert === "Both") && (
                    <Action
                      label="Test sound"
                      onPress={() => {
                        void previewFocusSound().then((enabled) =>
                          setSettingsError(
                            enabled
                              ? ""
                              : "This browser could not play the test sound.",
                          ),
                        );
                      }}
                    />
                  )}
                {!!settingsError && (
                  <View accessibilityRole="alert">
                    <Copy>{settingsError}</Copy>
                  </View>
                )}
              </Card>
              <View className="flex-row items-center gap-2">
                <View className="flex-1">
                  <Action
                    label="Reset cycle"
                    disabled={saving}
                    onPress={resetCycle}
                  />
                </View>
                <View className="flex-1">
                  <PrimaryButton
                    tone="violet"
                    label={saving ? "Saving…" : "Save settings"}
                    onPress={() => void saveDurations()}
                  />
                </View>
              </View>
            </ScrollView>
          </Modal>
        )}
        {soundError && (
          <Copy muted size={13}>
            {Platform.OS === "web"
              ? "Timer sound is unavailable. Try saving Sound again in Timer settings."
              : "The completion sound could not be scheduled. Check iOS notification settings."}
          </Copy>
        )}
        <View
          className="gap-5 rounded-[32px] p-5"
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.line,
          }}
        >
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <View className="flex-row items-center gap-2">
              <PhaseIcon size={20} color={colors.accent} />
              <Text className="text-lg font-bold" style={{ color: colors.ink }}>
                {phase}
              </Text>
            </View>
            {showFinished && !active ? (
              <View
                accessible
                accessibilityLabel="Session complete"
                className="h-10 w-10 items-center justify-center rounded-full"
                style={{ backgroundColor: colors.olive }}
              >
                <Check size={21} color={colors.ink} />
              </View>
            ) : (
              <Text
                className="rounded-full px-3 py-2 text-xs font-semibold"
                style={{
                  color: colors.ink,
                  backgroundColor: colors.background,
                }}
              >
                {playing
                  ? "In progress"
                  : active
                    ? "Paused"
                    : showFinished
                      ? ""
                      : "Ready"}
              </Text>
            )}
          </View>
          <View className="items-center">
            <View
              className="items-center justify-center"
              style={{ width: dial, height: dial }}
            >
              <Svg
                width={dial}
                height={dial}
                viewBox="0 0 244 244"
                style={{ position: "absolute" }}
                accessible={false}
              >
                <Circle
                  cx={122}
                  cy={122}
                  r={115}
                  fill="none"
                  stroke={colors.line}
                  strokeWidth={2}
                  strokeDasharray="2 10"
                />
                <Circle
                  cx={122}
                  cy={122}
                  r={100}
                  fill="none"
                  stroke={colors.line}
                  strokeWidth={9}
                />
                {!!active && (
                  <Circle
                    cx={122}
                    cy={122}
                    r={100}
                    fill="none"
                    stroke={colors.accent}
                    strokeWidth={9}
                    strokeLinecap="round"
                    strokeDasharray={[ring, ring]}
                    strokeDashoffset={ring * Math.min(1, remaining / duration)}
                    rotation={-90}
                    origin="122, 122"
                  />
                )}
              </Svg>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={{
                  color: colors.ink,
                  fontWeight: "700",
                  fontSize: 57,
                  fontVariant: ["tabular-nums"],
                  maxWidth: "75%",
                }}
              >
                {String(Math.floor(seconds / 60)).padStart(2, "0")}:
                {String(seconds % 60).padStart(2, "0")}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 14 }}>
                Session {cycle + 1} of {sessionCount}
              </Text>
            </View>
            <View
              className="mt-2 w-full max-w-[260px] flex-row gap-1"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              {Array.from({ length: sessionCount }, (_, step) => step).map(
                (step) => (
                  <View
                    key={step}
                    className="h-1.5 flex-1 rounded-full"
                    style={{
                      backgroundColor:
                        step <= cycle ? colors.accent : colors.line,
                    }}
                  />
                ),
              )}
            </View>
          </View>
          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <PrimaryButton
                label={control}
                onPress={toggle}
                icon={
                  playing ? (
                    <Pause size={18} color="#302820" />
                  ) : (
                    <Play size={18} color="#302820" />
                  )
                }
              />
            </View>
            {active && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reset current timer"
                onPress={reset}
                className="h-14 w-14 items-center justify-center rounded-full"
                style={{ backgroundColor: colors.background }}
              >
                <RotateCcw size={21} color={colors.ink} />
              </Pressable>
            )}
          </View>
          {error && <Action label="Reload timer" onPress={refresh} />}
        </View>
        <Card tone="olive">
          <Copy size={18} strong>
            Today’s focus
          </Copy>
          <View className="flex-row gap-6">
            <View className="flex-1">
              <Copy size={24} strong>
                {today.minutes} min
              </Copy>
              <Copy muted size={13}>
                Focused time
              </Copy>
            </View>
            <View className="flex-1">
              <Copy size={24} strong>
                {today.count}
              </Copy>
              <Copy muted size={13}>
                Sessions finished
              </Copy>
            </View>
          </View>
        </Card>
      </View>
    </Page>
  );
}
