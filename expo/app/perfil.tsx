import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chips } from "@/components/fit/Choice";
import { pushedHeader } from "@/components/fit/header";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteAccount, saveProfile } from "@/lib/api.gen";
import { kgNumber } from "@/lib/format";
import { readable } from "@/lib/layout";
import { EXPERIENCES, FOCUS_OPTIONS, GOALS, readBody, type Experience, type Focus, type Goal } from "@/lib/profile-form";
import { keys, useProfile } from "@/lib/queries";
import { signOut, useSession } from "@/lib/supabase-auth";
import { hairline, useThemeColors } from "@/lib/theme";

// A value a newer backend may send that this version does not know falls back to the default.
function known<T extends string>(value: T | "__unknown__" | null | undefined, fallback: T): T {
  return value && value !== "__unknown__" ? value : fallback;
}

const PLANS = [
  { name: "Gratuito", features: "Fichas básicas e histórico" },
  { name: "Premium", features: "IA, adaptação e estatísticas" },
  { name: "Pro", features: "IA avançada e acompanhamento completo" },
];

export default function ProfileScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const toast = useToast();
  const profile = useProfile().data?.profile;
  const email = useSession().session?.user.email;
  const [body, setBody] = useState({
    fullName: profile?.fullName ?? "",
    age: profile?.age ? String(profile.age) : "",
    heightCm: profile?.heightCm ? kgNumber(profile.heightCm) : "",
    weightKg: profile?.weightKg ? kgNumber(profile.weightKg) : "",
  });
  const [goal, setGoal] = useState<Goal>(known(profile?.goal, "hipertrofia"));
  const [experience, setExperience] = useState<Experience>(known(profile?.experience, "iniciante"));
  const [days, setDays] = useState(profile?.daysPerWeek ?? 3);
  const [focus, setFocus] = useState<Focus | "nenhum">(known<Focus | "nenhum">(profile?.focus, "nenhum"));
  const [message, setMessage] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"plan" | "delete" | null>(null);

  const save = useMutation({
    mutationFn: async (rebuildPlan: boolean) => {
      const parsed = readBody(body);
      if (!parsed.ok) throw new Error(parsed.message);
      const saved = await saveProfile({ ...parsed.value, experience, goal, daysPerWeek: days, focus: focus === "nenhum" ? null : focus, rebuildPlan });
      return { saved, rebuildPlan };
    },
    onSuccess: ({ saved, rebuildPlan }) => {
      setMessage(null);
      setConfirm(null);
      queryClient.setQueryData(keys.profile, { profile: saved });
      if (rebuildPlan) {
        void queryClient.invalidateQueries({ queryKey: keys.plan });
        toast.show({ message: "Nova ficha montada" });
        router.back();
      } else {
        toast.show({ message: "Perfil atualizado" });
      }
    },
    onError: (error) => setMessage(error instanceof Error && / entre |Informe/.test(error.message) ? error.message : "Não foi possível salvar o perfil."),
  });

  const remove = useMutation({
    mutationFn: deleteAccount,
    // The account is gone: ending its session sends the app to the entry screen, which clears what was cached.
    onSuccess: () => void signOut(),
    onError: () => setMessage("Não foi possível excluir a conta. Tente de novo."),
  });

  const busy = save.isPending || remove.isPending;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <Stack.Screen options={pushedHeader("Perfil", c)} />
      <ScrollView
        className="flex-1"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }]}
      >
        <Text className="mb-item text-[15px] text-muted-foreground">Perfil físico</Text>
        <View className="gap-stack">
          <Input accessibilityLabel="Nome" placeholder="Nome" value={body.fullName} onChangeText={(fullName) => setBody({ ...body, fullName })} autoComplete="name" textContentType="name" />
          <View className="flex-row gap-stack">
            <Input className="flex-1" accessibilityLabel="Idade" placeholder="Idade" value={body.age} onChangeText={(age) => setBody({ ...body, age })} keyboardType="number-pad" />
            <Input className="flex-1" accessibilityLabel="Altura em centímetros" placeholder="Altura (cm)" value={body.heightCm} onChangeText={(heightCm) => setBody({ ...body, heightCm })} keyboardType="decimal-pad" />
            <Input className="flex-1" accessibilityLabel="Peso em quilos" placeholder="Peso (kg)" value={body.weightKg} onChangeText={(weightKg) => setBody({ ...body, weightKg })} keyboardType="decimal-pad" />
          </View>
        </View>

        <Text className="mb-item mt-group text-[15px] text-muted-foreground">Objetivo</Text>
        <Chips options={GOALS.map((o) => ({ label: o.title, value: o.value }))} value={goal} onChange={setGoal} />
        <Text className="mb-item mt-group text-[15px] text-muted-foreground">Experiência</Text>
        <Chips options={EXPERIENCES.map((o) => ({ label: o.title, value: o.value }))} value={experience} onChange={setExperience} />
        <Text className="mb-item mt-group text-[15px] text-muted-foreground">Treinos por semana</Text>
        <Chips options={[2, 3, 4, 5, 6].map((n) => ({ label: String(n), value: n }))} value={days} onChange={setDays} />
        <Text className="mb-item mt-group text-[15px] text-muted-foreground">Dar mais atenção a</Text>
        <Chips options={FOCUS_OPTIONS} value={focus} onChange={setFocus} />

        {message ? <Text className="mt-inset text-[15px] text-destructive">{message}</Text> : null}

        <View className="mt-group gap-stack">
          <Button className="min-h-[52px]" disabled={busy} onPress={() => save.mutate(false)}>
            {save.isPending && !save.variables ? "Salvando…" : "Salvar perfil"}
          </Button>
          {confirm === "plan" ? (
            <View className="gap-stack rounded-control bg-card p-inset">
              <Text className="text-[17px] leading-[22px] text-foreground">A ficha atual será substituída por uma nova, montada com este perfil. O histórico de cargas continua guardado.</Text>
              <Button disabled={busy} onPress={() => save.mutate(true)}>
                {save.isPending ? "Montando…" : "Substituir minha ficha"}
              </Button>
              <Button variant="ghost" disabled={busy} onPress={() => setConfirm(null)}>
                Cancelar
              </Button>
            </View>
          ) : (
            <Button variant="tinted" disabled={busy} onPress={() => setConfirm("plan")}>
              Montar nova ficha
            </Button>
          )}
        </View>

        <Text className="mb-inline mt-pause text-[15px] text-muted-foreground">Planos</Text>
        {PLANS.map((plan, i) => (
          <View key={plan.name} className="min-h-[52px] justify-center py-stack" style={i > 0 ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
            <Text className="text-[17px] font-semibold leading-[22px] text-foreground">{plan.name}</Text>
            <Text className="text-[15px] text-muted-foreground">{plan.features}</Text>
          </View>
        ))}
        <Text className="mt-stack text-[15px] text-muted-foreground">Por enquanto, todos os recursos estão liberados para você.</Text>

        <Text className="mb-inline mt-pause text-[15px] text-muted-foreground">Conta</Text>
        {email ? <Text className="mb-stack text-[17px] leading-[22px] text-foreground">{email}</Text> : null}
        <Button variant="tinted" disabled={busy} onPress={() => void signOut()}>
          Sair
        </Button>

        <View className="mt-stack">
          {confirm === "delete" ? (
            <View className="gap-stack rounded-control bg-card p-inset">
              <Text className="text-[17px] leading-[22px] text-foreground">Sua conta, ficha, histórico, medidas e conversa com o personal serão apagados para sempre, aqui e no site.</Text>
              <Button className="bg-destructive active:bg-destructive/90" disabled={busy} onPress={() => remove.mutate()}>
                {remove.isPending ? "Excluindo…" : "Excluir minha conta"}
              </Button>
              <Button variant="ghost" disabled={busy} onPress={() => setConfirm(null)}>
                Cancelar
              </Button>
            </View>
          ) : (
            <Button variant="ghost" disabled={busy} onPress={() => setConfirm("delete")}>
              Excluir conta
            </Button>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
