import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Droplet,
  ListTodo,
  X,
} from "lucide-react-native";
import { Copy, Page } from "../components/ui";
import { useTheme } from "../theme/appearance";

export default function QuickCreate() {
  const { colors } = useTheme();
  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }
  function money(kind: "Income" | "Expense" | "Transfer") {
    router.dismissTo({ pathname: "/money", params: { entryKind: kind } });
  }
  const actions = [
    {
      label: "New task",
      Icon: ListTodo,
      fill: "#BCA6F4",
      run: () => router.replace("/task"),
    },
    {
      label: "Track water",
      Icon: Droplet,
      fill: "#ADDBF5",
      run: () => router.replace("/water"),
    },
    {
      label: "New expense",
      Icon: ArrowUpRight,
      fill: "#F0BBEB",
      run: () => money("Expense"),
    },
    {
      label: "New income",
      Icon: ArrowDownLeft,
      fill: "#AEE2B8",
      run: () => money("Income"),
    },
    {
      label: "Transfer",
      Icon: ArrowLeftRight,
      fill: "#F8D77D",
      run: () => money("Transfer"),
    },
  ];
  return (
    <Page sheet taskCanvas bottom={16}>
      <View className="gap-4">
        <View className="flex-row items-center justify-between">
          <Copy size={27} strong>
            Quick Create
          </Copy>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={close}
            className="h-11 w-11 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.surface }}
          >
            <X size={20} color={colors.ink} />
          </Pressable>
        </View>
        {[0, 2, 4].map((start) => (
          <View key={start} className="flex-row gap-2.5">
            {actions
              .slice(start, start + 2)
              .map(({ label, Icon, fill, run }) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  onPress={run}
                  className="min-h-[100px] flex-1 justify-between gap-2 rounded-[23px] p-3"
                  style={{
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.line,
                  }}
                >
                  <View
                    className="h-9 w-9 items-center justify-center rounded-xl"
                    style={{ backgroundColor: fill + "55" }}
                  >
                    <Icon size={19} color="#231C33" />
                  </View>
                  <Text
                    style={{
                      color: colors.ink,
                      fontSize: 15,
                      fontWeight: "700",
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
          </View>
        ))}
      </View>
    </Page>
  );
}
