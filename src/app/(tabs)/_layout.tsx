import { Platform } from "react-native";
import { useTheme } from "../../theme/appearance";
import { Tabs } from "expo-router";
import { destinations } from "../../components/ui/bottom-nav-bar";

export default function TabLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: "none",
        ...(Platform.OS === "web" && {
          lazy: false,
          sceneStyle: { backgroundColor: colors.background },
        }),
      }}
      tabBar={() => null}
    >
      {destinations.map(({ route, label }) => (
        <Tabs.Screen key={route} name={route} options={{ title: label }} />
      ))}
    </Tabs>
  );
}
