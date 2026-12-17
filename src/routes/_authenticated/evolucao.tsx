import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { z } from "zod";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { formatKg, logsQuery, measurementsQuery, type Measurement } from "@/lib/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/evolucao")({
  head: () => ({ meta: [{ title: "Evolução — FITPERSONAL" }, { name: "robots", content: "noindex" }] }),
  validateSearch: z.object({ aba: z.string().optional().catch(undefined), ex: z.string().optional().catch(undefined) }),
  loader: async ({ context: { queryClient } }) => {
    await Promise.all([queryClient.ensureQueryData(logsQuery), queryClient.ensureQueryData(measurementsQuery)]);
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ProgressPage,
});

const loadConfig = { load: { label: "Maior carga (kg)", color: "var(--chart-1)" } } satisfies ChartConfig;
const weightConfig = { weight: { label: "Peso (kg)", color: "var(--chart-1)" } } satisfies ChartConfig;

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function Delta({ from, to, unit, lowerIsNeutral = true }: { from: number; to: number; unit: string; lowerIsNeutral?: boolean }) {
  const diff = to - from;
  if (diff === 0) return <span className="text-xs text-muted-foreground">sem mudança</span>;
  const Icon = diff > 0 ? TrendingUp : TrendingDown;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-bold", diff > 0 || !lowerIsNeutral ? "text-primary" : "text-muted-foreground")}>
      <Icon className="size-3.5" />
      {diff > 0 ? "+" : ""}
      {diff.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} {unit}
    </span>
  );
}

function ProgressPage() {
  const { aba, ex } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: logs } = useSuspenseQuery(logsQuery);

  const names = new Map<string, string>();
  for (const log of logs) names.set(log.exercise_slug, log.exercise_name);
  const slugs = [...names.keys()];
  const selected = ex && names.has(ex) ? ex : slugs[0];

  const bySession = new Map<string, { date: string; load: number; reps: number }>();
  for (const log of logs) {
    if (log.exercise_slug !== selected) continue;
    const load = Number(log.load_kg);
    const current = bySession.get(log.session_id);
    if (!current || load > current.load) bySession.set(log.session_id, { date: log.performed_at, load, reps: log.reps });
  }
  const series = [...bySession.values()].map((p) => ({ ...p, label: shortDate(p.date) }));
  const first = series[0];
  const last = series[series.length - 1];
  const record = series.reduce((best, p) => Math.max(best, p.load), 0);

  return (
    <div className="px-5 pt-7">
      <h1 className="text-2xl font-extrabold">Evolução</h1>
      <Tabs value={aba === "corpo" ? "corpo" : "cargas"} onValueChange={(value) => void navigate({ to: ".", search: (prev) => ({ ...prev, aba: value }) })} className="mt-4">
        <TabsList className="grid h-11 w-full grid-cols-2 rounded-xl">
          <TabsTrigger value="cargas" className="rounded-lg">Cargas</TabsTrigger>
          <TabsTrigger value="corpo" className="rounded-lg">Medidas</TabsTrigger>
        </TabsList>

        <TabsContent value="cargas" className="mt-5 space-y-4">
          {!selected ? (
            <p className="rounded-3xl border bg-card p-5 text-sm text-muted-foreground">
              Registre um treino para acompanhar o histórico de cargas de cada exercício.
            </p>
          ) : (
            <>
              <Select value={selected} onValueChange={(value) => void navigate({ to: ".", search: (prev) => ({ ...prev, ex: value }) })}>
                <SelectTrigger aria-label="Exercício" className="h-12 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {slugs.map((slug) => (
                    <SelectItem key={slug} value={slug}>{names.get(slug)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <section className="rounded-3xl border bg-card p-5">
                <h2 className="text-base font-bold">Histórico de cargas</h2>
                <ChartContainer config={loadConfig} className="mt-3 h-48 w-full">
                  <LineChart data={series} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} domain={["auto", "auto"]} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line dataKey="load" type="monotone" stroke="var(--color-load)" strokeWidth={3} dot={{ r: 4, fill: "var(--color-load)" }} />
                  </LineChart>
                </ChartContainer>
              </section>

              {first && last && (
                <section className="rounded-3xl border bg-card p-5">
                  <h2 className="text-base font-bold">Comparação de desempenho</h2>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-muted p-3">
                      <p className="text-[11px] text-muted-foreground">Primeiro treino</p>
                      <p className="font-display text-lg font-bold">{formatKg(first.load)}</p>
                      <p className="text-[11px] text-muted-foreground">{first.reps} reps</p>
                    </div>
                    <div className="rounded-xl bg-muted p-3">
                      <p className="text-[11px] text-muted-foreground">Último treino</p>
                      <p className="font-display text-lg font-bold">{formatKg(last.load)}</p>
                      <p className="text-[11px] text-muted-foreground">{last.reps} reps</p>
                    </div>
                    <div className="rounded-xl bg-accent p-3">
                      <p className="text-[11px] text-accent-foreground">Recorde</p>
                      <p className="font-display text-lg font-bold text-primary">{formatKg(record)}</p>
                      <Delta from={first.load} to={last.load} unit="kg" />
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="corpo" className="mt-5 space-y-4">
          <BodyTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

const FIELDS = [
  { key: "weight_kg", label: "Peso", unit: "kg" },
  { key: "waist_cm", label: "Cintura", unit: "cm" },
  { key: "chest_cm", label: "Peito", unit: "cm" },
  { key: "arm_cm", label: "Braço", unit: "cm" },
  { key: "thigh_cm", label: "Coxa", unit: "cm" },
] as const;

type FieldKey = (typeof FIELDS)[number]["key"];

function BodyTab() {
  const queryClient = useQueryClient();
  const { data: measurements } = useSuspenseQuery(measurementsQuery);
  const empty: Record<FieldKey, string> = { weight_kg: "", waist_cm: "", chest_cm: "", arm_cm: "", thigh_cm: "" };
  const [form, setForm] = useState(empty);

  const add = useMutation({
    mutationFn: async () => {
      const values: Partial<Record<FieldKey, number>> = {};
      for (const { key, label } of FIELDS) {
        const raw = form[key].trim().replace(",", ".");
        if (!raw) continue;
        const n = Number(raw);
        if (!Number.isFinite(n) || n <= 0 || n > 400) throw new Error(`Valor inválido em ${label}.`);
        values[key] = n;
      }
      if (Object.keys(values).length === 0) throw new Error("Preencha ao menos uma medida.");
      const { error } = await supabase.from("body_measurements").insert(values);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["measurements"] });
      setForm(empty);
      toast.success("Medidas registradas");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível salvar."),
  });

  const weights = measurements
    .filter((m) => m.weight_kg !== null)
    .map((m) => ({ label: shortDate(`${m.measured_at}T12:00:00`), weight: Number(m.weight_kg) }));

  const firstLast = (key: FieldKey): [number, number] | null => {
    const values = measurements.map((m: Measurement) => m[key]).filter((v): v is number => v !== null);
    const a = values[0];
    const b = values[values.length - 1];
    return a === undefined || b === undefined ? null : [Number(a), Number(b)];
  };

  return (
    <>
      <section className="rounded-3xl border bg-card p-5">
        <h2 className="text-base font-bold">Peso corporal</h2>
        {weights.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Registre seu peso para ver o gráfico.</p>
        ) : (
          <ChartContainer config={weightConfig} className="mt-3 h-44 w-full">
            <LineChart data={weights} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
              <YAxis tickLine={false} axisLine={false} fontSize={11} domain={["auto", "auto"]} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line dataKey="weight" type="monotone" stroke="var(--color-weight)" strokeWidth={3} dot={{ r: 4, fill: "var(--color-weight)" }} />
            </LineChart>
          </ChartContainer>
        )}
      </section>

      <section className="rounded-3xl border bg-card p-5">
        <h2 className="text-base font-bold">Medidas corporais</h2>
        <ul className="mt-3 divide-y">
          {FIELDS.map(({ key, label, unit }) => {
            const pair = firstLast(key);
            return (
              <li key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                <span className="text-sm font-medium">{label}</span>
                {pair ? (
                  <span className="flex items-center gap-3">
                    <Delta from={pair[0]} to={pair[1]} unit={unit} lowerIsNeutral={false} />
                    <span className="font-display font-bold">{pair[1].toLocaleString("pt-BR")} {unit}</span>
                  </span>
                ) : (
                  <span className="text-sm text-muted-foreground">—</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <form
        className="rounded-3xl border bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate();
        }}
      >
        <h2 className="text-base font-bold">Nova medição</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {FIELDS.map(({ key, label, unit }) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={key}>{label} ({unit})</Label>
              <Input id={key} inputMode="decimal" className="h-11" value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
            </div>
          ))}
        </div>
        <Button type="submit" className="mt-4 h-11 w-full" disabled={add.isPending}>
          {add.isPending ? "Salvando…" : "Registrar medidas"}
        </Button>
      </form>
    </>
  );
}
