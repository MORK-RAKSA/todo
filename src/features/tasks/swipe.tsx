import { Alert } from "../../components/ui/alert";
import { useRef, useState, type PropsWithChildren } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { useSQLiteContext } from "../../database/provider";
import Swipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from "react-native-reanimated";
import { Pencil, Trash2 } from "lucide-react-native";
import { useTheme } from "../../theme/appearance";
import { deleteTask, type Task } from "./repository";

function RevealAction({
  progress,
  label,
  color,
  onPress,
  children,
}: PropsWithChildren<{
  progress: SharedValue<number>;
  label: string;
  color: string;
  onPress: () => void;
}>) {
  const reduceMotion = useReducedMotion();
  const reveal = useAnimatedStyle(() => {
    const fraction = Math.max(0, Math.min(1, progress.value));
    return {
      width: reduceMotion ? 48 : 48 * fraction,
      opacity: Math.min(1, fraction * 2),
    };
  });
  return (
    <View style={{ width: 48, alignItems: "flex-end" }}>
      <Animated.View
        style={[
          {
            height: "100%",
            overflow: "hidden",
            borderRadius: 16,
            backgroundColor: color,
          },
          reveal,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={onPress}
          className="w-12 flex-1 items-center justify-center"
        >
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function TaskSwipe({
  task,
  refresh,
  children,
}: PropsWithChildren<{ task: Task; refresh: () => void }>) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const row = useRef<SwipeableMethods>(null);
  const [open, setOpen] = useState(false);
  return (
    <Swipeable
      ref={row}
      friction={1.7}
      rightThreshold={35}
      overshootRight={false}
      onSwipeableWillOpen={() => setOpen(true)}
      onSwipeableWillClose={() => setOpen(false)}
      renderRightActions={(progress) => (
        <View
          className="flex-row items-stretch gap-1 pl-2"
          aria-hidden={!open}
          accessibilityElementsHidden={!open}
          importantForAccessibility={open ? "auto" : "no-hide-descendants"}
        >
          <RevealAction
            progress={progress}
            label={`Edit ${task.title}`}
            color={colors.lavender}
            onPress={() => {
              row.current?.close();
              router.push({
                pathname: "/task",
                params: { id: String(task.id), mode: "edit" },
              });
            }}
          >
            <Pencil size={19} color={colors.ink} />
          </RevealAction>
          <RevealAction
            progress={progress}
            label={`Delete ${task.title}`}
            color={colors.peach}
            onPress={() => {
              row.current?.close();
              Alert.alert("Delete task?", task.title, [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete",
                  style: "destructive",
                  onPress: () => {
                    try {
                      deleteTask(db, task.id);
                      refresh();
                    } catch {
                      Alert.alert("Couldn’t delete task", "Please try again.");
                    }
                  },
                },
              ]);
            }}
          >
            <Trash2 size={19} color={colors.ink} />
          </RevealAction>
        </View>
      )}
    >
      {children}
    </Swipeable>
  );
}
