import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../../theme/appearance";

export const WATER_GOAL_ML = 2000;

export function WaterProgress({ total }: { total: number }) {
  const { dark, colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const fraction = Math.min(1, Math.max(0, total / WATER_GOAL_ML));
  const fill = useSharedValue(0);
  const phase = useSharedValue(0);
  useEffect(() => {
    fill.set(
      withTiming(fraction, {
        duration: 460,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [fill, fraction]);
  useEffect(() => {
    phase.set(0);
    if (!reducedMotion && fraction > 0) {
      phase.set(
        withRepeat(
          withTiming(-36, { duration: 1150, easing: Easing.linear }),
          -1,
        ),
      );
    }
    return () => cancelAnimation(phase);
  }, [fraction, phase, reducedMotion]);
  const level = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  const wave = useAnimatedStyle(() => ({
    transform: [{ translateX: phase.value }],
  }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Daily water goal"
      accessibilityValue={{
        min: 0,
        max: WATER_GOAL_ML,
        now: Math.min(total, WATER_GOAL_ML),
      }}
      className="h-3.5 overflow-hidden rounded-full"
      style={{ backgroundColor: colors.line }}
    >
      <Animated.View
        style={[
          {
            height: "100%",
            borderRadius: 9,
            overflow: "hidden",
            backgroundColor: dark ? "#376EAE" : "#75AEED",
          },
          level,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[{ position: "absolute", height: 14, width: 756 }, wave]}
        >
          <Svg width={756} height={14}>
            <Path
              d={`M0 5${"q9 -5 18 0t18 0".repeat(21)}V14H0Z`}
              fill={dark ? "#71B7F2" : "#368CD8"}
            />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
