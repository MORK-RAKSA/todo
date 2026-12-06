import { router, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "../database/provider";
import { Pressable, View } from "react-native";
import { Action, Card, Copy, Page } from "../components/ui";
import { ChevronLeft, Pencil } from "lucide-react-native";
import { useTheme } from "../theme/appearance";
import { TaskEditor } from "../features/tasks/editor";
import { readTask } from "../features/tasks/repository";
import { CategoryIcon } from "../features/tasks/category";
import { clockLabel } from "../features/planner/calendar";
import { isDayKey } from "../features/today/dates";

export default function TaskRoute() {
  const { id, day, mode } = useLocalSearchParams<{
    id?: string;
    day?: string;
    mode?: string;
  }>();
  const { colors } = useTheme();
  const connection = useSQLiteContext();
  const number = Number(id);
  const task =
    id && Number.isSafeInteger(number) && number > 0
      ? readTask(connection, number)
      : undefined;
  const editing = mode === "edit";
  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/planner");
  }
  return (
    <Page navigation taskCanvas>
      <View className="gap-4">
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() =>
              task && editing ? router.setParams({ mode: undefined }) : close()
            }
            className="h-11 w-11 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.surface }}
          >
            <ChevronLeft size={24} color={colors.ink} />
          </Pressable>
          <Copy size={34} strong>
            {id ? (editing ? "Edit task" : "Task details") : "New task"}
          </Copy>
        </View>
        {id && !task ? (
          <Copy muted>This task is no longer available.</Copy>
        ) : task && !editing ? (
          <Card>
            <View className="flex-row items-center gap-3">
              <CategoryIcon category={task.category} />
              <View className="flex-1">
                <Copy size={26} strong>
                  {task.title}
                </Copy>
              </View>
            </View>
            <Copy muted>
              {task.category} · {task.priority} priority ·{" "}
              {task.completed ? "Completed" : "Open"}
            </Copy>
            <Copy strong>Schedule</Copy>
            <Copy>
              {task.day
                ? new Date(`${task.day}T12:00:00`).toLocaleDateString(
                    undefined,
                    { dateStyle: "full" },
                  )
                : "Unscheduled"}
            </Copy>
            {task.day && (
              <Copy muted>
                {task.startMinute === null
                  ? "Anytime"
                  : clockLabel(
                      task.startMinute,
                      new Date(`${task.day}T12:00:00`),
                    )}
                {task.endMinute !== null &&
                  ` – ${clockLabel(task.endMinute, new Date(`${task.day}T12:00:00`))}`}
              </Copy>
            )}
            {task.day && task.reminderMinute !== null && (
              <Copy muted>
                Reminder at{" "}
                {clockLabel(
                  task.reminderMinute,
                  new Date(`${task.day}T12:00:00`),
                )}
              </Copy>
            )}
            {!!task.notes && (
              <View className="gap-1">
                <Copy strong>Notes</Copy>
                <Copy>{task.notes}</Copy>
              </View>
            )}
            <Action
              label="Edit task"
              icon={<Pencil size={16} color={colors.ink} />}
              onPress={() => router.setParams({ mode: "edit" })}
            />
          </Card>
        ) : (
          <TaskEditor
            task={task}
            initialDay={day && isDayKey(day) ? day : undefined}
            onDone={() =>
              task && readTask(connection, task.id)
                ? router.setParams({ mode: undefined })
                : close()
            }
          />
        )}
      </View>
    </Page>
  );
}
