import { useEffect, useLayoutEffect, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router, usePathname } from "expo-router";
import { BlurView } from "expo-blur";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import * as Haptics from "expo-haptics";
import {
  CalendarDays,
  CircleDollarSign,
  House,
  Plus,
  Timer,
} from "lucide-react-native";
import Animated, {
  Easing,
  LinearTransition,
  ReduceMotion,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "../../theme/appearance";
import { motion } from "../../theme/tokens";

export const destinations = [
  { route: "index", href: "/", label: "Today", icon: House },
  { route: "planner", href: "/planner", label: "Planner", icon: CalendarDays },
  { route: "focus", href: "/focus", label: "Focus", icon: Timer },
  { route: "money", href: "/money", label: "Money", icon: CircleDollarSign },
] as const;

type Destination = (typeof destinations)[number];
const animateTabs = Platform.OS !== "web";
const tabEasing = Easing.out(Easing.cubic);
const tabLayout = LinearTransition.duration(motion.tabExpandMs)
  .easing(tabEasing)
  .reduceMotion(ReduceMotion.System);

function NavTab({
  item,
  selected,
  labelWidth,
  tabWidth,
  onPress,
}: {
  item: Destination;
  selected: boolean;
  labelWidth: number;
  tabWidth: number;
  onPress: () => void;
}) {
  const { dark } = useTheme();
  const progress = useSharedValue(selected ? 1 : 0);
  const opacity = useSharedValue(selected ? 1 : 0);
  const scale = useSharedValue(1);
  const Icon = item.icon;
  const tint = dark ? "#E3D5FF" : "#4B327A";
  const pill = dark ? "#44335C" : "#E9DEFF";

  useLayoutEffect(() => {
    if (!animateTabs) return;
    progress.set(
      withTiming(selected ? 1 : 0, {
        duration: motion.tabExpandMs,
        easing: tabEasing,
        reduceMotion: ReduceMotion.System,
      }),
    );
    opacity.set(
      withTiming(selected ? 1 : 0, {
        duration: 200,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [opacity, progress, selected]);

  const button = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      ["transparent", pill],
    ),
    transform: [{ scale: scale.value }],
  }));
  const label = useAnimatedStyle(() => ({ opacity: opacity.value }));
  function press(value: number) {
    scale.set(
      withTiming(value, {
        duration: 100,
        easing: tabEasing,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }
  return (
    <Animated.View
      layout={animateTabs ? tabLayout : undefined}
      style={[
        {
          width: tabWidth + (selected ? labelWidth : 0),
          height: 44,
          flexShrink: 0,
          borderRadius: 22,
          overflow: "hidden",
        },
        animateTabs
          ? button
          : { backgroundColor: selected ? pill : "transparent" },
      ]}
    >
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={item.label}
        aria-selected={selected}
        onPress={onPress}
        onPressIn={animateTabs ? () => press(0.98) : undefined}
        onPressOut={animateTabs ? () => press(1) : undefined}
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View className="shrink-0">
          <Icon
            size={21}
            color={selected ? tint : dark ? "#C9BBCF" : "#665B74"}
          />
        </View>
        <Animated.View
          pointerEvents="none"
          style={[
            { width: selected ? labelWidth : 0, overflow: "hidden" },
            animateTabs ? label : { opacity: selected ? 1 : 0 },
          ]}
        >
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            style={{
              width: labelWidth,
              paddingLeft: 7,
              color: tint,
              fontSize: 13,
              fontWeight: "600",
            }}
          >
            {item.label}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export function BottomNavBar() {
  const { colors, dark } = useTheme();
  const active = usePathname();
  const { width } = useWindowDimensions();
  const [opaque, setOpaque] = useState(true);
  const innerWidth = width - 44 - 48 - 8 - 8 - 2;
  const labelWidth = Math.max(
    0,
    Math.min(74, innerWidth - destinations.length * 44),
  );
  const tabWidth = (innerWidth - labelWidth) / destinations.length;

  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let mounted = true;
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (mounted) setOpaque(value);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setOpaque,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return (
    <View className="mt-auto flex-row items-center gap-2 pt-6">
      <View
        accessibilityRole="tablist"
        accessibilityLabel="Bottom navigation"
        className="flex-1 flex-row items-center overflow-hidden rounded-full p-1"
        style={{
          backgroundColor: opaque
            ? colors.surface
            : dark
              ? "#1C1E24DD"
              : "#FFFCF7D9",
          borderColor: colors.line,
          borderWidth: StyleSheet.hairlineWidth,
          boxShadow: "0 6px 18px rgba(37, 26, 51, 0.17)",
        }}
      >
        {!opaque &&
          (isLiquidGlassAvailable() ? (
            <GlassView
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
              colorScheme={dark ? "dark" : "light"}
            />
          ) : (
            <BlurView
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
              intensity={55}
              tint={dark ? "dark" : "light"}
            />
          ))}
        {destinations.map((item) => {
          const selected = active === item.href;
          return (
            <NavTab
              key={item.route}
              item={item}
              selected={selected}
              labelWidth={labelWidth}
              tabWidth={tabWidth}
              onPress={() => {
                if (selected) return;
                router.navigate(item.href);
                void Haptics.selectionAsync().catch(() => {});
              }}
            />
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quick Create"
        onPress={() => {
          router.push("/quick-create");
          void Haptics.selectionAsync().catch(() => {});
        }}
        className="h-12 w-12 items-center justify-center rounded-full"
        style={{
          backgroundColor: colors.lavender,
          borderColor: colors.line,
          borderWidth: 1,
        }}
      >
        <Plus size={23} color={colors.ink} />
      </Pressable>
    </View>
  );
}
