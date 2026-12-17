import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPut } from "@/lib/api-route";
import { Experience, Goal, MuscleGroup, Profile, ProfileInput } from "@/lib/api-schemas/fit";
import { replacePlanFor } from "@/lib/plan.server";

type Row = {
  full_name: string | null;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  experience: string | null;
  goal: string | null;
  days_per_week: number | null;
  focus: string | null;
  onboarded: boolean;
};

const COLUMNS = "full_name, age, height_cm, weight_kg, experience, goal, days_per_week, focus, onboarded";

const toProfile = (row: Row) => ({
  fullName: row.full_name,
  age: row.age,
  heightCm: row.height_cm === null ? null : Number(row.height_cm),
  weightKg: row.weight_kg === null ? null : Number(row.weight_kg),
  experience: Experience.safeParse(row.experience).data ?? null,
  goal: Goal.safeParse(row.goal).data ?? null,
  daysPerWeek: row.days_per_week,
  focus: MuscleGroup.safeParse(row.focus).data ?? null,
  onboarded: row.onboarded,
});

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        output: z.object({ profile: Profile.nullable() }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase.from("profiles").select(COLUMNS).eq("id", userId).maybeSingle();
          if (error) throw error;
          return { profile: data ? toProfile(data) : null };
        },
      }),
      apiPut({
        name: "saveProfile",
        input: ProfileInput,
        output: Profile,
        handler: async ({ input, supabase, userId }) => {
          const before = await supabase.from("profiles").select("onboarded").eq("id", userId).maybeSingle();
          if (before.error) throw before.error;
          const first = !before.data?.onboarded;
          const { data, error } = await supabase
            .from("profiles")
            .upsert({
              id: userId,
              full_name: input.fullName,
              age: input.age,
              height_cm: input.heightCm,
              weight_kg: input.weightKg,
              experience: input.experience,
              goal: input.goal,
              days_per_week: input.daysPerWeek,
              focus: input.focus,
              onboarded: true,
              updated_at: new Date().toISOString(),
            })
            .select(COLUMNS)
            .single();
          if (error) throw error;
          if (first || input.rebuildPlan) {
            await replacePlanFor(supabase, userId, {
              goal: input.goal,
              experience: input.experience,
              daysPerWeek: input.daysPerWeek,
              focus: input.focus,
            });
          }
          if (first) {
            const measured = await supabase.from("body_measurements").insert({ weight_kg: input.weightKg });
            if (measured.error) throw measured.error;
          }
          return toProfile(data);
        },
      }),
      apiDelete({
        name: "deleteAccount",
        output: z.object({ deleted: z.literal(true) }),
        handler: async ({ supabase, userId }) => {
          // The user's own rows go first, as the user (RLS); only removing the sign-in itself needs the admin client.
          const sets = await supabase.from("set_logs").delete().eq("user_id", userId);
          if (sets.error) throw sets.error;
          const sessions = await supabase.from("workout_sessions").delete().eq("user_id", userId);
          if (sessions.error) throw sessions.error;
          const days = await supabase.from("workout_days").delete().eq("user_id", userId);
          if (days.error) throw days.error;
          const measurements = await supabase.from("body_measurements").delete().eq("user_id", userId);
          if (measurements.error) throw measurements.error;
          const chat = await supabase.from("chat_messages").delete().eq("user_id", userId);
          if (chat.error) throw chat.error;
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const removed = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (removed.error) throw removed.error;
          return { deleted: true as const };
        },
      }),
    ),
  },
});
