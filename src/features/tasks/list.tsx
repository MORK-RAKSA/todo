import { CategoryIcon } from "./category";
import { TaskSwipe } from "./swipe";
import { PriorityTag } from "./priority";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "../../database/provider";
import { Check, Plus } from "lucide-react-native";
import { Action, Card, Copy } from "../../components/ui";
import { useTheme } from "../../theme/appearance";
import { listTasks, setCompleted, type Task } from "./repository";

export function TaskList({
  day,
  includeUnscheduled = false,
  onChange,
}: {
  day?: string;
  includeUnscheduled?: boolean;
  onChange?: () => void;
}) {
  const connection = useSQLiteContext();
  const { colors } = useTheme();
  const [rows, setRows] = useState<Task[]>([]);
  const [filter, setFilter] = useState<"Open" | "Done" | "All">("All");
  const [error, setError] = useState("");
  const reload = useCallback(() => {
    try {
      setRows(listTasks(connection, day, includeUnscheduled));
      setError("");
    } catch {
      setError("Couldn’t load tasks. Try again.");
    }
  }, [connection, day, includeUnscheduled]);
  useFocusEffect(reload);
  function toggle(task: Task) {
    try {
      setCompleted(connection, task.id, !task.completed);
    } catch {
      setError("Couldn’t update the task. Try again.");
      return;
    }
    reload();
    onChange?.();
  }
  const visible = rows.filter(
    (task) => filter === "All" || task.completed === (filter === "Done"),
  );
  const scheduled = day ? visible.filter((task) => task.day === day) : visible;
  const completed = day ? scheduled.filter((task) => task.completed) : [];
  const open = day ? scheduled.filter((task) => !task.completed) : scheduled;
  const unscheduled = day ? visible.filter((task) => task.day === null) : [];
  function create() {
    router.push({ pathname: "/task", params: day ? { day } : {} });
  }
  function renderTask(task: Task) {
    return (
      <TaskSwipe
        key={task.id}
        task={task}
        refresh={() => {
          reload();
          onChange?.();
        }}
      >
        <View
          className="min-h-[54px] flex-row items-center rounded-[17px]"
          style={{
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.line,
          }}
        >
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={`${task.completed ? "Reopen" : "Complete"} ${task.title}`}
            accessibilityState={{ checked: task.completed }}
            onPress={() => toggle(task)}
            className="h-11 w-11 items-center justify-center"
          >
            <View
              className="h-5 w-5 items-center justify-center rounded-full"
              style={{
                borderWidth: 1,
                borderColor: task.completed ? colors.accent : colors.muted,
                backgroundColor: task.completed ? colors.accent : "transparent",
              }}
            >
              {task.completed && <Check size={15} color={colors.background} />}
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View ${task.title}`}
            onPress={() =>
              router.push({
                pathname: "/task",
                params: { id: String(task.id) },
              })
            }
            className="min-h-11 flex-1 flex-row items-center justify-between gap-2 py-2 pr-3"
          >
            <CategoryIcon category={task.category} />
            <View className="flex-1">
              <Text
                style={{
                  color: task.completed ? colors.muted : colors.ink,
                  fontSize: 16,
                  fontWeight: "600",
                  textDecorationLine: task.completed ? "line-through" : "none",
                }}
              >
                {task.title}
              </Text>
              {!day && (
                <Copy size={12} muted>
                  {task.day ?? "Unscheduled"}
                </Copy>
              )}
            </View>
            <PriorityTag priority={task.priority} />
          </Pressable>
        </View>
      </TaskSwipe>
    );
  }
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between gap-2">
        <Copy size={24} strong>
          Tasks
        </Copy>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New task"
          onPress={create}
          className="min-h-11 flex-row items-center gap-2 rounded-full px-4"
          style={{ backgroundColor: colors.peach }}
        >
          <Plus size={17} color={colors.accent} />
          <Copy size={14} strong>
            Add task
          </Copy>
        </Pressable>
      </View>
      {day ? (
        scheduled.length > 0 && (
          <View className="gap-2">
            <Copy size={14} muted>
              {completed.length} of {scheduled.length} complete
            </Copy>
            <View
              className="h-1.5 overflow-hidden rounded-full"
              style={{ backgroundColor: colors.line }}
            >
              <View
                className="h-full rounded-full"
                style={{
                  width: `${(completed.length / scheduled.length) * 100}%`,
                  backgroundColor: colors.accent,
                }}
              />
            </View>
          </View>
        )
      ) : (
        <View className="flex-row flex-wrap gap-2">
          {(["All", "Open", "Done"] as const).map((option) => (
            <Action
              key={option}
              label={option}
              selected={option === filter}
              onPress={() => setFilter(option)}
            />
          ))}
        </View>
      )}
      {visible.length === 0 && (
        <Card>
          <Copy muted>
            {day
              ? "No tasks scheduled for this day."
              : "No tasks in this view."}
          </Copy>
        </Card>
      )}
      {open.map(renderTask)}
      {completed.length > 0 && (
        <View className="gap-2">
          <Copy size={14} muted strong>
            Completed
          </Copy>
          {completed.map(renderTask)}
        </View>
      )}
      {unscheduled.length > 0 && (
        <View className="gap-2">
          <Copy size={16} strong>
            Unscheduled
          </Copy>
          {unscheduled.map(renderTask)}
        </View>
      )}
      {!!error && (
        <View accessibilityRole="alert">
          <Copy>{error}</Copy>
          <Action label="Reload tasks" onPress={reload} />
        </View>
      )}
    </View>
  );
}
