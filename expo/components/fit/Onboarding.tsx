import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { saveProfile, type GetProfileOutput } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { EXPERIENCES, FOCUS_OPTIONS, GOALS, readBody, type Experience, type Focus, type Goal } from "@/lib/profile-form";
import { keys } from "@/lib/queries";

import { Chips, Choice } from "./Choice";

const STEPS = ["Seu perfil físico", "Experiência e objetivo", "Sua semana"] as const;

export function Onboarding({ profile }: { profile: GetProfileOutput["profile"] }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [body, setBody] = useState({
    fullName: profile?.fullName ?? "",
    age: profile?.age ? String(profile.age) : "",
    heightCm: profile?.heightCm ? String(profile.heightCm) : "",
    weightKg: profile?.weightKg ? String(profile.weightKg) : "",
  });
  const [experience, setExperience] = useState<Experience>("iniciante");
  const [goal, setGoal] = useState<Goal>("hipertrofia");
  const [days, setDays] = useState(3);
  const [focus, setFocus] = useState<Focus | "nenhum">("nenhum");
  const [message, setMessage] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const parsed = readBody(body);
      if (!parsed.ok) throw new Error(parsed.message);
      return saveProfile({ ...parsed.value, experience, goal, daysPerWeek: days, focus: focus === "nenhum" ? null : focus, rebuildPlan: true });
    },
    onSuccess: (saved) => {
      success();
      queryClient.setQueryData(keys.profile, { profile: saved });
      void queryClient.invalidateQueries();
    },
    onError: () => setMessage("Não foi possível montar sua ficha. Tente de novo."),
  });

  function next() {
    setMessage(null);
    if (step === 0) {
      const parsed = readBody(body);
      if (!parsed.ok) return setMessage(parsed.message);
    }
    if (step < 2) setStep(step + 1);
    else save.mutate();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32, paddingHorizontal: 20 }}
      >
        <Text className="text-[13px] text-muted-foreground">Passo {step + 1} de 3</Text>
        <Text accessibilityRole="header" className="mt-inline font-display text-[34px] leading-[41px] text-foreground">
          {STEPS[step]}
        </Text>

        {step === 0 ? (
          <View className="mt-group gap-item">
            <Input accessibilityLabel="Nome" placeholder="Nome" value={body.fullName} onChangeText={(fullName) => setBody({ ...body, fullName })} autoComplete="name" textContentType="name" />
            <Input accessibilityLabel="Idade" placeholder="Idade" value={body.age} onChangeText={(age) => setBody({ ...body, age })} keyboardType="number-pad" />
            <Input accessibilityLabel="Altura em centímetros" placeholder="Altura (cm)" value={body.heightCm} onChangeText={(heightCm) => setBody({ ...body, heightCm })} keyboardType="decimal-pad" />
            <Input accessibilityLabel="Peso em quilos" placeholder="Peso (kg)" value={body.weightKg} onChangeText={(weightKg) => setBody({ ...body, weightKg })} keyboardType="decimal-pad" />
          </View>
        ) : null}

        {step === 1 ? (
          <View className="mt-group">
            <Text className="mb-item text-[15px] text-muted-foreground">Experiência na academia</Text>
            <View className="gap-stack" accessibilityRole="radiogroup">
              {EXPERIENCES.map((o) => (
                <Choice key={o.value} title={o.title} hint={o.hint} selected={experience === o.value} onPress={() => setExperience(o.value)} />
              ))}
            </View>
            <Text className="mb-item mt-group text-[15px] text-muted-foreground">Objetivo</Text>
            <View className="gap-stack" accessibilityRole="radiogroup">
              {GOALS.map((o) => (
                <Choice key={o.value} title={o.title} hint={o.hint} selected={goal === o.value} onPress={() => setGoal(o.value)} />
              ))}
            </View>
          </View>
        ) : null}

        {step === 2 ? (
          <View className="mt-group">
            <Text className="mb-item text-[15px] text-muted-foreground">Treinos por semana</Text>
            <Chips options={[2, 3, 4, 5, 6].map((n) => ({ label: String(n), value: n }))} value={days} onChange={setDays} />
            <Text className="mb-item mt-group text-[15px] text-muted-foreground">Dar mais atenção a</Text>
            <Chips options={FOCUS_OPTIONS} value={focus} onChange={setFocus} />
          </View>
        ) : null}

        {message ? <Text className="mt-inset text-[15px] text-destructive">{message}</Text> : null}

        <View className="mt-group gap-stack">
          <Button onPress={next} disabled={save.isPending} className="min-h-[52px]">
            {step < 2 ? "Continuar" : save.isPending ? "Montando sua ficha…" : "Montar minha ficha"}
          </Button>
          {step > 0 ? (
            <Button variant="ghost" onPress={() => setStep(step - 1)} disabled={save.isPending}>
              Voltar
            </Button>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
