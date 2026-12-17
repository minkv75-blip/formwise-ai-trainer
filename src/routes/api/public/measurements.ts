import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Measurement, MeasurementInput } from "@/lib/api-schemas/fit";

const COLUMNS = "id, measured_at, weight_kg, waist_cm, chest_cm, arm_cm, thigh_cm";
const num = (value: number | null) => (value === null ? null : Number(value));

type Row = {
  id: string;
  measured_at: string;
  weight_kg: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
};

const toMeasurement = (row: Row) => ({
  id: row.id,
  measuredAt: row.measured_at,
  weightKg: num(row.weight_kg),
  waistCm: num(row.waist_cm),
  chestCm: num(row.chest_cm),
  armCm: num(row.arm_cm),
  thighCm: num(row.thigh_cm),
});

export const Route = createFileRoute("/api/public/measurements")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMeasurements",
        // Oldest first.
        output: z.object({ measurements: z.array(Measurement) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase.from("body_measurements").select(COLUMNS).order("measured_at").order("created_at").limit(500);
          if (error) throw error;
          return { measurements: data.map(toMeasurement) };
        },
      }),
      apiPost({
        name: "addMeasurement",
        input: MeasurementInput,
        output: Measurement,
        handler: async ({ input, supabase }) => {
          const values = {
            ...(input.weightKg === undefined ? {} : { weight_kg: input.weightKg }),
            ...(input.waistCm === undefined ? {} : { waist_cm: input.waistCm }),
            ...(input.chestCm === undefined ? {} : { chest_cm: input.chestCm }),
            ...(input.armCm === undefined ? {} : { arm_cm: input.armCm }),
            ...(input.thighCm === undefined ? {} : { thigh_cm: input.thighCm }),
          };
          if (Object.keys(values).length === 0) throw apiError(400, "Preencha ao menos uma medida");
          const { data, error } = await supabase.from("body_measurements").insert(values).select(COLUMNS).single();
          if (error) throw error;
          return toMeasurement(data);
        },
      }),
    ),
  },
});
