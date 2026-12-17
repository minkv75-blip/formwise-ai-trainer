import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import type { ColorValue } from "react-native";

import { symbolProps } from "@/lib/symbols";

/** One system symbol, drawn on iPhone, Android and the web alike. */
export function Icon({ sf, md, size = 20, color }: { sf: SFSymbol; md: AndroidSymbol; size?: number; color: ColorValue }) {
  return <SymbolView {...symbolProps(sf, { android: md })} size={size} tintColor={color} />;
}
