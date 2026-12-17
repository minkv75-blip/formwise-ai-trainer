import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { SetLog } from "@/lib/api-schemas/fit";

export const Route = createFileRoute("/api/public/set-logs")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listSetLogs",
        // Oldest first, the most recent 1000 sets.
        output: z.object({ logs: z.array(SetLog) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("set_logs")
            .select("id, exercise_slug, exercise_name, set_number, reps, load_kg, performed_at")
            .order("performed_at", { ascending: false })
            .order("id")
            .limit(1000);
          if (error) throw error;
          return {
            logs: data.reverse().map((row) => ({
              id: row.id,
              exerciseSlug: row.exercise_slug,
              exerciseName: row.exercise_name,
              setNumber: row.set_number,
              reps: row.reps,
              loadKg: Number(row.load_kg),
              performedAt: new Date(row.performed_at).toISOString(),
            })),
          };
        },
      }),
    ),
  },
});
