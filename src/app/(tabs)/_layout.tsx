import { Tabs } from "expo-router";
import { destinations } from "../../components/ui/bottom-nav-bar";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: "none" }}
      tabBar={() => null}
    >
      {destinations.map(({ route, label }) => (
        <Tabs.Screen key={route} name={route} options={{ title: label }} />
      ))}
    </Tabs>
  );
}
