import { Link, router } from "expo-router";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/fit/Icon";
import { Load } from "@/components/fit/Load";
import { ListSkeleton, LoadError } from "@/components/fit/States";
import { TabScreen } from "@/components/fit/TabScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { daysAgo, nextDayIndex, sameDay, weekStart } from "@/lib/format";
import { usePlan, useProfile, useSessions } from "@/lib/queries";
import { hairline, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["S", "T", "Q", "Q", "S", "S", "D"];
const WEEKDAY_NAMES = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

export default function Today() {
  const c = useThemeColors();
  const profile = useProfile();
  const plan = usePlan();
  const sessions = useSessions();
  const now = new Date();
  const monday = weekStart(now);

  const days = plan.data ?? [];
  const done = sessions.data ?? [];
  const last = done[0];
  const day = days[nextDayIndex(days.map((d) => d.id), last?.dayId)];
  const [code, name] = day ? day.name.split(" · ") : ["", ""];
  const goal = profile.data?.profile?.daysPerWeek ?? days.length;
  const trained = WEEKDAYS.map((_, i) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return { date, done: done.some((s) => sameDay(new Date(s.performedAt), date)), today: sameDay(date, now) };
  });
  // The weekly goal counts workouts, so two on the same day are two.
  const count = done.filter((s) => new Date(s.performedAt) >= monday).length;

  return (
    <TabScreen
      title="Hoje"
      refreshing={plan.isRefetching || sessions.isRefetching}
      onRefresh={() => {
        void plan.refetch();
        void sessions.refetch();
      }}
      action={
        <Link href="/perfil" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel="Perfil" className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
            <Icon sf="person.crop.circle" md="account_circle" size={28} color={c.foreground} />
          </Pressable>
        </Link>
      }
    >
      <View className="mt-inset flex-row justify-between" accessible accessibilityLabel={`${count} de ${goal} treinos nesta semana`}>
        {trained.map((d, i) => (
          <View key={i} className="items-center gap-inline">
            <View
              className={cn("h-[40px] w-[40px] items-center justify-center rounded-full", d.done ? "bg-primary" : "bg-card")}
              style={d.today && !d.done ? { borderWidth: 2, borderColor: c.primary } : undefined}
              accessibilityLabel={`${WEEKDAY_NAMES[i]}${d.done ? ", treino feito" : ""}`}
            >
              <Text className={cn("font-display text-[17px]", d.done ? "text-primary-foreground" : d.today ? "text-foreground" : "text-muted-foreground")}>{WEEKDAYS[i]}</Text>
            </View>
          </View>
        ))}
      </View>
      <Text className="mt-stack text-[15px] text-muted-foreground">
        {count} de {goal} treinos nesta semana
      </Text>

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
          <View className="mt-group">
            <Text className="text-[15px] text-muted-foreground">Próximo treino</Text>
            <Text accessibilityRole="header" className="font-display text-foreground" style={{ fontSize: 64, lineHeight: 74, letterSpacing: -1 }}>
              {(code ?? "").toUpperCase()}
            </Text>
            <Text className="text-[22px] font-semibold leading-7 text-foreground">{name || day.focus}</Text>
            {name ? <Text className="text-[15px] text-muted-foreground">{day.focus}</Text> : null}
          </View>

          <Button className="mt-inset min-h-[52px]" onPress={() => router.push({ pathname: "/sessao/[dayId]", params: { dayId: day.id } })}>
            Começar treino
          </Button>

          <View className="mt-group">
            {day.exercises.map((exercise, i) => (
              <View key={exercise.id} className="min-h-[56px] flex-row items-center py-stack" style={i > 0 ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
                <View className="flex-1 pr-item">
                  <Text className="text-[17px] leading-[22px] text-foreground">{exercise.name}</Text>
                  <Text className="text-[15px] text-muted-foreground">
                    {exercise.sets} × {exercise.reps}
                  </Text>
                </View>
                <Load kg={exercise.loadKg} />
              </View>
            ))}
          </View>

          {last ? (
            <Text className="mt-group text-[15px] text-muted-foreground">
              Último treino: {last.dayName}, {daysAgo(last.performedAt)}
            </Text>
          ) : null}
        </>
      )}
    </TabScreen>
  );
}
