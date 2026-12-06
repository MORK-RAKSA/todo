import { useState } from "react";
import type { ComponentProps } from "react";
import { Modal, View } from "react-native";
import { Action, Copy } from "../ui";
import { PrimaryButton } from "../feature-controls";
import { useTheme } from "../../theme/appearance";
import type { NativeDatePicker as NativePicker } from "./native-date-picker";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function NativeDatePicker({
  title,
  initial,
  mode,
  onCancel,
  onConfirm,
}: ComponentProps<typeof NativePicker>) {
  const [value, setValue] = useState(
    mode === "date"
      ? `${initial.getFullYear()}-${pad(initial.getMonth() + 1)}-${pad(initial.getDate())}`
      : `${pad(initial.getHours())}:${pad(initial.getMinutes())}`,
  );
  const { colors, dark } = useTheme();

  function confirm() {
    if (!value) return;
    const selected = new Date(initial);
    if (mode === "date") {
      const [year, month, day] = value.split("-").map(Number);
      selected.setFullYear(year, month - 1, day);
    } else {
      const [hour, minute] = value.split(":").map(Number);
      selected.setHours(hour, minute, 0, 0);
    }
    onConfirm(selected);
  }

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onCancel}>
      <View
        className="flex-1 justify-center p-6"
        style={{ backgroundColor: "#00000045" }}
      >
        <View
          className="gap-4 rounded-[26px] p-4"
          style={{ backgroundColor: colors.surface }}
        >
          <Copy size={20} strong>
            {title}
          </Copy>
          <input
            type={mode}
            aria-label={title}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            style={{ fontSize: 16, colorScheme: dark ? "dark" : "light" }}
          />
          <View className="flex-row items-center gap-2">
            <View className="flex-1">
              <Action label="Cancel" onPress={onCancel} />
            </View>
            <View className="flex-1">
              <PrimaryButton tone="violet" label="Done" onPress={confirm} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
