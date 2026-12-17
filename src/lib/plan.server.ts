import type { UserDb } from "./coach.server";
import { generatePlan, type PlanInput } from "./workout-generator";

/** Replaces the caller's whole weekly plan with a freshly generated one (RLS scopes every statement). */
export async function replacePlanFor(supabase: UserDb, userId: string, input: PlanInput): Promise<void> {
  const plan = generatePlan(input);
  const removed = await supabase.from("workout_days").delete().eq("user_id", userId);
  if (removed.error) throw removed.error;
  const days = await supabase
    .from("workout_days")
    .insert(plan.map((day, position) => ({ name: day.name, focus: day.focus, position })))
    .select("id, position");
  if (days.error) throw days.error;
  const rows = days.data.flatMap((day) =>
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
  if (inserted.error) throw inserted.error;
}
