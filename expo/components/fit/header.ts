import type { NativeStackNavigationOptions } from "expo-router/native-stack";
import { Platform } from "react-native";

import type { ThemeColors } from "@/lib/theme";

/** Native header of a pushed screen, in the app's colors. */
export function pushedHeader(title: string, c: ThemeColors): NativeStackNavigationOptions {
  return {
    headerShown: true,
    title,
    headerBackTitle: "Voltar",
    headerTintColor: c.primary,
    headerTitleStyle: { color: c.foreground },
    headerShadowVisible: false,
    headerStyle: Platform.OS === "ios" ? undefined : { backgroundColor: c.background },
    contentStyle: { backgroundColor: c.background },
  };
}
