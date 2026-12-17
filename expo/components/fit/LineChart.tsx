import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";

import { useThemeColors } from "@/lib/theme";

/** A plain trend line over evenly spaced values, the last one marked. */
export function LineChart({ values, height = 56, label }: { values: number[]; height?: number; label: string }) {
  const c = useThemeColors();
  const [width, setWidth] = useState(0);
  const pad = 6;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, i) => ({
    x: values.length === 1 ? width - pad : pad + (i * (width - pad * 2)) / (values.length - 1),
    y: pad + (1 - (value - min) / span) * (height - pad * 2),
  }));
  const last = points[points.length - 1];
  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={label}>
      {width > 0 && last ? (
        <Svg width={width} height={height}>
          {points.length > 1 ? (
            <Polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={c.primary} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ) : null}
          <Circle cx={last.x} cy={last.y} r={4} fill={c.primary} />
        </Svg>
      ) : null}
    </View>
  );
}
