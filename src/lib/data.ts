import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { generatePlan, type PlanInput } from "./workout-generator";

export type Profile = Tables<"profiles">;
export type WorkoutExercise = Tables<"workout_exercises">;
export type WorkoutDay = Tables<"workout_days"> & { workout_exercises: WorkoutExercise[] };
export type SetLog = Tables<"set_logs">;
export type Measurement = Tables<"body_measurements">;

async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Sessão expirada. Entre novamente.");
  return id;
}

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("Sem dados.");
  return result.data;
}

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async (): Promise<Profile | null> => {
    const id = await currentUserId();
    const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
});

export const planQuery = queryOptions({
  queryKey: ["plan"],
  queryFn: async (): Promise<WorkoutDay[]> => {
    const days = unwrap(
      await supabase.from("workout_days").select("*, workout_exercises(*)").order("position"),
    );
    return days.map((day) => ({
      ...day,
      workout_exercises: [...day.workout_exercises].sort((a, b) => a.position - b.position),
    }));
  },
});

export const sessionsQuery = queryOptions({
  queryKey: ["sessions"],
  queryFn: async () =>
    unwrap(
      await supabase
        .from("workout_sessions")
        .select("*")
        .order("performed_at", { ascending: false })
        .limit(200),
    ),
});

export const logsQuery = queryOptions({
  queryKey: ["logs"],
  queryFn: async (): Promise<SetLog[]> => {
    const rows = unwrap(
      await supabase
        .from("set_logs")
        .select("*")
        .order("performed_at", { ascending: false })
        .order("id")
        .limit(1000),
    );
    return rows.reverse();
  },
});

export const measurementsQuery = queryOptions({
  queryKey: ["measurements"],
  queryFn: async (): Promise<Measurement[]> =>
    unwrap(
      await supabase
        .from("body_measurements")
        .select("*")
        .order("measured_at")
        .order("created_at")
        .limit(500),
    ),
});

export const chatQuery = queryOptions({
  queryKey: ["chat"],
  queryFn: async () =>
    unwrap(
      await supabase
        .from("chat_messages")
        .select("id, role, parts, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    ).reverse(),
  staleTime: Infinity,
});

/** Replaces the whole weekly plan with a freshly generated one. */
export async function replacePlan(input: PlanInput): Promise<void> {
  const userId = await currentUserId();
  const plan = generatePlan(input);
  const removed = await supabase.from("workout_days").delete().eq("user_id", userId);
  if (removed.error) throw new Error(removed.error.message);
  const days = unwrap(
    await supabase
      .from("workout_days")
      .insert(plan.map((day, position) => ({ name: day.name, focus: day.focus, position })))
      .select("id, position"),
  );
  const rows = days.flatMap((day) =>
    (plan[day.position]?.exercises ?? []).map((exercise, position) => ({
      workout_day_id: day.id,
      position,
      exercise_slug: exercise.slug,
      name: exercise.name,
      sets: exercise.sets,
      reps: exercise.reps,
      rest_seconds: exercise.restSeconds,
    })),
  );
  const inserted = await supabase.from("workout_exercises").insert(rows);
  if (inserted.error) throw new Error(inserted.error.message);
}

export function formatKg(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`;
}

/** Index of the workout that comes after the most recently completed one. */
export function nextDayIndex(days: WorkoutDay[], lastDayId: string | null | undefined): number {
  if (days.length === 0) return 0;
  const last = days.findIndex((d) => d.id === lastDayId);
  return last < 0 ? 0 : (last + 1) % days.length;
}
