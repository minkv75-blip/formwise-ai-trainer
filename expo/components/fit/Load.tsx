import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { kgNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/** A load, set as the stamped numeral of a plate: the figure in the display face, its unit small on the same baseline. */
export function Load({ kg, size = 22, className }: { kg: number | null; size?: number; className?: string }) {
  // No load recorded yet: the row stays quiet until the first session fills it in.
  if (kg === null) return null;
  return (
    <View className={cn("flex-row items-baseline", className)} accessible accessibilityLabel={`${kgNumber(kg)} quilos`}>
      <Text className="font-display text-primary" style={{ fontSize: size, lineHeight: Math.round(size * 1.2), fontVariant: ["tabular-nums"] }}>
        {kgNumber(kg)}
      </Text>
      <Text className="ml-inline text-[13px] text-muted-foreground">kg</Text>
    </View>
  );
}
