import { Alert } from "../../components/ui/alert";
import { CategoryIcon, taskCategories } from "./category";
import { PriorityTag } from "./priority";
import { useState } from "react";
import { Platform, Pressable, TextInput, View } from "react-native";
import {
  Bell,
  CalendarDays,
  Flag,
  ListTodo,
  StickyNote,
} from "lucide-react-native";
import { PrimaryButton } from "../../components/feature-controls";
import { useSQLiteContext } from "../../database/provider";
import { Action, Card, Copy } from "../../components/ui";
import { useTheme } from "../../theme/appearance";
import { dayKey, isDayKey, offsetDay } from "../today/dates";
import { clockLabel, dateAtMinute } from "../planner/calendar";
import { NativeDatePicker } from "../../components/ui/native-date-picker";
import { allowTaskAlerts, reconcileTaskAlerts } from "./reminders";
import { deleteTask, saveTask, type Task } from "./repository";

export function TaskEditor({
  task,
  initialDay,
  onDone,
}: {
  task?: Task;
  initialDay?: string;
  onDone: () => void;
}) {
  const connection = useSQLiteContext();
  const { colors } = useTheme();
  const [category, setCategory] = useState<Task["category"]>(
    task?.category ?? "General",
  );
  const [title, setTitle] = useState(task?.title ?? "");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [day, setDay] = useState(
    task ? (task.day ?? "") : (initialDay ?? dayKey(new Date())),
  );
  const [priority, setPriority] = useState<Task["priority"]>(
    task?.priority ?? "Normal",
  );
  const [start, setStart] = useState<number | null>(task?.startMinute ?? null);
  const [end, setEnd] = useState<number | null>(task?.endMinute ?? null);
  const [picker, setPicker] = useState<"date" | "start" | "end">();
  const [reminderEnabled, setReminderEnabled] = useState(
    task?.reminderMinute != null,
  );
  const reminder = reminderEnabled && day ? start : null;
  const [mode, setMode] = useState<NonNullable<Task["reminderMode"]>>(
    task?.reminderMode ?? "Sound",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const now = new Date();
  const choices = [
    { label: "Today", value: dayKey(now) },
    { label: "Tomorrow", value: dayKey(offsetDay(now, 1)) },
    { label: "No date", value: "" },
  ];
  const customDate = !choices.some(({ value }) => value === day);
  const selectedDate = day && isDayKey(day) ? new Date(`${day}T12:00:00`) : now;
  const fieldStyle = {
    color: colors.ink,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    fontSize: 16,
  };
  async function save() {
    if (saving) return;
    const normalized = title.trim();
    if (!normalized) return setError("Enter a task title.");
    if (day.trim() && !isDayKey(day.trim()))
      return setError("Enter a valid date in YYYY-MM-DD format.");
    const startMinute = day ? start : null;
    const endMinute = day ? end : null;
    if (
      endMinute !== null &&
      (startMinute === null || endMinute <= startMinute)
    )
      return setError("End time must be after the start time.");
    setSaving(true);
    try {
      if (
        day &&
        reminder !== null &&
        !task?.completed &&
        dateAtMinute(reminder, selectedDate).getTime() > now.getTime() &&
        !(await allowTaskAlerts())
      ) {
        setError(
          Platform.OS === "web"
            ? "Task notifications are available in the native iOS app."
            : "Allow notifications in iOS Settings to schedule a task reminder.",
        );
        return;
      }
      saveTask(
        connection,
        {
          title: normalized,
          category,
          notes: notes.trim(),
          day: day.trim() || null,
          priority,
          startMinute,
          endMinute,
          reminderMinute: day ? reminder : null,
          reminderMode: day && reminder !== null ? mode : null,
        },
        task?.id,
      );
      try {
        await reconcileTaskAlerts(connection);
      } catch {
        Alert.alert(
          "Task saved",
          "The reminder could not be scheduled. Open the task to retry.",
        );
      }
      onDone();
    } catch {
      setError("Couldn’t save the task. Try again.");
    } finally {
      setSaving(false);
    }
  }
  function confirmDelete() {
    if (!task) return;
    Alert.alert("Delete task?", task.title, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          try {
            deleteTask(connection, task.id);
          } catch {
            setError("Couldn’t delete the task. Try again.");
            return;
          }
          onDone();
        },
      },
    ]);
  }
  return (
    <View className="gap-4">
      <Card tone="lavender">
        <View className="flex-row items-center gap-3">
          <View
            className="h-10 w-10 items-center justify-center rounded-2xl"
            style={{ backgroundColor: colors.surface }}
          >
            <ListTodo size={21} color={colors.accent} />
          </View>
          <Copy size={18} strong>
            Task title
          </Copy>
        </View>
        <TextInput
          accessibilityLabel="Task title"
          value={title}
          onChangeText={setTitle}
          maxLength={120}
          placeholder="What do you need to do?"
          placeholderTextColor={colors.muted}
          className="min-h-12 rounded-2xl px-4 py-2"
          style={fieldStyle}
        />
      </Card>
      <Card>
        <View className="flex-row items-center gap-2">
          <CalendarDays size={19} color={colors.accent} />
          <Copy strong>Schedule</Copy>
        </View>
        <View className="flex-row flex-wrap gap-2">
          {choices.map(({ label, value }) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected: !customDate && day === value }}
              onPress={() => {
                setDay(value);
              }}
              className="min-h-11 justify-center rounded-full px-3"
              style={{
                backgroundColor:
                  !customDate && day === value
                    ? colors.lavender
                    : colors.background,
              }}
            >
              <Copy size={14} strong>
                {label}
              </Copy>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: customDate }}
            onPress={() => setPicker("date")}
            className="min-h-11 justify-center rounded-full px-3"
            style={{
              backgroundColor: customDate ? colors.lavender : colors.background,
            }}
          >
            <Copy size={14} strong>
              Custom date
            </Copy>
          </Pressable>
        </View>
        {customDate && (
          <Copy muted>
            {selectedDate.toLocaleDateString(undefined, {
              dateStyle: "medium",
            })}
          </Copy>
        )}
        {!!day && (
          <View className="flex-row flex-wrap gap-2">
            {(
              [
                {
                  label: "Start time",
                  value: start,
                  key: "start",
                  clear: setStart,
                },
                { label: "End time", value: end, key: "end", clear: setEnd },
              ] as const
            ).map(({ label, value, key, clear }) => (
              <View key={key} className="min-w-[110px] flex-1 gap-1">
                <Copy size={13} muted>
                  {label}
                </Copy>
                <Action
                  label={
                    value === null
                      ? `Set ${label.toLowerCase()}`
                      : clockLabel(value, selectedDate)
                  }
                  onPress={() => setPicker(key)}
                />
                {value !== null && (
                  <Action
                    label={`Clear ${label.toLowerCase()}`}
                    onPress={() => {
                      clear(null);
                      if (key === "start") setEnd(null);
                    }}
                  />
                )}
              </View>
            ))}
          </View>
        )}
        {picker && (
          <NativeDatePicker
            key={picker}
            title={
              picker === "date"
                ? "Scheduled date"
                : picker === "start"
                  ? "Start time"
                  : "End time"
            }
            mode={picker === "date" ? "date" : "time"}
            initial={
              picker === "date"
                ? selectedDate
                : dateAtMinute(
                    picker === "start"
                      ? (start ?? 540)
                      : (end ?? Math.min(1439, (start ?? 540) + 60)),
                    selectedDate,
                  )
            }
            onCancel={() => setPicker(undefined)}
            onConfirm={(value) => {
              const minutes = value.getHours() * 60 + value.getMinutes();
              if (picker === "date") setDay(dayKey(value));
              if (picker === "start") setStart(minutes);
              if (picker === "end") setEnd(minutes);
              setPicker(undefined);
            }}
          />
        )}
        <View className="flex-row items-center gap-2">
          <Flag size={18} color={colors.accent} />
          <Copy strong>Priority</Copy>
        </View>
        <View className="flex-row flex-wrap gap-2">
          {(["Normal", "High"] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: priority === value }}
              onPress={() => setPriority(value)}
              className="min-h-11 justify-center rounded-full px-4"
              style={{
                borderWidth: 1,
                borderColor: priority === value ? colors.accent : colors.line,
              }}
            >
              <PriorityTag priority={value} selected={priority === value} />
            </Pressable>
          ))}
        </View>
      </Card>
      <Card>
        <Copy strong>Category</Copy>
        <View className="flex-row flex-wrap gap-2">
          {taskCategories.map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityLabel={value}
              accessibilityState={{ selected: category === value }}
              onPress={() => setCategory(value)}
              className="min-h-11 flex-row items-center gap-1 rounded-full border py-1 pl-1 pr-3"
              style={{
                backgroundColor:
                  category === value ? colors.lavender : colors.surface,
                borderColor: category === value ? colors.accent : colors.line,
              }}
            >
              <CategoryIcon category={value} />
              <Copy size={13} strong={category === value}>
                {value}
              </Copy>
            </Pressable>
          ))}
        </View>
      </Card>
      {day && (
        <Card>
          <View className="flex-row items-center gap-2">
            <Bell size={18} color={colors.accent} />
            <Copy strong>Task reminder</Copy>
          </View>
          {start === null ? (
            <Copy muted size={13}>
              Set a start time to enable an alert.
            </Copy>
          ) : (
            <Action
              label={
                reminderEnabled
                  ? "Turn off start-time alert"
                  : "Alert at start time"
              }
              selected={reminderEnabled}
              onPress={() => setReminderEnabled(!reminderEnabled)}
            />
          )}
          {reminder !== null && (
            <Copy size={13} muted>
              At {clockLabel(reminder, selectedDate)}
            </Copy>
          )}
          {reminder !== null && (
            <>
              <View className="flex-row flex-wrap gap-2">
                {(["Sound", "Vibration", "Both"] as const).map((value) => (
                  <Action
                    key={value}
                    label={value}
                    selected={mode === value}
                    onPress={() => setMode(value)}
                  />
                ))}
              </View>
              {(mode === "Vibration" || mode === "Both") && (
                <Copy size={12} muted>
                  Vibration plays while Routine is open.
                </Copy>
              )}
              {dateAtMinute(reminder, selectedDate).getTime() <=
                now.getTime() && (
                <Copy size={12} muted>
                  This reminder time has passed. Choose a later start time for
                  an alert.
                </Copy>
              )}
            </>
          )}
        </Card>
      )}
      <Card>
        <View className="flex-row items-center gap-2">
          <StickyNote size={18} color={colors.accent} />
          <Copy strong>Notes</Copy>
          <Copy muted size={13}>
            Optional
          </Copy>
        </View>
        <TextInput
          accessibilityLabel="Task notes"
          value={notes}
          onChangeText={setNotes}
          multiline
          maxLength={1000}
          placeholder="Add details"
          placeholderTextColor={colors.muted}
          className="min-h-20 rounded-2xl px-4 py-3"
          style={{
            ...fieldStyle,
            backgroundColor: colors.background,
            textAlignVertical: "top",
          }}
        />
      </Card>
      {!!error && (
        <View accessibilityRole="alert">
          <Copy>{error}</Copy>
        </View>
      )}
      <View className="flex-row items-center gap-2">
        {task && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete task"
            disabled={saving}
            onPress={confirmDelete}
            className="min-h-14 flex-1 items-center justify-center rounded-full border px-3"
            style={{
              borderColor: colors.line,
              backgroundColor: colors.surface,
            }}
          >
            <Copy strong>Delete task</Copy>
          </Pressable>
        )}
        <View className="flex-1">
          <PrimaryButton
            tone="violet"
            label={saving ? "Saving…" : task ? "Save changes" : "Add task"}
            onPress={() => void save()}
          />
        </View>
      </View>
    </View>
  );
}
