import type { ReactNode } from "react";
import { Platform, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

/** Insets of a tab's scroll content: iOS tab bars inset it themselves. */
export function useTabInsets() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return { top: Platform.OS === "ios" ? 0 : insets.top, bottom: clearance };
}

/** A tab's scrolling page with its title set in the plate lettering and pull to refresh. */
export function TabScreen({ title, action, refreshing, onRefresh, children }: { title: string; action?: ReactNode; refreshing: boolean; onRefresh: () => void; children: ReactNode }) {
  const c = useThemeColors();
  const pad = useTabInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
      contentContainerStyle={[readable, { paddingTop: pad.top + 16, paddingBottom: pad.bottom + 32, paddingHorizontal: 20 }]}
    >
      <View className="min-h-[44px] flex-row items-center justify-between">
        <Text accessibilityRole="header" className="flex-1 font-display text-[34px] leading-[41px] text-foreground">
          {title}
        </Text>
        {action}
      </View>
      {children}
    </ScrollView>
  );
}
