import { router, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "../database/provider";
import { Pressable, View } from "react-native";
import { Copy, Page } from "../components/ui";
import { ChevronLeft } from "lucide-react-native";
import { useTheme } from "../theme/appearance";
import { TaskEditor } from "../features/tasks/editor";
import { readTask } from "../features/tasks/repository";
import { isDayKey } from "../features/today/dates";

export default function TaskRoute() {
  const { id, day } = useLocalSearchParams<{ id?: string; day?: string }>();
  const { colors } = useTheme();
  const connection = useSQLiteContext();
  const number = Number(id);
  const task =
    id && Number.isSafeInteger(number) && number > 0
      ? readTask(connection, number)
      : undefined;
  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/planner");
  }
  return (
    <Page bottom={24} taskCanvas>
      <View className="gap-4">
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={close}
            className="h-11 w-11 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.surface }}
          >
            <ChevronLeft size={24} color={colors.ink} />
          </Pressable>
          <Copy size={34} strong>
            {id ? "Edit task" : "New task"}
          </Copy>
        </View>
        {id && !task ? (
          <Copy muted>This task is no longer available.</Copy>
        ) : (
          <TaskEditor
            task={task}
            initialDay={day && isDayKey(day) ? day : undefined}
            onDone={close}
          />
        )}
      </View>
    </Page>
  );
}
