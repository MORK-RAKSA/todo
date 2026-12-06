import { router, useLocalSearchParams } from "expo-router";
import { Pressable, View } from "react-native";
import { X } from "lucide-react-native";
import { Copy, Page } from "../components/ui";
import { IntentionEditor } from "../features/today/intention";
import { dayKey, isDayKey } from "../features/today/dates";
import { useTheme } from "../theme/appearance";

export default function Intention() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  const { colors } = useTheme();
  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }
  return (
    <Page sheet bottom={24}>
      <View className="gap-4">
        <View className="flex-row items-center justify-between gap-3">
          <Copy size={27} strong>
            Daily intention
          </Copy>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={close}
            className="h-11 w-11 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.surface }}
          >
            <X size={21} color={colors.ink} />
          </Pressable>
        </View>
        <IntentionEditor
          day={day && isDayKey(day) ? day : dayKey(new Date())}
          onDone={close}
        />
      </View>
    </Page>
  );
}
