import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PlanDay } from "@/lib/api-schemas/fit";

export const Route = createFileRoute("/api/public/plan")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getPlan",
        output: z.object({ days: z.array(PlanDay) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("workout_days")
            .select("id, name, focus, position, workout_exercises(id, exercise_slug, name, sets, reps, rest_seconds, load_kg, position)")
            .order("position");
          if (error) throw error;
          return {
            days: data.map((day) => ({
              id: day.id,
              name: day.name,
              focus: day.focus,
              exercises: [...day.workout_exercises]
                .sort((a, b) => a.position - b.position)
                .map((e) => ({
                  id: e.id,
                  slug: e.exercise_slug,
                  name: e.name,
                  sets: e.sets,
                  reps: e.reps,
                  restSeconds: e.rest_seconds,
                  loadKg: e.load_kg === null ? null : Number(e.load_kg),
                })),
            })),
          };
        },
      }),
    ),
  },
});
