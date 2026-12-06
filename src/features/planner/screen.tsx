import { CategoryIcon } from "../tasks/category";
import { TaskSwipe } from "../tasks/swipe";
import { PriorityTag } from "../tasks/priority";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "../../database/provider";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Plus,
} from "lucide-react-native";
import { Action, Card, Copy, Page } from "../../components/ui";
import { useTheme } from "../../theme/appearance";
import { TaskList } from "../tasks/list";
import { listTasks, setCompleted, type Task } from "../tasks/repository";
import { dayKey, dateStrip, offsetDay } from "../today/dates";
import { clockLabel, monthGrid } from "./calendar";

export function PlannerScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [date, setDate] = useState(() => new Date());
  const [mode, setMode] = useState<"Week" | "Month" | "Tasks">("Week");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState(false);
  const refresh = useCallback(() => {
    try {
      setTasks(listTasks(db));
      setError(false);
    } catch {
      setError(true);
    }
  }, [db]);
  useFocusEffect(refresh);
  const today = dayKey(new Date());
  const selected = dayKey(date);
  const week = dateStrip(date);
  const month = mode === "Month";
  const days = month ? monthGrid(date) : week;
  const scheduled = new Set(
    tasks.flatMap((task) => (task.day ? [task.day] : [])),
  );
  const agenda = tasks
    .filter((task) => task.day === selected)
    .sort(
      (a, b) =>
        (a.startMinute ?? -1) - (b.startMinute ?? -1) ||
        Number(a.completed) - Number(b.completed),
    );
  function move(direction: number) {
    setDate((current) =>
      month
        ? new Date(current.getFullYear(), current.getMonth() + direction, 1, 12)
        : offsetDay(current, direction * 7),
    );
  }
  function toggle(task: Task) {
    try {
      setCompleted(db, task.id, !task.completed);
      refresh();
    } catch {
      setError(true);
    }
  }
  function add() {
    router.push({ pathname: "/task", params: { day: selected } });
  }
  return (
    <Page navigation taskCanvas>
      <View className="gap-5">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1 gap-1">
            <Copy size={36} strong>
              Planner
            </Copy>
            <Copy muted>
              {date.toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </Copy>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add task for selected day"
            onPress={add}
            className="h-12 w-12 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.peach }}
          >
            <Plus size={23} color={colors.accent} />
          </Pressable>
        </View>
        <View
          className="flex-row rounded-full p-1"
          style={{ backgroundColor: colors.surface }}
        >
          {(["Week", "Month", "Tasks"] as const).map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === item }}
              onPress={() => setMode(item)}
              className="min-h-11 flex-1 items-center justify-center rounded-full"
              style={{
                backgroundColor:
                  mode === item ? colors.lavender : colors.surface,
              }}
            >
              <Copy size={14} strong>
                {item}
              </Copy>
            </Pressable>
          ))}
        </View>
        {mode === "Tasks" ? (
          <TaskList />
        ) : (
          <>
            <Card>
              <View className="flex-row items-center justify-between gap-1">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    month ? "Previous month" : "Previous week"
                  }
                  onPress={() => move(-1)}
                  className="h-11 w-11 items-center justify-center"
                >
                  <ChevronLeft color={colors.ink} size={20} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Go to today"
                  onPress={() => setDate(new Date())}
                  className="min-h-11 flex-1 items-center justify-center"
                >
                  <Copy strong>
                    {date.toLocaleDateString(undefined, {
                      month: "long",
                      year: "numeric",
                    })}
                  </Copy>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={month ? "Next month" : "Next week"}
                  onPress={() => move(1)}
                  className="h-11 w-11 items-center justify-center"
                >
                  <ChevronRight color={colors.ink} size={20} />
                </Pressable>
              </View>
              <View className="-mx-3 flex-row">
                {week.map((item) => (
                  <View key={dayKey(item)} className="flex-1 items-center">
                    <Copy muted size={12}>
                      {item.toLocaleDateString(undefined, { weekday: "short" })}
                    </Copy>
                  </View>
                ))}
              </View>
              <View className="-mx-3 flex-row flex-wrap">
                {days.map((item) => {
                  const key = dayKey(item);
                  const current = key === selected;
                  const hasTasks = scheduled.has(key);
                  return (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      accessibilityState={{ selected: current }}
                      accessibilityLabel={`${key === today ? "Today, " : ""}${item.toLocaleDateString(undefined, { dateStyle: "full" })}${hasTasks ? ", has tasks" : ""}`}
                      onPress={() => setDate(item)}
                      className="min-h-12 items-center justify-center gap-1"
                      style={{ width: "14.2857%" }}
                    >
                      <View
                        className="h-9 w-9 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: current
                            ? "#2B233B"
                            : key === today
                              ? colors.lavender
                              : "transparent",
                        }}
                      >
                        <Text
                          style={{
                            color: current
                              ? "#FFFFFF"
                              : month && item.getMonth() !== date.getMonth()
                                ? colors.muted
                                : colors.ink,
                            fontSize: 14,
                            fontWeight:
                              current || key === today ? "700" : "500",
                          }}
                        >
                          {item.getDate()}
                        </Text>
                      </View>
                      <View
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: hasTasks
                            ? colors.accent
                            : "transparent",
                        }}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </Card>
            <View className="gap-3">
              <View className="flex-row items-center justify-between gap-2">
                <Copy size={23} strong>
                  {date.toLocaleDateString(undefined, { weekday: "long" })}
                </Copy>
                <Copy size={13} muted>
                  {agenda.length} {agenda.length === 1 ? "task" : "tasks"}
                </Copy>
              </View>
              {agenda.length === 0 && (
                <Card tone="lavender">
                  <CalendarDays color={colors.ink} size={23} />
                  <Copy strong>No tasks scheduled</Copy>
                  <Action label="Add task" onPress={add} />
                </Card>
              )}
              {agenda.map((task) => {
                const start =
                  task.startMinute === null
                    ? "Anytime"
                    : clockLabel(task.startMinute, date);
                return (
                  <View key={task.id} className="flex-row items-start gap-2">
                    <View
                      className="w-[66px] self-stretch border-r pt-3"
                      style={{ borderColor: colors.line }}
                    >
                      <Copy size={12} strong>
                        {start}
                      </Copy>
                    </View>
                    <View className="flex-1">
                      <TaskSwipe task={task} refresh={refresh}>
                        <View
                          className="min-h-[68px] flex-1 flex-row items-center rounded-[17px] px-2"
                          style={{
                            backgroundColor: colors.surface,
                            borderWidth: 1,
                            borderColor: colors.line,
                            borderLeftWidth: task.startMinute === null ? 1 : 3,
                            borderLeftColor:
                              task.startMinute === null
                                ? colors.line
                                : colors.accent,
                          }}
                        >
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`View ${task.title}`}
                            onPress={() =>
                              router.push({
                                pathname: "/task",
                                params: { id: String(task.id) },
                              })
                            }
                            className="min-h-11 flex-1 flex-row items-center gap-2 px-2 py-3"
                          >
                            <CategoryIcon category={task.category} />
                            <View className="flex-1 gap-1">
                              <Copy strong muted={task.completed}>
                                {task.title}
                              </Copy>
                              <View className="flex-row flex-wrap items-center gap-1">
                                {task.endMinute !== null && (
                                  <>
                                    <Clock3 size={13} color={colors.muted} />
                                    <Copy muted size={12}>
                                      Until {clockLabel(task.endMinute, date)}
                                    </Copy>
                                  </>
                                )}
                                {task.completed && (
                                  <Copy muted size={12}>
                                    Done
                                  </Copy>
                                )}
                              </View>
                            </View>
                            <PriorityTag priority={task.priority} />
                          </Pressable>
                          <Pressable
                            accessibilityRole="checkbox"
                            accessibilityLabel={`${task.completed ? "Reopen" : "Complete"} ${task.title}`}
                            accessibilityState={{ checked: task.completed }}
                            onPress={() => toggle(task)}
                            className="h-11 w-11 items-center justify-center"
                          >
                            <View
                              className="h-6 w-6 items-center justify-center rounded-full"
                              style={{
                                borderWidth: 1,
                                borderColor: colors.accent,
                                backgroundColor: task.completed
                                  ? colors.accent
                                  : "transparent",
                              }}
                            >
                              {task.completed && (
                                <Check size={15} color={colors.background} />
                              )}
                            </View>
                          </Pressable>
                        </View>
                      </TaskSwipe>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
        {error && <Action label="Reload tasks" onPress={refresh} />}
      </View>
    </Page>
  );
}
