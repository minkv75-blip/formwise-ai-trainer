import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { PlanExercise } from "@/lib/api-schemas/fit";
import { getExercise } from "@/lib/exercises";

export const Route = createFileRoute("/api/public/plan-exercises/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "swapPlanExercise",
        input: z.object({ id: z.uuid(), slug: z.string().max(80) }),
        output: PlanExercise,
        handler: async ({ input, supabase }) => {
          const target = getExercise(input.slug);
          if (!target) throw apiError(404, "Exercício não encontrado");
          // A swapped exercise starts without a load: the old one does not carry over.
          const { data, error } = await supabase
            .from("workout_exercises")
            .update({ exercise_slug: target.slug, name: target.name, load_kg: null })
            .eq("id", input.id)
            .select("id, exercise_slug, name, sets, reps, rest_seconds, load_kg")
            .single();
          if (error) throw error;
          return {
            id: data.id,
            slug: data.exercise_slug,
            name: data.name,
            sets: data.sets,
            reps: data.reps,
            restSeconds: data.rest_seconds,
            loadKg: data.load_kg === null ? null : Number(data.load_kg),
          };
        },
      }),
    ),
  },
});
