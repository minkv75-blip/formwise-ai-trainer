import { z } from "zod/v4";

export const Goal = z.enum(["hipertrofia", "emagrecimento", "condicionamento"]);
export const Experience = z.enum(["iniciante", "intermediario", "avancado"]);
export const MuscleGroup = z.enum(["peito", "costas", "pernas", "ombros", "biceps", "triceps", "abdomen", "cardio"]);
const timestamp = z.iso.datetime({ offset: true });

export const Profile = z.object({
  fullName: z.string().nullable(),
  age: z.number().nullable(),
  heightCm: z.number().nullable(),
  weightKg: z.number().nullable(),
  experience: Experience.nullable(),
  goal: Goal.nullable(),
  daysPerWeek: z.number().nullable(),
  focus: MuscleGroup.nullable(),
  onboarded: z.boolean(),
});

export const ProfileInput = z.object({
  fullName: z.string().trim().min(2).max(80),
  age: z.number().int().min(12).max(90),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(30).max(250),
  experience: Experience,
  goal: Goal,
  daysPerWeek: z.number().int().min(2).max(6),
  focus: MuscleGroup.nullable(),
  // True rebuilds the weekly plan from this profile; the first save always builds it.
  rebuildPlan: z.boolean(),
});

export const PlanExercise = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  sets: z.number(),
  reps: z.string(),
  restSeconds: z.number(),
  loadKg: z.number().nullable(),
});

export const PlanDay = z.object({
  id: z.uuid(),
  name: z.string(),
  focus: z.string(),
  exercises: z.array(PlanExercise),
});

export const Session = z.object({
  id: z.uuid(),
  dayId: z.uuid().nullable(),
  dayName: z.string(),
  performedAt: timestamp,
});

export const SetLog = z.object({
  id: z.uuid(),
  exerciseSlug: z.string(),
  exerciseName: z.string(),
  setNumber: z.number(),
  reps: z.number(),
  loadKg: z.number(),
  performedAt: timestamp,
});

export const Measurement = z.object({
  id: z.uuid(),
  measuredAt: z.string(),
  weightKg: z.number().nullable(),
  waistCm: z.number().nullable(),
  chestCm: z.number().nullable(),
  armCm: z.number().nullable(),
  thighCm: z.number().nullable(),
});

const measure = z.number().positive().max(400).optional();
export const MeasurementInput = z.object({ weightKg: measure, waistCm: measure, chestCm: measure, armCm: measure, thighCm: measure });

export const LibraryExercise = z.object({
  slug: z.string(),
  name: z.string(),
  group: MuscleGroup,
  groupLabel: z.string(),
  muscles: z.array(z.string()),
  equipment: z.string(),
  steps: z.array(z.string()),
  alternatives: z.array(z.string()),
  videoUrl: z.string(),
});

export const CoachMessage = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  text: z.string(),
  // Changes the coach applied to the plan while answering.
  actions: z.array(z.object({ title: z.string(), ok: z.boolean(), message: z.string() })),
  createdAt: timestamp,
});
