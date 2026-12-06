import { useState } from "react";
import { Modal, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Action, Copy } from "../ui";
import { PrimaryButton } from "../feature-controls";
import { useTheme } from "../../theme/appearance";

export function NativeDatePicker({
  title,
  initial,
  mode,
  onCancel,
  onConfirm,
}: {
  title: string;
  initial: Date;
  mode: "date" | "time";
  onCancel: () => void;
  onConfirm: (date: Date) => void;
}) {
  const [value, setValue] = useState(initial);
  const { colors, dark } = useTheme();
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onCancel}>
      <View
        accessibilityViewIsModal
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
          <DateTimePicker
            accessibilityLabel={title}
            value={value}
            mode={mode}
            display="spinner"
            themeVariant={dark ? "dark" : "light"}
            onValueChange={(_, selected) => setValue(selected)}
          />
          <View className="flex-row items-center gap-2">
            <View className="flex-1">
              <Action label="Cancel" onPress={onCancel} />
            </View>
            <View className="flex-1">
              <PrimaryButton
                tone="violet"
                label="Done"
                onPress={() => onConfirm(value)}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
