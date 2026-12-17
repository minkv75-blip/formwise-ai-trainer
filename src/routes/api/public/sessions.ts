import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Session } from "@/lib/api-schemas/fit";

const toSession = (row: { id: string; workout_day_id: string | null; day_name: string; performed_at: string }) => ({
  id: row.id,
  dayId: row.workout_day_id,
  dayName: row.day_name,
  performedAt: new Date(row.performed_at).toISOString(),
});

export const Route = createFileRoute("/api/public/sessions")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listSessions",
        output: z.object({ sessions: z.array(Session) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("workout_sessions")
            .select("id, workout_day_id, day_name, performed_at")
            .order("performed_at", { ascending: false })
            .limit(200);
          if (error) throw error;
          return { sessions: data.map(toSession) };
        },
      }),
      apiPost({
        name: "finishSession",
        input: z.object({
          dayId: z.uuid(),
          sets: z
            .array(
              z.object({
                exerciseId: z.uuid(),
                setNumber: z.number().int().min(1).max(20),
                reps: z.number().int().min(0).max(999),
                loadKg: z.number().min(0).max(1000),
              }),
            )
            .min(1)
            .max(200),
        }),
        output: Session,
        handler: async ({ input, supabase }) => {
          const day = await supabase
            .from("workout_days")
            .select("id, name, workout_exercises(id, exercise_slug, name, load_kg)")
            .eq("id", input.dayId)
            .maybeSingle();
          if (day.error) throw day.error;
          if (!day.data) throw apiError(404, "Treino não encontrado");
          const exercises = new Map(day.data.workout_exercises.map((e) => [e.id, e]));
          const session = await supabase
            .from("workout_sessions")
            .insert({ workout_day_id: day.data.id, day_name: day.data.name })
            .select("id, workout_day_id, day_name, performed_at")
            .single();
          if (session.error) throw session.error;
          const rows = input.sets.flatMap((set) => {
            const exercise = exercises.get(set.exerciseId);
            return exercise
              ? [{
                  session_id: session.data.id,
                  exercise_slug: exercise.exercise_slug,
                  exercise_name: exercise.name,
                  set_number: set.setNumber,
                  reps: set.reps,
                  load_kg: set.loadKg,
                }]
              : [];
          });
          if (rows.length > 0) {
            const logs = await supabase.from("set_logs").insert(rows);
            if (logs.error) throw logs.error;
          }
          // The plan keeps the heaviest load done today as the exercise's current load.
          for (const exercise of day.data.workout_exercises) {
            const best = Math.max(0, ...input.sets.filter((s) => s.exerciseId === exercise.id).map((s) => s.loadKg));
            if (best > 0 && best !== Number(exercise.load_kg)) {
              const updated = await supabase.from("workout_exercises").update({ load_kg: best }).eq("id", exercise.id);
              if (updated.error) throw updated.error;
            }
          }
          return toSession(session.data);
        },
      }),
    ),
  },
});
