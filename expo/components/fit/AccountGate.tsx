import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { ApiError } from "@/lib/api.gen";
import { useProfile } from "@/lib/queries";
import { signOut, useSession } from "@/lib/supabase-auth";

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

// Google's own mark; its colors and shape stay as Google publishes them.
const GOOGLE_G = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;

function SignIn() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setPending(true);
    setFailed(false);
    const result = await lovable.auth.signInWithOAuth("google");
    setPending(false);
    // Closing the browser is a choice, not a failure.
    if (result.error && !(result.error instanceof NativeSignInError && result.error.code === "cancelled")) setFailed(true);
  }

  return (
    <Shell>
      <Text className="text-[22px] font-semibold leading-7 text-foreground">Seu personal trainer, com a mesma conta do site.</Text>
      <Text className="mt-item text-[17px] leading-[22px] text-muted-foreground">
        Ficha, cargas e conversa com o personal aparecem aqui assim que você entrar.
      </Text>
      <View className="flex-1" />
      {failed ? <Text className="mb-inset text-[15px] leading-5 text-destructive">Não foi possível entrar. Tente de novo.</Text> : null}
      {/* Google's dark theme, as its branding rules ask; the app is dark in both appearances. */}
      <Pressable
        accessibilityRole="button"
        disabled={pending}
        onPress={() => void signIn()}
        className={`min-h-[52px] flex-row items-center justify-center rounded-control border border-[#8E918F] bg-[#131314] active:bg-[#1f1f20] ${Platform.OS === "ios" ? "gap-3 px-4" : "gap-2.5 px-3"} ${pending ? "opacity-60" : ""}`}
      >
        <SvgXml xml={GOOGLE_G} width={18} height={18} accessible={false} />
        <Text className="text-[14px] font-medium leading-5 text-[#E3E3E3]">{pending ? "Entrando…" : "Continuar com Google"}</Text>
      </Pressable>
      <Text className="mt-inset text-[13px] leading-[18px] text-muted-foreground">
        As orientações do FITPERSONAL não substituem avaliação médica ou de um profissional de educação física.
      </Text>
    </Shell>
  );
}

/** Shows the app only to a signed-in person with a profile; otherwise the screen that gets them there. */
export function AccountGate({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const queryClient = useQueryClient();
  const userId = session?.user.id ?? null;
  const cachedFor = useRef<string | null>(null);

  useEffect(() => {
    if (loading) return;
    // Nothing cached for one account may be shown to the next one on this phone.
    if (cachedFor.current !== null && cachedFor.current !== userId) queryClient.clear();
    cachedFor.current = userId;
  }, [loading, userId, queryClient]);

  if (loading) {
    return (
      <Shell>
        <ListSkeleton rows={4} />
      </Shell>
    );
  }
  if (!userId) return <SignIn />;
  return <Account key={userId}>{children}</Account>;
}

function Account({ children }: { children: ReactNode }) {
  const profile = useProfile();
  // The account behind this session no longer exists or its session ended: back to the entry screen.
  const rejected = profile.isError && profile.error instanceof ApiError && profile.error.status === 401;

  useEffect(() => {
    if (rejected) void signOut();
  }, [rejected]);

  if (profile.isPending || rejected) {
    return (
      <Shell>
        <ListSkeleton rows={4} />
      </Shell>
    );
  }

  if (profile.isError) {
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
