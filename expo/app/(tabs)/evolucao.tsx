import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";

import { LineChart } from "@/components/fit/LineChart";
import { Load } from "@/components/fit/Load";
import { ListSkeleton, LoadError } from "@/components/fit/States";
import { TabScreen } from "@/components/fit/TabScreen";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addMeasurement, type AddMeasurementInput } from "@/lib/api.gen";
import { kgNumber, parseNumber, shortDate } from "@/lib/format";
import { keys, useMeasurements, useSessions, useSetLogs } from "@/lib/queries";
import { hairline, useThemeColors } from "@/lib/theme";

type Tab = "cargas" | "corpo";

const FIELDS: { key: keyof AddMeasurementInput; label: string; unit: string }[] = [
  { key: "weightKg", label: "Peso", unit: "kg" },
  { key: "waistCm", label: "Cintura", unit: "cm" },
  { key: "chestCm", label: "Peito", unit: "cm" },
  { key: "armCm", label: "Braço", unit: "cm" },
  { key: "thighCm", label: "Coxa", unit: "cm" },
];

export default function Progress() {
  const [tab, setTab] = useState<Tab>("cargas");
  const logs = useSetLogs();
  const sessions = useSessions();
  const measurements = useMeasurements();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <TabScreen
        title="Evolução"
        refreshing={logs.isRefetching || measurements.isRefetching}
        onRefresh={() => {
          void logs.refetch();
          void sessions.refetch();
          void measurements.refetch();
        }}
      >
        <View className="mt-inset">
          <SegmentedControl
            options={[
              { label: "Cargas", value: "cargas" },
              { label: "Corpo", value: "corpo" },
            ]}
            value={tab}
            onChange={setTab}
          />
        </View>
        {tab === "cargas" ? <Loads /> : <Body />}
      </TabScreen>
    </KeyboardAvoidingView>
  );
}

function Loads() {
  const c = useThemeColors();
  const logs = useSetLogs();
  const sessions = useSessions();

  // Per exercise: the heaviest load of each training day, oldest first.
  const series = useMemo(() => {
    const byExercise = new Map<string, { name: string; days: Map<string, number> }>();
    for (const log of logs.data ?? []) {
      if (log.loadKg <= 0) continue;
      const entry = byExercise.get(log.exerciseSlug) ?? { name: log.exerciseName, days: new Map<string, number>() };
      const day = log.performedAt.slice(0, 10);
      entry.days.set(day, Math.max(entry.days.get(day) ?? 0, log.loadKg));
      byExercise.set(log.exerciseSlug, entry);
    }
    return [...byExercise.entries()].map(([slug, entry]) => ({ slug, name: entry.name, values: [...entry.days.values()] }));
  }, [logs.data]);

  if (logs.isPending) {
    return (
      <View className="mt-group">
        <ListSkeleton />
      </View>
    );
  }
  if (logs.isError) return <LoadError what="seu histórico de cargas" onRetry={() => void logs.refetch()} />;
  if (series.length === 0) {
    return <Text className="mt-group text-[17px] leading-[22px] text-foreground">As cargas de cada exercício aparecem aqui depois do seu primeiro treino registrado.</Text>;
  }

  return (
    <View className="mt-group">
      <Text className="text-[15px] text-muted-foreground">{sessions.data?.length ?? 0} treinos registrados</Text>
      <View className="mt-item">
        {series.map((item, i) => {
          const first = item.values[0] ?? 0;
          const last = item.values[item.values.length - 1] ?? 0;
          const change = last - first;
          return (
            <View key={item.slug} className="py-item" style={i > 0 ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
              <View className="flex-row items-center">
                <View className="flex-1 pr-item">
                  <Text className="text-[17px] leading-[22px] text-foreground">{item.name}</Text>
                  {item.values.length > 1 ? (
                    <Text className="text-[15px] text-muted-foreground">
                      {change > 0 ? `+${kgNumber(change)} kg desde o início` : change < 0 ? `${kgNumber(change)} kg desde o início` : "mesma carga desde o início"}
                    </Text>
                  ) : null}
                </View>
                <Load kg={last} />
              </View>
              {item.values.length > 1 ? (
                <View className="mt-stack">
                  <LineChart values={item.values} label={`Carga de ${item.name}: de ${kgNumber(first)} para ${kgNumber(last)} quilos`} />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Body() {
  const c = useThemeColors();
  const queryClient = useQueryClient();
  const toast = useToast();
  const measurements = useMeasurements();
  const empty: Record<keyof AddMeasurementInput, string> = { weightKg: "", waistCm: "", chestCm: "", armCm: "", thighCm: "" };
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: async () => {
      const values: AddMeasurementInput = {};
      for (const field of FIELDS) {
        if (!form[field.key].trim()) continue;
        const value = parseNumber(form[field.key]);
        if (value === null || value <= 0 || value > 400) throw new Error(`Confira o valor de ${field.label.toLowerCase()}.`);
        values[field.key] = value;
      }
      if (Object.keys(values).length === 0) throw new Error("Preencha ao menos uma medida.");
      return addMeasurement(values);
    },
    onSuccess: () => {
      setForm(empty);
      setMessage(null);
      toast.show({ message: "Medidas registradas" });
      void queryClient.invalidateQueries({ queryKey: keys.measurements });
    },
    onError: (error) => setMessage(error instanceof Error && /^(Confira|Preencha)/.test(error.message) ? error.message : "Não foi possível registrar as medidas."),
  });

  if (measurements.isPending) {
    return (
      <View className="mt-group">
        <ListSkeleton />
      </View>
    );
  }
  if (measurements.isError) return <LoadError what="suas medidas" onRetry={() => void measurements.refetch()} />;

  const rows = measurements.data;
  const weights = rows.flatMap((m) => (m.weightKg === null ? [] : [m.weightKg]));
  const lastWeight = weights[weights.length - 1];

  return (
    <View className="mt-group">
      {lastWeight !== undefined ? (
        <View>
          <Text className="text-[15px] text-muted-foreground">Peso atual</Text>
          <Load kg={lastWeight} size={56} />
          {weights.length > 1 ? (
            <View className="mt-stack">
              <LineChart values={weights} height={72} label={`Peso: de ${kgNumber(weights[0] ?? 0)} para ${kgNumber(lastWeight)} quilos`} />
            </View>
          ) : null}
        </View>
      ) : null}

      <Text className="mb-item mt-group text-[15px] text-muted-foreground">Registrar medidas de hoje</Text>
      <View className="flex-row flex-wrap gap-stack">
        {FIELDS.map((field) => (
          <Input
            key={field.key}
            className="min-w-[140px] flex-1"
            accessibilityLabel={`${field.label} em ${field.unit}`}
            placeholder={`${field.label} (${field.unit})`}
            keyboardType="decimal-pad"
            value={form[field.key]}
            onChangeText={(text) => setForm({ ...form, [field.key]: text })}
          />
        ))}
      </View>
      {message ? <Text className="mt-stack text-[15px] text-destructive">{message}</Text> : null}
      <Button className="mt-item" variant="tinted" disabled={add.isPending} onPress={() => add.mutate()}>
        {add.isPending ? "Registrando…" : "Registrar"}
      </Button>

      {rows.length > 0 ? (
        <View className="mt-group">
          <Text className="mb-inline text-[15px] text-muted-foreground">Histórico</Text>
          {[...rows].reverse().slice(0, 12).map((m, i) => {
            const parts = [
              m.weightKg !== null ? `${kgNumber(m.weightKg)} kg` : null,
              m.waistCm !== null ? `cintura ${kgNumber(m.waistCm)}` : null,
              m.chestCm !== null ? `peito ${kgNumber(m.chestCm)}` : null,
              m.armCm !== null ? `braço ${kgNumber(m.armCm)}` : null,
              m.thighCm !== null ? `coxa ${kgNumber(m.thighCm)}` : null,
            ].filter((p): p is string => p !== null);
            return (
              <View key={m.id} className="min-h-[44px] flex-row items-center py-stack" style={i > 0 ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
                <Text className="w-[84px] text-[15px] text-muted-foreground">{shortDate(m.measuredAt)}</Text>
                <Text className="flex-1 text-[17px] leading-[22px] text-foreground">{parts.join(", ")}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
