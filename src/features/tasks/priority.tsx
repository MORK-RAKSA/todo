import { View } from "react-native";
import { Flag } from "lucide-react-native";
import { Copy } from "../../components/ui";
import { useTheme } from "../../theme/appearance";
import type { Task } from "./repository";

export function PriorityTag({
  priority,
  selected = true,
}: {
  priority: Task["priority"];
  selected?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      className="self-start flex-row items-center gap-1 rounded-full px-3 py-1.5"
      style={{
        backgroundColor: selected
          ? priority === "High"
            ? colors.peach
            : colors.lavender
          : colors.surface,
      }}
    >
      <Flag size={13} color={colors.ink} />
      <Copy strong size={12}>
        {priority}
      </Copy>
    </View>
  );
}
