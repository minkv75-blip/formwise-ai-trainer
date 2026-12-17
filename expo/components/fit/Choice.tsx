import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { Icon } from "./Icon";

/** One option of a short list where exactly one is picked. */
export function Choice({ title, hint, selected, onPress }: { title: string; hint?: string; selected: boolean; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn("min-h-[56px] flex-row items-center rounded-control px-inset py-item active:opacity-70", selected ? "bg-primary/15" : "bg-card")}
    >
      <View className="flex-1">
        <Text className="text-[17px] font-semibold text-foreground">{title}</Text>
        {hint ? <Text className="text-[15px] text-muted-foreground">{hint}</Text> : null}
      </View>
      {selected ? <Icon sf="checkmark" md="check" color={c.primary} /> : null}
    </Pressable>
  );
}

/** A wrapping row of small options, one picked. */
export function Chips<T extends string | number>({ options, value, onChange }: { options: { label: string; value: T }[]; value: T; onChange: (value: T) => void }) {
  return (
    <View className="flex-row flex-wrap gap-stack" accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => {
              tick();
              onChange(o.value);
            }}
            className={cn("min-h-[44px] min-w-[44px] items-center justify-center rounded-control px-4 active:opacity-70", selected ? "bg-primary" : "bg-card")}
          >
            <Text className={cn("text-[15px] font-semibold", selected ? "text-primary-foreground" : "text-foreground")}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
