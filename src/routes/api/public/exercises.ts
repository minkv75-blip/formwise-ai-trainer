import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { LibraryExercise } from "@/lib/api-schemas/fit";
import { EXERCISES, GROUP_LABELS, videoSearchUrl } from "@/lib/exercises";

export const Route = createFileRoute("/api/public/exercises")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listExercises",
        output: z.object({ exercises: z.array(LibraryExercise) }),
        handler: async () => ({
          exercises: EXERCISES.map((e) => ({ ...e, groupLabel: GROUP_LABELS[e.group], videoUrl: videoSearchUrl(e.name) })),
        }),
      }),
    ),
  },
});
