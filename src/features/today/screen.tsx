import { NextTask } from "./next-task";
import { WaterSummary } from "../water/summary";
import { TaskList } from "../tasks/list";
import { useEffect, useState } from "react";
import { AppState, Image, Pressable, View } from "react-native";
import { router } from "expo-router";
import { Settings2 } from "lucide-react-native";
import { Copy, Page } from "../../components/ui";
import { useTheme } from "../../theme/appearance";
import { dayKey } from "./dates";

export function Today() {
  const { colors } = useTheme();
  const [now, setNow] = useState(() => new Date());
  const today = dayKey(now);
  const [taskRevision, setTaskRevision] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setNow(new Date());
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  const locale = new Intl.DateTimeFormat().resolvedOptions().locale;
  const dateLabel = now.toLocaleDateString(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 18
        ? "Good afternoon"
        : "Good evening";
  return (
    <Page navigation>
      <View className="gap-6">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View
              style={{
                width: 36,
                height: 36,
                flexShrink: 0,
                overflow: "hidden",
                borderRadius: 10,
              }}
            >
              <Image
                accessibilityIgnoresInvertColors
                source={require("../../../assets/routine-icon.png")}
                resizeMode="contain"
                style={{ width: "100%", height: "100%" }}
              />
            </View>
            <Copy strong size={22}>
              Routine
            </Copy>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Settings"
            onPress={() => router.push("/settings")}
            className="h-11 w-11 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.surface }}
          >
            <Settings2 color={colors.ink} size={20} />
          </Pressable>
        </View>
        <View className="gap-1">
          <Copy muted strong>
            {dateLabel}
          </Copy>
          <Copy strong size={36}>
            {greeting}.
          </Copy>
        </View>
        <NextTask key={taskRevision} now={now} />
        <WaterSummary day={today} now={now} />
        <TaskList
          key={today}
          day={today}
          includeUnscheduled
          onChange={() => setTaskRevision((value) => value + 1)}
        />
      </View>
    </Page>
  );
}
