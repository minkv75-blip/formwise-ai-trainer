import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeftRight, BookOpen, Play, Timer } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { formatKg, planQuery, type WorkoutExercise } from "@/lib/data";
import { getExercise, GROUP_LABELS } from "@/lib/exercises";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/treino")({
  head: () => ({ meta: [{ title: "Meu treino — FITPERSONAL" }, { name: "robots", content: "noindex" }] }),
  validateSearch: z.object({ dia: z.number().int().optional().catch(undefined) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(planQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: PlanPage,
});

function PlanPage() {
  const { data: days } = useSuspenseQuery(planQuery);
  const { dia } = Route.useSearch();
  const queryClient = useQueryClient();
  const [swapping, setSwapping] = useState<WorkoutExercise | null>(null);
  const index = Math.min(Math.max(dia ?? 0, 0), Math.max(days.length - 1, 0));
  const day = days[index];

  const swap = useMutation({
    mutationFn: async ({ id, slug }: { id: string; slug: string }) => {
      const target = getExercise(slug);
      if (!target) throw new Error("Exercício não encontrado.");
      const { error } = await supabase
        .from("workout_exercises")
        .update({ exercise_slug: target.slug, name: target.name, load_kg: null })
        .eq("id", id);
      if (error) throw new Error(error.message);
      return target.name;
    },
    onSuccess: async (name) => {
      await queryClient.invalidateQueries({ queryKey: ["plan"] });
      setSwapping(null);
      toast.success(`Trocado por ${name}`);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível trocar."),
  });

  const alternatives = swapping ? (getExercise(swapping.exercise_slug)?.alternatives ?? []) : [];

  return (
    <div className="px-5 pt-7">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold">Meu treino</h1>
          <p className="text-sm text-muted-foreground">Divisão semanal · {days.length} treinos</p>
        </div>
        <Button asChild variant="secondary" size="sm" className="shrink-0">
          <Link to="/exercicios">
            <BookOpen /> Biblioteca
          </Link>
        </Button>
      </header>

      {!day ? (
        <div className="mt-8 rounded-3xl border bg-card p-5">
          <p className="font-bold">Nenhuma ficha ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">Gere a sua ficha na tela de perfil.</p>
          <Button asChild className="mt-4">
            <Link to="/perfil">Ir para o perfil</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5">
            {days.map((d, i) => (
              <Link
                key={d.id}
                to="/treino"
                search={{ dia: i }}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold",
                  i === index ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground",
                )}
              >
                {d.name.split(" · ")[0]}
              </Link>
            ))}
          </div>

          <section className="mt-5">
            <h2 className="text-lg font-bold">{day.name}</h2>
            <p className="text-sm text-muted-foreground">{day.focus}</p>

            <ul className="mt-4 space-y-3">
              {day.workout_exercises.map((exercise, i) => {
                const info = getExercise(exercise.exercise_slug);
                return (
                  <li key={exercise.id} className="rounded-2xl border bg-card p-4">
                    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted font-display text-sm font-bold text-primary">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <Link to="/exercicios" search={{ ex: exercise.exercise_slug }} className="block truncate font-semibold hover:text-primary">
                          {exercise.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">{info ? GROUP_LABELS[info.group] : "Exercício"}</p>
                      </div>
                    </div>
                    <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-muted py-2">
                        <dt className="text-[11px] text-muted-foreground">Séries × reps</dt>
                        <dd className="text-sm font-bold">{exercise.sets} × {exercise.reps}</dd>
                      </div>
                      <div className="rounded-xl bg-muted py-2">
                        <dt className="text-[11px] text-muted-foreground">Descanso</dt>
                        <dd className="inline-flex items-center gap-1 text-sm font-bold"><Timer className="size-3.5" />{exercise.rest_seconds}s</dd>
                      </div>
                      <div className="rounded-xl bg-muted py-2">
                        <dt className="text-[11px] text-muted-foreground">Carga</dt>
                        <dd className="text-sm font-bold">{formatKg(exercise.load_kg)}</dd>
                      </div>
                    </dl>
                    {info && info.alternatives.length > 0 && (
                      <Button variant="ghost" size="sm" className="mt-2 -ml-2 text-muted-foreground" onClick={() => setSwapping(exercise)}>
                        <ArrowLeftRight /> Máquina ocupada? Trocar exercício
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>

            <Button asChild size="xl" className="mt-5 w-full glow-primary">
              <Link to="/sessao/$dayId" params={{ dayId: day.id }}>
                <Play className="size-5" /> Iniciar este treino
              </Link>
            </Button>
          </section>
        </>
      )}

      <Dialog open={swapping !== null} onOpenChange={(open) => !open && setSwapping(null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle>Trocar {swapping?.name}</DialogTitle>
            <DialogDescription>Alternativas que trabalham os mesmos músculos.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {alternatives.map((slug) => {
              const alt = getExercise(slug);
              if (!alt || !swapping) return null;
              return (
                <button
                  key={slug}
                  type="button"
                  disabled={swap.isPending}
                  onClick={() => swap.mutate({ id: swapping.id, slug })}
                  className="w-full rounded-2xl border bg-muted p-4 text-left hover:border-primary disabled:opacity-50"
                >
                  <span className="block font-semibold">{alt.name}</span>
                  <span className="block text-xs text-muted-foreground">{alt.equipment}</span>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
