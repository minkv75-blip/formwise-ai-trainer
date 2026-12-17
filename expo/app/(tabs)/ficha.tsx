import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Chips } from "@/components/fit/Choice";
import { Icon } from "@/components/fit/Icon";
import { Load } from "@/components/fit/Load";
import { ListSkeleton, LoadError } from "@/components/fit/States";
import { TabScreen } from "@/components/fit/TabScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { swapPlanExercise } from "@/lib/api.gen";
import { keys, useExercises, usePlan } from "@/lib/queries";
import { hairline, useThemeColors } from "@/lib/theme";

export default function Plan() {
  const c = useThemeColors();
  const queryClient = useQueryClient();
  const toast = useToast();
  const plan = usePlan();
  const library = useExercises();
  const [selected, setSelected] = useState<string | null>(null);
  const [swapping, setSwapping] = useState<string | null>(null);
  const days = plan.data ?? [];
  const day = days.find((d) => d.id === selected) ?? days[0];

  const swap = useMutation({
    mutationFn: (input: { id: string; slug: string }) => swapPlanExercise(input),
    onSuccess: (exercise) => {
      toast.show({ message: `Trocado por ${exercise.name}` });
      void queryClient.invalidateQueries({ queryKey: keys.plan });
    },
    onError: () => toast.show({ message: "Não foi possível trocar o exercício" }),
  });

  return (
    <TabScreen
      title="Ficha"
      refreshing={plan.isRefetching}
      onRefresh={() => void plan.refetch()}
      action={
        <Link href="/exercicios" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel="Biblioteca de exercícios" className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
            <Icon sf="books.vertical" md="menu_book" size={24} color={c.foreground} />
          </Pressable>
        </Link>
      }
    >
      {plan.isPending ? (
        <View className="mt-group">
          <ListSkeleton />
        </View>
      ) : plan.isError ? (
        <LoadError what="sua ficha" onRetry={() => void plan.refetch()} />
      ) : !day ? (
        <View className="mt-group gap-item">
          <Text className="text-[17px] leading-[22px] text-foreground">Sua ficha ainda não tem treinos.</Text>
          <Button variant="tinted" className="self-start" onPress={() => router.push("/perfil")}>
            Montar ficha no perfil
          </Button>
        </View>
      ) : (
        <>
          <View className="mt-inset">
            <Chips options={days.map((d) => ({ label: d.name.split(" · ")[0]?.replace("Treino ", "") ?? d.name, value: d.id }))} value={day.id} onChange={setSelected} />
          </View>
          <View className="mt-group">
            <Text className="text-[22px] font-semibold leading-7 text-foreground">{day.name.split(" · ")[1] ?? day.name}</Text>
            <Text className="text-[15px] text-muted-foreground">{day.focus}</Text>
          </View>
          <View className="mt-inset">
            {day.exercises.map((exercise, i) => {
              const alternatives = (library.data?.find((e) => e.slug === exercise.slug)?.alternatives ?? [])
                .flatMap((slug) => library.data?.find((e) => e.slug === slug) ?? [])
                .filter((alt) => !day.exercises.some((e) => e.slug === alt.slug));
              return (
                <View key={exercise.id} className="py-item" style={i > 0 ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
                  <Link href={{ pathname: "/exercicios/[slug]", params: { slug: exercise.slug } }} asChild>
                    <Pressable accessibilityRole="link" accessibilityLabel={`${exercise.name}, ver execução`} className="min-h-[44px] flex-row items-center active:opacity-60">
                      <View className="flex-1 pr-item">
                        <Text className="text-[17px] leading-[22px] text-foreground">{exercise.name}</Text>
                        <Text className="text-[15px] text-muted-foreground">
                          {exercise.sets} × {exercise.reps} · descanso {exercise.restSeconds}s
                        </Text>
                      </View>
                      <Load kg={exercise.loadKg} />
                    </Pressable>
                  </Link>
                  {alternatives.length === 0 ? null : swapping !== exercise.id ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Trocar ${exercise.name}`}
                      onPress={() => setSwapping(exercise.id)}
                      className="min-h-[44px] justify-center self-start active:opacity-60"
                    >
                      <Text className="text-[15px] font-semibold text-primary">Trocar exercício</Text>
                    </Pressable>
                  ) : (
                    <View className="mt-stack rounded-control bg-card px-inset">
                      {alternatives.map((alt, j) => (
                        <Pressable
                          key={alt.slug}
                          accessibilityRole="button"
                          accessibilityLabel={`Trocar por ${alt.name}`}
                          disabled={swap.isPending}
                          onPress={() => {
                            setSwapping(null);
                            swap.mutate({ id: exercise.id, slug: alt.slug });
                          }}
                          className="min-h-[48px] justify-center active:opacity-60"
                          style={j > 0 ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}
                        >
                          <Text className="text-[17px] leading-[22px] text-foreground">{alt.name}</Text>
                          <Text className="text-[13px] text-muted-foreground">{alt.equipment}</Text>
                        </Pressable>
                      ))}
                      <Pressable accessibilityRole="button" onPress={() => setSwapping(null)} className="min-h-[44px] justify-center active:opacity-60" style={{ borderTopWidth: hairline, borderTopColor: c.border }}>
                        <Text className="text-[15px] text-muted-foreground">Manter {exercise.name}</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </>
      )}
    </TabScreen>
  );
}
