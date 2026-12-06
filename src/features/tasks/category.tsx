import {
  BookOpen,
  BriefcaseBusiness,
  ChefHat,
  ClipboardList,
  Dumbbell,
  GraduationCap,
  ShoppingBag,
  Sparkles,
  WashingMachine,
} from "lucide-react-native";
import { View } from "react-native";
import { useTheme } from "../../theme/appearance";
import type { Task } from "./repository";

const icons = {
  General: ClipboardList,
  Reading: BookOpen,
  Workout: Dumbbell,
  Cooking: ChefHat,
  Laundry: WashingMachine,
  Cleaning: Sparkles,
  Work: BriefcaseBusiness,
  Study: GraduationCap,
  Errands: ShoppingBag,
} satisfies Record<Task["category"], typeof ClipboardList>;

export const taskCategories = Object.keys(icons) as Task["category"][];

export function CategoryIcon({ category }: { category: Task["category"] }) {
  const { colors } = useTheme();
  const Icon = icons[category] ?? icons.General;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-8 w-8 items-center justify-center rounded-[10px]"
      style={{ backgroundColor: colors.lavender }}
    >
      <Icon size={17} color={colors.ink} />
    </View>
  );
}
