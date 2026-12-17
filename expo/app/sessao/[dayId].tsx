import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { pushedHeader } from "@/components/fit/header";
import { Icon } from "@/components/fit/Icon";
import { ListSkeleton, LoadError } from "@/components/fit/States";
import { Countdown } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { finishSession, type GetPlanOutput } from "@/lib/api.gen";
import { kgNumber, parseNumber } from "@/lib/format";
import { impact, success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { keys, usePlan } from "@/lib/queries";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Day = GetPlanOutput["days"][number];
type SetState = { load: string; reps: string; done: boolean };
type Sets = Record<string, SetState[]>;

function startingSets(day: Day): Sets {
  return Object.fromEntries(
    day.exercises.map((exercise) => {
      const reps = /\d+/.exec(exercise.reps)?.[0] ?? "";
      const load = exercise.loadKg === null ? "" : kgNumber(exercise.loadKg);
      return [exercise.id, Array.from({ length: exercise.sets }, () => ({ load, reps, done: false }))];
    }),
  );
}

export default function SessionScreen() {
  const { dayId } = useLocalSearchParams<{ dayId: string }>();
  const c = useThemeColors();
  const plan = usePlan();
  const day = plan.data?.find((d) => d.id === dayId);
  return (
    <>
      <Stack.Screen options={pushedHeader(day?.name.split(" · ")[0] ?? "Treino", c)} />
      {plan.isPending ? (
        <View className="flex-1 bg-background p-margin">
          <ListSkeleton />
        </View>
      ) : plan.isError ? (
        <View className="flex-1 bg-background p-margin">
          <LoadError what="o treino" onRetry={() => void plan.refetch()} />
        </View>
      ) : !day ? (
        <View className="flex-1 bg-background p-margin">
          <Text className="text-[17px] leading-[22px] text-foreground">Este treino não está mais na sua ficha.</Text>
          <Button className="mt-inset self-start" variant="tinted" onPress={() => router.back()}>
            Voltar
          </Button>
        </View>
      ) : (
        <Session day={day} />
      )}
    </>
  );
}

function Session({ day }: { day: Day }) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const draftKey = `fitpersonal.sessao.${day.id}`;
  const [sets, setSets] = useState<Sets>(() => startingSets(day));
  const [restEnd, setRestEnd] = useState<Date | null>(null);
  const [summary, setSummary] = useState<{ sets: number; volume: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // A workout left midway comes back as it was.
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(draftKey).then((raw) => {
      if (!alive || !raw) return;
      try {
        const saved = JSON.parse(raw) as Sets;
        setSets((current) => Object.fromEntries(Object.entries(current).map(([id, rows]) => [id, rows.map((row, i) => saved[id]?.[i] ?? row)])));
      } catch {
        void AsyncStorage.removeItem(draftKey);
      }
    });
    return () => {
      alive = false;
    };
  }, [draftKey]);

  function update(exerciseId: string, index: number, patch: Partial<SetState>) {
    setSets((current) => {
      const next = { ...current, [exerciseId]: (current[exerciseId] ?? []).map((s, i) => (i === index ? { ...s, ...patch } : s)) };
      void AsyncStorage.setItem(draftKey, JSON.stringify(next));
      return next;
    });
  }

  const all = Object.values(sets).flat();
  const doneCount = all.filter((s) => s.done).length;

  const finish = useMutation({
    mutationFn: async () => {
      const rows = day.exercises.flatMap((exercise) =>
        (sets[exercise.id] ?? []).flatMap((s, i) => (s.done ? [{ exerciseId: exercise.id, setNumber: i + 1, reps: Math.round(parseNumber(s.reps) ?? 0), loadKg: parseNumber(s.load) ?? 0 }] : [])),
      );
      await finishSession({ dayId: day.id, sets: rows });
      return { sets: rows.length, volume: rows.reduce((sum, r) => sum + r.reps * r.loadKg, 0) };
    },
    onSuccess: (result) => {
      success();
      setRestEnd(null);
      setSummary(result);
      void AsyncStorage.removeItem(draftKey);
      void queryClient.invalidateQueries({ queryKey: keys.plan });
      void queryClient.invalidateQueries({ queryKey: keys.sessions });
      void queryClient.invalidateQueries({ queryKey: keys.logs });
    },
    onError: () => setMessage("Não foi possível salvar o treino. Suas séries continuam aqui: tente de novo."),
  });

  if (summary) {
    return (
      <View className="flex-1 justify-center bg-background px-margin" style={{ paddingBottom: insets.bottom + 20 }}>
        <Text className="text-[15px] text-muted-foreground">{day.name}</Text>
        <Text accessibilityRole="header" className="font-display text-primary" style={{ fontSize: 64, lineHeight: 70, letterSpacing: -1 }}>
          TREINO{"\n"}CONCLUÍDO
        </Text>
        <Text className="mt-inset text-[22px] font-semibold leading-7 text-foreground">
          {summary.sets} {summary.sets === 1 ? "série" : "séries"}
          {summary.volume > 0 ? ` e ${kgNumber(Math.round(summary.volume))} kg levantados` : ""}
        </Text>
        <Text className="mt-stack text-[17px] leading-[22px] text-muted-foreground">As cargas de hoje já estão na sua ficha.</Text>
        <Button className="mt-group min-h-[52px]" onPress={() => router.back()}>
          Voltar para Hoje
        </Button>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        className="flex-1"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 }]}
      >
        <Text className="text-[22px] font-semibold leading-7 text-foreground">{day.name.split(" · ")[1] ?? day.name}</Text>
        <Text className="text-[15px] text-muted-foreground">
          {doneCount} de {all.length} séries feitas
        </Text>

        {day.exercises.map((exercise) => (
          <View key={exercise.id} className="mt-group">
            <Text accessibilityRole="header" className="text-[17px] font-semibold leading-[22px] text-foreground">
              {exercise.name}
            </Text>
            <Text className="text-[15px] text-muted-foreground">
              {exercise.sets} × {exercise.reps} · descanso {exercise.restSeconds}s
            </Text>
            <View className="mt-item gap-stack">
              {(sets[exercise.id] ?? []).map((set, i) => (
                <View key={i} className="flex-row items-center gap-stack">
                  <Text className="w-[20px] font-display text-[17px] text-muted-foreground">{i + 1}</Text>
                  <TextInput
                    value={set.load}
                    onChangeText={(load) => update(exercise.id, i, { load })}
                    keyboardType="decimal-pad"
                    selectTextOnFocus
                    placeholder="0"
                    placeholderTextColor={c.mutedForeground}
                    accessibilityLabel={`${exercise.name}, série ${i + 1}, carga em quilos`}
                    className={cn("min-h-[44px] min-w-0 flex-1 rounded-control bg-input px-item text-center font-display text-[22px]", set.done ? "text-primary" : "text-foreground")}
                    style={{ fontVariant: ["tabular-nums"] }}
                  />
                  <Text className="w-[20px] text-[13px] text-muted-foreground">kg</Text>
                  <TextInput
                    value={set.reps}
                    onChangeText={(reps) => update(exercise.id, i, { reps })}
                    keyboardType="number-pad"
                    selectTextOnFocus
                    placeholder="0"
                    placeholderTextColor={c.mutedForeground}
                    accessibilityLabel={`${exercise.name}, série ${i + 1}, repetições`}
                    className="min-h-[44px] min-w-0 flex-1 rounded-control bg-input px-item text-center font-display text-[22px] text-foreground"
                    style={{ fontVariant: ["tabular-nums"] }}
                  />
                  <Text className="w-[32px] text-[13px] text-muted-foreground">reps</Text>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: set.done }}
                    accessibilityLabel={`${exercise.name}, série ${i + 1} feita`}
                    onPress={() => {
                      if (set.done) {
                        tick();
                        update(exercise.id, i, { done: false });
                      } else {
                        impact();
                        update(exercise.id, i, { done: true });
                        // The load just used fills the sets below that have none yet.
                        (sets[exercise.id] ?? []).forEach((later, j) => {
                          if (j > i && !later.done && !later.load.trim() && set.load.trim()) update(exercise.id, j, { load: set.load });
                        });
                        setRestEnd(new Date(Date.now() + exercise.restSeconds * 1000));
                      }
                    }}
                    className={cn("h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70", set.done ? "bg-primary" : "bg-secondary")}
                  >
                    <Icon sf="checkmark" md="check" size={20} color={set.done ? c.primaryForeground : c.mutedForeground} />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        ))}
        {message ? <Text className="mt-inset text-[15px] text-destructive">{message}</Text> : null}
      </ScrollView>

      <View className="bg-background px-margin pt-item" style={[readable, { paddingBottom: insets.bottom + 12 }]}>
        {restEnd ? (
          <View className="mb-item min-h-[52px] flex-row items-center rounded-control bg-card px-inset">
            <Text className="flex-1 text-[17px] text-foreground">Descanso</Text>
            <Countdown
              to={restEnd}
              size={28}
              weight="bold"
              color={c.primary}
              onEnd={() => {
                success();
                setRestEnd(null);
              }}
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Pular descanso" onPress={() => setRestEnd(null)} className="ml-inset min-h-[44px] justify-center active:opacity-60">
              <Text className="text-[17px] text-primary">Pular</Text>
            </Pressable>
          </View>
        ) : null}
        <Button className="min-h-[52px]" disabled={doneCount === 0 || finish.isPending} style={{ opacity: doneCount === 0 ? 0.4 : 1 }} onPress={() => finish.mutate()}>
          {finish.isPending ? "Salvando…" : doneCount === 0 ? "Marque uma série para concluir" : "Concluir treino"}
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}
