import { createContext, PropsWithChildren, useContext, useState } from "react";
import { useColorScheme } from "react-native";
import { useSQLiteContext } from "../database/provider";
import { database } from "../database/client";
import { preferences } from "../database/schema";
import { palettes } from "./tokens";

export type Appearance = "system" | "light" | "dark";
const Theme = createContext<{
  appearance: Appearance;
  dark: boolean;
  colors: typeof palettes.light;
  save: (value: Appearance) => Promise<void>;
} | null>(null);

export function AppearanceProvider({ children }: PropsWithChildren) {
  const db = database(useSQLiteContext());
  const [appearance, setAppearance] = useState<Appearance>(() => {
    const value = db.query.preferences
      .findFirst({ where: (row, { eq }) => eq(row.key, "appearance") })
      .sync()?.value;
    return value === "light" || value === "dark" ? value : "system";
  });
  const system = useColorScheme();
  const dark = (appearance === "system" ? system : appearance) === "dark";
  async function save(value: Appearance) {
    await db
      .insert(preferences)
      .values({ key: "appearance", value })
      .onConflictDoUpdate({ target: preferences.key, set: { value } })
      .run();
    setAppearance(value);
  }
  return (
    <Theme.Provider
      value={{
        appearance,
        dark,
        colors: palettes[dark ? "dark" : "light"],
        save,
      }}
    >
      {children}
    </Theme.Provider>
  );
}
export function useTheme() {
  const theme = useContext(Theme);
  if (!theme) throw new Error("AppearanceProvider is missing.");
  return theme;
}
