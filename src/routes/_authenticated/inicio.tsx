import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Flame, MessageCircle, Timer } from "lucide-react";
import { Bar, BarChart, XAxis } from "recharts";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { logsQuery, nextDayIndex, planQuery, profileQuery, sessionsQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({ meta: [{ title: "Início — FITPERSONAL" }, { name: "robots", content: "noindex" }] }),
  loader: async ({ context: { queryClient } }) => {
    await Promise.all([
      queryClient.ensureQueryData(planQuery),
      queryClient.ensureQueryData(sessionsQuery),
      queryClient.ensureQueryData(logsQuery),
    ]);
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Home,
});

const chartConfig = { volume: { label: "Carga total (kg)", color: "var(--chart-1)" } } satisfies ChartConfig;

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

const PROMPTS = [
  "Hoje estou sem disposição. Adapte meu treino.",
  "Quero dar mais atenção aos braços.",
];

function Home() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: days } = useSuspenseQuery(planQuery);
  const { data: sessions } = useSuspenseQuery(sessionsQuery);
  const { data: logs } = useSuspenseQuery(logsQuery);

  const weekStart = startOfWeek(new Date());
  const doneThisWeek = sessions.filter((s) => new Date(s.performed_at) >= weekStart).length;
  const target = profile?.days_per_week ?? days.length;
  const progress = target > 0 ? Math.min(1, doneThisWeek / target) : 0;
  const today = days[nextDayIndex(days, sessions[0]?.workout_day_id)];

  const weeks = Array.from({ length: 6 }, (_, i) => {
    const start = new Date(weekStart);
    start.setDate(start.getDate() - (5 - i) * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const volume = logs
      .filter((l) => {
        const at = new Date(l.performed_at);
        return at >= start && at < end;
      })
      .reduce((sum, l) => sum + l.reps * Number(l.load_kg), 0);
    return { label: start.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), volume: Math.round(volume) };
  });
  const firstName = profile?.full_name?.split(" ")[0] ?? "atleta";
  const circumference = 2 * Math.PI * 34;

  return (
    <div className="space-y-5 px-5 pt-7">
      <header>
        <p className="text-sm text-muted-foreground">
          {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 className="text-2xl font-extrabold">Olá, {firstName}</h1>
      </header>

      {today ? (
        <section className="rounded-3xl bg-primary p-5 text-primary-foreground glow-primary">
          <p className="text-xs font-bold uppercase tracking-wider opacity-70">Treino de hoje</p>
          <h2 className="mt-1 text-2xl font-extrabold leading-tight">{today.name}</h2>
          <p className="text-sm font-medium opacity-80">{today.focus}</p>
          <div className="mt-4 flex items-center gap-4 text-sm font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="size-4" /> {today.workout_exercises.length} exercícios
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Timer className="size-4" /> ~{Math.max(20, today.workout_exercises.length * 8)} min
            </span>
          </div>
          <Button asChild size="xl" className="mt-5 w-full bg-primary-foreground text-primary hover:bg-primary-foreground/90">
            <Link to="/sessao/$dayId" params={{ dayId: today.id }}>
              Iniciar treino <ArrowRight className="size-5" />
            </Link>
          </Button>
        </section>
      ) : (
        <section className="rounded-3xl border bg-card p-5">
          <h2 className="text-lg font-bold">Você ainda não tem uma ficha</h2>
          <p className="mt-1 text-sm text-muted-foreground">Monte uma a partir do seu perfil.</p>
          <Button asChild className="mt-4">
            <Link to="/perfil">Ir para o perfil</Link>
          </Button>
        </section>
      )}

      <section className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-3xl border bg-card p-5">
        <svg viewBox="0 0 80 80" className="size-20 -rotate-90" role="img" aria-label={`${doneThisWeek} de ${target} treinos na semana`}>
          <circle cx="40" cy="40" r="34" fill="none" strokeWidth="8" className="stroke-muted" />
          <circle
            cx="40" cy="40" r="34" fill="none" strokeWidth="8" strokeLinecap="round"
            className="stroke-primary"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
          />
        </svg>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Meta da semana</p>
          <p className="font-display text-3xl font-extrabold">
            {doneThisWeek}
            <span className="text-lg text-muted-foreground">/{target} treinos</span>
          </p>
          <p className="text-xs text-muted-foreground">{sessions.length} treinos registrados no total</p>
        </div>
      </section>

      <section className="rounded-3xl border bg-card p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-bold">Carga total por semana</h2>
          <Link to="/evolucao" className="text-xs font-semibold text-primary">Ver evolução</Link>
        </div>
        {logs.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Registre seu primeiro treino para ver o gráfico.</p>
        ) : (
          <ChartContainer config={chartConfig} className="mt-3 h-36 w-full">
            <BarChart data={weeks} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Bar dataKey="volume" fill="var(--color-volume)" radius={6} />
            </BarChart>
          </ChartContainer>
        )}
      </section>

      <section className="rounded-3xl border bg-card p-5">
        <div className="flex items-center gap-2">
          <MessageCircle className="size-5 text-primary" />
          <h2 className="text-base font-bold">Fale com seu personal</h2>
        </div>
        <div className="mt-3 space-y-2">
          {PROMPTS.map((prompt) => (
            <Link
              key={prompt}
              to="/coach"
              search={{ msg: prompt }}
              className="block rounded-2xl bg-muted px-4 py-3 text-sm font-medium hover:bg-accent"
            >
              “{prompt}”
            </Link>
          ))}
        </div>
      </section>

      <Link to="/exercicios" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl border bg-card p-5">
        <BookOpen className="size-6 text-primary" />
        <span className="min-w-0">
          <span className="block font-bold">Biblioteca de exercícios</span>
          <span className="block text-sm text-muted-foreground">Músculos, execução e vídeos</span>
        </span>
        <ArrowRight className="size-5 text-muted-foreground" />
      </Link>
    </div>
  );
}
