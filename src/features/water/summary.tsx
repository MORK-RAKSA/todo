import { WATER_GOAL_ML, WaterProgress } from "./progress";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "../../database/provider";
import { Bell, Droplet, Plus } from "lucide-react-native";
import { Copy } from "../../components/ui";
import { useTheme } from "../../theme/appearance";
import { clockLabel } from "../planner/calendar";
import { loadWaterTimes } from "./reminders";

export function WaterSummary({ day, now }: { day: string; now: Date }) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [stats, setStats] = useState<{
    total: number;
    goal: number;
    drinks: number;
  }>();
  const [times, setTimes] = useState<number[]>([]);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      try {
        const summary = db.getFirstSync<{ total: number; drinks: number }>(
          "SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS drinks FROM water_entries WHERE day=?",
          day,
        );
        setStats({
          total: summary?.total ?? 0,
          drinks: summary?.drinks ?? 0,
          goal: WATER_GOAL_ML,
        });
      } catch {
        setStats(undefined);
      }
      void loadWaterTimes()
        .then((items) => {
          if (live) setTimes(items);
        })
        .catch(() => {});
      return () => {
        live = false;
      };
    }, [day, db]),
  );
  const current = now.getHours() * 60 + now.getMinutes();
  const next = times.find((value) => value >= current);
  const reminder = next ?? times[0];
  return (
    <View
      className="gap-2 rounded-[21px] border p-4"
      style={{ backgroundColor: colors.surface, borderColor: colors.line }}
    >
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <Droplet size={19} color={colors.accent} />
          <Copy strong>Water today</Copy>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log a drink"
          onPress={() =>
            router.push({ pathname: "/water", params: { quick: "1" } })
          }
          className="h-11 w-11 items-center justify-center rounded-full"
          style={{ backgroundColor: colors.lavender }}
        >
          <Plus size={21} color={colors.ink} />
        </Pressable>
      </View>
      {stats && (
        <>
          <Copy size={13} muted>
            {stats.total.toLocaleString()} / {stats.goal.toLocaleString()} mL
          </Copy>
          <WaterProgress total={stats.total} />
        </>
      )}
      <View className="flex-row items-center justify-between gap-2">
        {reminder !== undefined ? (
          <View className="flex-row items-center gap-1">
            <Bell size={13} color={colors.muted} />
            <Copy muted size={12}>
              {next === undefined ? "Tomorrow" : "Next"} ·{" "}
              {clockLabel(reminder, now)}
            </Copy>
          </View>
        ) : (
          <Copy muted size={12}>
            Daily reminders
          </Copy>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Track water"
          onPress={() => router.push("/water")}
          className="min-h-11 justify-center"
        >
          <Copy size={13} strong>
            Track water
          </Copy>
        </Pressable>
      </View>
    </View>
  );
}
