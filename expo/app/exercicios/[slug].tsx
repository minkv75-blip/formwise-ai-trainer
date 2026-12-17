import { Link, Stack, useLocalSearchParams } from "expo-router";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { pushedHeader } from "@/components/fit/header";
import { Icon } from "@/components/fit/Icon";
import { ListSkeleton, LoadError } from "@/components/fit/States";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useExercises } from "@/lib/queries";
import { hairline, useThemeColors } from "@/lib/theme";

export default function ExerciseDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const library = useExercises();
  const exercise = library.data?.find((e) => e.slug === slug);
  const alternatives = (exercise?.alternatives ?? []).flatMap((alt) => library.data?.find((e) => e.slug === alt) ?? []);

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32 }]}>
      <Stack.Screen options={pushedHeader(exercise?.groupLabel ?? "Exercício", c)} />
      {library.isPending ? (
        <ListSkeleton />
      ) : library.isError ? (
        <LoadError what="o exercício" onRetry={() => void library.refetch()} />
      ) : !exercise ? (
        <Text className="text-[17px] leading-[22px] text-foreground">Este exercício não está na biblioteca.</Text>
      ) : (
        <>
          <Text accessibilityRole="header" className="font-display text-[34px] leading-[41px] text-foreground">
            {exercise.name}
          </Text>
          <Text className="mt-inline text-[15px] text-muted-foreground">{exercise.equipment}</Text>

          <Text className="mb-inline mt-group text-[15px] text-muted-foreground">Músculos trabalhados</Text>
          <Text className="text-[17px] leading-[22px] text-foreground">{exercise.muscles.join(", ")}</Text>

          <Text className="mb-stack mt-group text-[15px] text-muted-foreground">Execução correta</Text>
          <View className="gap-item">
            {exercise.steps.map((step, i) => (
              <View key={i} className="flex-row gap-item">
                <Text className="w-[20px] font-display text-[22px] leading-7 text-primary">{i + 1}</Text>
                <Text className="flex-1 text-[17px] leading-[24px] text-foreground">{step}</Text>
              </View>
            ))}
          </View>

          <Button className="mt-group" variant="tinted" onPress={() => void Linking.openURL(exercise.videoUrl)}>
            Ver vídeos de execução
          </Button>

          {alternatives.length > 0 ? (
            <View className="mt-group">
              <Text className="mb-inline text-[15px] text-muted-foreground">Se o aparelho estiver ocupado</Text>
              {alternatives.map((alt, i) => (
                <Link key={alt.slug} href={{ pathname: "/exercicios/[slug]", params: { slug: alt.slug } }} asChild>
                  <Pressable accessibilityRole="link" className="min-h-[52px] flex-row items-center py-stack active:opacity-60" style={i > 0 ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
                    <Text className="flex-1 pr-item text-[17px] leading-[22px] text-foreground">{alt.name}</Text>
                    <Icon sf="chevron.right" md="chevron_right" size={16} color={c.mutedForeground} />
                  </Pressable>
                </Link>
              ))}
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
