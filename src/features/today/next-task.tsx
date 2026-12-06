import { CategoryIcon } from "../tasks/category";
import type { Task } from "../tasks/repository";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "../../database/provider";
import { ArrowUpRight, Clock3 } from "lucide-react-native";
import { Card, Copy } from "../../components/ui";
import { useTheme } from "../../theme/appearance";
import { clockLabel } from "../planner/calendar";
import { dayKey } from "./dates";

type UpcomingTask = {
  id: number;
  title: string;
  notes: string;
  day: string;
  start_minute: number | null;
  category: Task["category"];
};

export function NextTask({ now }: { now: Date }) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [task, setTask] = useState<UpcomingTask | null>(null);
  const today = dayKey(now);
  const minutes = now.getHours() * 60 + now.getMinutes();
  useFocusEffect(
    useCallback(() => {
      try {
        setTask(
          db.getFirstSync<UpcomingTask>(
            "SELECT id,title,notes,day,start_minute,category FROM tasks WHERE completed=0 AND (day > ? OR (day = ? AND (start_minute IS NULL OR start_minute >= ?))) ORDER BY day ASC,start_minute IS NULL ASC,start_minute ASC,priority='High' DESC,id ASC LIMIT 1",
            today,
            today,
            minutes,
          ),
        );
      } catch {
        setTask(null);
      }
    }, [db, minutes, today]),
  );
  return (
    <Card tone="lavender">
      <View className="flex-row items-center gap-2">
        <ArrowUpRight size={19} color={colors.accent} />
        <Copy strong>Next task</Copy>
      </View>
      {task ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View upcoming task ${task.title}`}
          className="gap-3"
          onPress={() =>
            router.push({ pathname: "/task", params: { id: String(task.id) } })
          }
        >
          <View className="flex-row items-center gap-3">
            <CategoryIcon category={task.category} />
            <View className="flex-1">
              <Copy size={23} strong>
                {task.title}
              </Copy>
            </View>
          </View>
          {!!task.notes.trim() && <Copy muted>{task.notes}</Copy>}
          <View
            className="self-start flex-row items-center gap-1 rounded-full px-3 py-1.5"
            style={{ backgroundColor: colors.surface }}
          >
            <Clock3 size={14} color={colors.muted} />
            <Copy muted size={13}>
              {task.day === today
                ? "Today"
                : new Date(`${task.day}T12:00:00`).toLocaleDateString(
                    undefined,
                    {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    },
                  )}
              {task.start_minute === null
                ? " · Anytime"
                : ` · ${clockLabel(task.start_minute, new Date(`${task.day}T12:00:00`))}`}
            </Copy>
          </View>
        </Pressable>
      ) : (
        <Copy muted>No upcoming tasks.</Copy>
      )}
    </Card>
  );
}
