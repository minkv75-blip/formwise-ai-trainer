import { Link, Stack } from "expo-router";
import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { pushedHeader } from "@/components/fit/header";
import { Icon } from "@/components/fit/Icon";
import { ListSkeleton, LoadError } from "@/components/fit/States";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useExercises } from "@/lib/queries";
import { hairline, useThemeColors } from "@/lib/theme";

const plain = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Library() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const library = useExercises();
  const [search, setSearch] = useState("");

  const sections = useMemo(() => {
    const term = plain(search.trim());
    const groups = new Map<string, NonNullable<typeof library.data>>();
    for (const exercise of library.data ?? []) {
      if (term && !plain(`${exercise.name} ${exercise.groupLabel} ${exercise.muscles.join(" ")}`).includes(term)) continue;
      groups.set(exercise.groupLabel, [...(groups.get(exercise.groupLabel) ?? []), exercise]);
    }
    return [...groups.entries()].map(([title, data]) => ({ title, data }));
  }, [library.data, search]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <Stack.Screen options={pushedHeader("Exercícios", c)} />
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.slug}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[readable, { paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32 }]}
        ListHeaderComponent={
          <View>
            <Input accessibilityLabel="Buscar exercício" placeholder="Buscar exercício ou músculo" value={search} onChangeText={setSearch} autoCorrect={false} returnKeyType="search" />
            {library.isPending ? (
              <View className="mt-inset">
                <ListSkeleton />
              </View>
            ) : library.isError ? (
              <LoadError what="a biblioteca" onRetry={() => void library.refetch()} />
            ) : sections.length === 0 ? (
              <Text className="mt-inset text-[17px] leading-[22px] text-muted-foreground">Nenhum exercício com “{search.trim()}”.</Text>
            ) : null}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" className="mb-inline mt-group font-display text-[22px] leading-7 text-foreground">
            {section.title.toUpperCase()}
          </Text>
        )}
        renderItem={({ item, index }) => (
          <Link href={{ pathname: "/exercicios/[slug]", params: { slug: item.slug } }} asChild>
            <Pressable accessibilityRole="link" className="min-h-[56px] flex-row items-center py-stack active:opacity-60" style={index > 0 ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
              <View className="flex-1 pr-item">
                <Text className="text-[17px] leading-[22px] text-foreground">{item.name}</Text>
                <Text className="text-[15px] text-muted-foreground">{item.equipment}</Text>
              </View>
              <Icon sf="chevron.right" md="chevron_right" size={16} color={c.mutedForeground} />
            </Pressable>
          </Link>
        )}
      />
    </KeyboardAvoidingView>
  );
}
