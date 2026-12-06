import "../../global.css";
import { useCallback, useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppState, Platform, Text, Pressable, View } from "react-native";
import { Action, Copy } from "../components/ui";
import { subscribeToWaterReminders } from "../features/water/reminders";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SQLiteProvider, useSQLiteContext } from "../database/provider";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { initialize } from "../database/client";
import { AppearanceProvider, useTheme } from "../theme/appearance";

import {
  reconcileTaskAlerts,
  subscribeToTaskVibration,
} from "../features/tasks/reminders";

function Routes() {
  const { dark, colors } = useTheme();
  const db = useSQLiteContext();
  const [waterReminder, setWaterReminder] = useState(false);
  useEffect(() => subscribeToWaterReminders(() => setWaterReminder(true)), []);
  useEffect(() => {
    function update() {
      void reconcileTaskAlerts(db).catch(() => {});
    }
    update();
    const vibration = subscribeToTaskVibration();
    const state = AppState.addEventListener("change", (value) => {
      if (value === "active") update();
    });
    return () => {
      vibration.remove();
      state.remove();
    };
  }, [db]);
  return (
    <>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="quick-create"
          options={{
            presentation: Platform.OS === "web" ? "card" : "formSheet",
            sheetAllowedDetents: [0.64, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 32,
          }}
        />
        <Stack.Screen
          name="intention"
          options={{
            presentation: Platform.OS === "web" ? "card" : "formSheet",
            sheetAllowedDetents: [0.62, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
          }}
        />
      </Stack>
      {waterReminder && (
        <SafeAreaView
          pointerEvents="box-none"
          style={{ position: "absolute", top: 0, left: 16, right: 16 }}
          edges={["top"]}
        >
          <View
            accessibilityRole="alert"
            style={{
              marginTop: 10,
              padding: 14,
              gap: 8,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.surface,
            }}
          >
            <Copy strong>Time to drink water</Copy>
            <Action
              label="Dismiss reminder"
              onPress={() => setWaterReminder(false)}
            />
          </View>
        </SafeAreaView>
      )}
    </>
  );
}
export default function Root() {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const onDatabaseError = useCallback(() => setFailed(true), []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {failed ? (
        <SafeAreaView
          style={{
            flex: 1,
            justifyContent: "center",
            padding: 24,
            backgroundColor: "#FBF8F1",
          }}
        >
          <Text accessibilityRole="alert">
            Routine couldn’t open its local database.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setAttempt(attempt + 1);
              setFailed(false);
            }}
            style={{ paddingVertical: 16 }}
          >
            <Text>Try again</Text>
          </Pressable>
        </SafeAreaView>
      ) : (
        <SQLiteProvider
          key={attempt}
          databaseName="dayflow.db"
          onInit={initialize}
          onError={onDatabaseError}
        >
          <AppearanceProvider>
            <Routes />
          </AppearanceProvider>
        </SQLiteProvider>
      )}
    </GestureHandlerRootView>
  );
}
