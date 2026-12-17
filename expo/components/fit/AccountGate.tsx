import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ApiError } from "@/lib/api.gen";
import { useProfile } from "@/lib/queries";

import { Onboarding } from "./Onboarding";
import { ListSkeleton } from "./States";

export function Wordmark({ size = 40 }: { size?: number }) {
  return (
    <Text accessibilityRole="header" className="font-display text-foreground" style={{ fontSize: size, lineHeight: Math.round(size * 1.2), letterSpacing: -0.5 }}>
      FIT<Text className="font-display text-primary" style={{ fontSize: size }}>PERSONAL</Text>
    </Text>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background px-margin" style={{ paddingTop: insets.top + 48, paddingBottom: insets.bottom + 20 }}>
      <Wordmark />
      <View className="mt-group flex-1">{children}</View>
    </View>
  );
}

/** Shows the app only to a signed-in person with a profile; otherwise the screen that gets them there. */
export function AccountGate({ children }: { children: ReactNode }) {
  const profile = useProfile();

  if (profile.isPending) {
    return (
      <Shell>
        <ListSkeleton rows={4} />
      </Shell>
    );
  }

  if (profile.isError) {
    if (profile.error instanceof ApiError && profile.error.status === 401) {
      return (
        <Shell>
          <Text className="text-[22px] font-semibold leading-7 text-foreground">Seu personal trainer, com a mesma conta do site.</Text>
          <Text className="mt-item text-[17px] leading-[22px] text-muted-foreground">
            Ficha, cargas e conversa com o personal aparecem aqui assim que você entrar.
          </Text>
          <Text className="mt-group text-[15px] leading-5 text-muted-foreground">A entrada pelo aplicativo ainda está sendo ligada.</Text>
        </Shell>
      );
    }
    return (
      <Shell>
        <Text className="text-[17px] leading-[22px] text-foreground">Não foi possível falar com o FITPERSONAL agora. Confira sua internet.</Text>
        <Button className="mt-inset self-start" variant="tinted" onPress={() => void profile.refetch()}>
          Tentar de novo
        </Button>
      </Shell>
    );
  }

  if (!profile.data.profile?.onboarded) return <Onboarding profile={profile.data.profile} />;
  return <>{children}</>;
}
