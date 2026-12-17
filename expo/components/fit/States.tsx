import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

/** Placeholder rows in the shape of a list while it loads. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <View className="gap-item" accessibilityLabel="Carregando">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="min-h-[56px] rounded-control bg-muted" style={{ opacity: 1 - i * 0.14 }} />
      ))}
    </View>
  );
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-start gap-item py-inset">
      <Text className="text-[17px] text-foreground">Não foi possível carregar {what}.</Text>
      <Button variant="tinted" onPress={onRetry}>
        Tentar de novo
      </Button>
    </View>
  );
}
