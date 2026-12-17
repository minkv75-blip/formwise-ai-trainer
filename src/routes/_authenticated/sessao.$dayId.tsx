import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Timer, X } from "lucide-react";
import { toast } from "sonner";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { planQuery, type WorkoutDay } from "@/lib/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/sessao/$dayId")({
  head: () => ({ meta: [{ title: "Treino em andamento — FITPERSONAL" }, { name: "robots", content: "noindex" }] }),
  loader: async ({ context, params }) => {
    const days = await context.queryClient.ensureQueryData(planQuery);
    if (!days.some((d) => d.id === params.dayId)) throw notFound();
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SessionPage,
});

type SetState = { reps: string; load: string; done: boolean };

function initialSets(day: WorkoutDay): Record<string, SetState[]> {
  return Object.fromEntries(
    day.workout_exercises.map((e) => [
      e.id,
      Array.from({ length: e.sets }, () => ({
        reps: /\d+/.exec(e.reps)?.[0] ?? "10",
        load: e.load_kg === null ? "" : String(e.load_kg),
        done: false,
      })),
    ]),
  );
}

const toNumber = (value: string) => {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

function SessionPage() {
  const { dayId } = Route.useParams();
  const { data: days } = useSuspenseQuery(planQuery);
  const day = days.find((d) => d.id === dayId);
  if (!day) throw notFound();
  return <Session key={day.id} day={day} />;
}

function Session({ day }: { day: WorkoutDay }) {
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const [sets, setSets] = useState(() => initialSets(day));
  const [rest, setRest] = useState(0);

  useEffect(() => {
    if (rest <= 0) return;
    const timer = window.setTimeout(() => setRest((r) => r - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [rest]);

  const doneCount = Object.values(sets).flat().filter((s) => s.done).length;
  const totalCount = Object.values(sets).flat().length;

  function update(exerciseId: string, index: number, patch: Partial<SetState>) {
    setSets((current) => ({
      ...current,
      [exerciseId]: (current[exerciseId] ?? []).map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  }

  const finish = useMutation({
    mutationFn: async () => {
      const session = await supabase
        .from("workout_sessions")
        .insert({ workout_day_id: day.id, day_name: day.name })
        .select("id")
        .single();
      if (session.error) throw new Error(session.error.message);
      const rows = day.workout_exercises.flatMap((exercise) =>
        (sets[exercise.id] ?? []).flatMap((s, i) =>
          s.done
            ? [{
                session_id: session.data.id,
                exercise_slug: exercise.exercise_slug,
                exercise_name: exercise.name,
                set_number: i + 1,
                reps: Math.round(toNumber(s.reps)),
                load_kg: toNumber(s.load),
              }]
            : [],
        ),
      );
      const logs = await supabase.from("set_logs").insert(rows);
      if (logs.error) throw new Error(logs.error.message);
      for (const exercise of day.workout_exercises) {
        const best = Math.max(0, ...(sets[exercise.id] ?? []).filter((s) => s.done).map((s) => toNumber(s.load)));
        if (best > 0 && best !== Number(exercise.load_kg)) {
          const updated = await supabase.from("workout_exercises").update({ load_kg: best }).eq("id", exercise.id);
          if (updated.error) throw new Error(updated.error.message);
        }
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["plan"] }),
        queryClient.invalidateQueries({ queryKey: ["sessions"] }),
        queryClient.invalidateQueries({ queryKey: ["logs"] }),
      ]);
      toast.success("Treino concluído! Histórico atualizado.");
      await navigate({ to: "/inicio" });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível salvar o treino."),
  });

  return (
    <div className="px-5 pt-6 pb-24">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="shrink-0 rounded-full">
          <Link to="/treino" aria-label="Voltar para o treino">
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-extrabold">{day.name}</h1>
          <p className="text-sm text-muted-foreground">{doneCount} de {totalCount} séries feitas</p>
        </div>
      </header>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${totalCount ? (doneCount / totalCount) * 100 : 0}%` }} />
      </div>

      <ul className="mt-5 space-y-4">
        {day.workout_exercises.map((exercise) => (
          <li key={exercise.id} className="rounded-2xl border bg-card p-4">
            <h2 className="font-semibold">{exercise.name}</h2>
            <p className="text-xs text-muted-foreground">
              Meta: {exercise.sets} × {exercise.reps} · descanso {exercise.rest_seconds}s
            </p>
            <div className="mt-3 grid grid-cols-[2rem_1fr_1fr_2.75rem] items-center gap-2 text-[11px] text-muted-foreground">
              <span>Série</span>
              <span>Reps</span>
              <span>Carga (kg)</span>
              <span className="sr-only">Feita</span>
            </div>
            {(sets[exercise.id] ?? []).map((s, i) => (
              <div key={i} className="mt-2 grid grid-cols-[2rem_1fr_1fr_2.75rem] items-center gap-2">
                <span className="font-display text-sm font-bold text-muted-foreground">{i + 1}</span>
                <Input
                  inputMode="numeric"
                  aria-label={`${exercise.name}, série ${i + 1}, repetições`}
                  value={s.reps}
                  onChange={(e) => update(exercise.id, i, { reps: e.target.value })}
                  className="h-11 text-center font-semibold"
                />
                <Input
                  inputMode="decimal"
                  aria-label={`${exercise.name}, série ${i + 1}, carga em kg`}
                  placeholder="0"
                  value={s.load}
                  onChange={(e) => update(exercise.id, i, { load: e.target.value })}
                  className="h-11 text-center font-semibold"
                />
                <button
                  type="button"
                  aria-pressed={s.done}
                  aria-label={`${exercise.name}, série ${i + 1} feita`}
                  onClick={() => {
                    update(exercise.id, i, { done: !s.done });
                    setRest(s.done ? 0 : exercise.rest_seconds);
                  }}
                  className={cn(
                    "flex size-11 items-center justify-center rounded-xl border transition-colors",
                    s.done ? "border-primary bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  <Check className="size-5" />
                </button>
              </div>
            ))}
          </li>
        ))}
      </ul>

      <Button size="xl" className="mt-6 w-full" disabled={doneCount === 0 || finish.isPending} onClick={() => finish.mutate()}>
        {finish.isPending ? "Salvando…" : "Concluir treino"}
      </Button>
      {doneCount === 0 && <p className="mt-2 text-center text-xs text-muted-foreground">Marque ao menos uma série como feita.</p>}

      {rest > 0 && (
        <div role="timer" className="fixed inset-x-0 bottom-20 z-30 mx-auto flex w-[calc(100%-2.5rem)] max-w-[24rem] items-center gap-3 rounded-2xl border border-primary/40 bg-card px-4 py-3 shadow-lg">
          <Timer className="size-5 text-primary" />
          <span className="flex-1 text-sm font-semibold">
            Descanso <span className="font-display text-lg text-primary">{Math.floor(rest / 60)}:{String(rest % 60).padStart(2, "0")}</span>
          </span>
          <Button variant="ghost" size="icon" aria-label="Pular descanso" onClick={() => setRest(0)}>
            <X />
          </Button>
        </div>
      )}
    </div>
  );
}
