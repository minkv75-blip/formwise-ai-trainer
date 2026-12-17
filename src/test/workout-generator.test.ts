import { describe, expect, it } from "vitest";
import { EXERCISES, getExercise } from "@/lib/exercises";
import { generatePlan } from "@/lib/workout-generator";

describe("generatePlan", () => {
  it("creates one workout per training day chosen in the profile", () => {
    for (const daysPerWeek of [2, 3, 4, 5, 6]) {
      const plan = generatePlan({ goal: "hipertrofia", experience: "intermediario", daysPerWeek });
      expect(plan).toHaveLength(daysPerWeek);
    }
  });

  it("prescribes sets, reps and rest for every exercise", () => {
    const plan = generatePlan({ goal: "emagrecimento", experience: "iniciante", daysPerWeek: 3 });
    for (const day of plan) {
      expect(day.exercises.length).toBeGreaterThan(3);
      for (const exercise of day.exercises) {
        expect(exercise.sets).toBeGreaterThan(0);
        expect(exercise.reps).not.toBe("");
        expect(exercise.restSeconds).toBeGreaterThan(0);
      }
    }
  });

  it("adds extra work for the muscle group the person wants to focus on", () => {
    const base = generatePlan({ goal: "hipertrofia", experience: "avancado", daysPerWeek: 3 });
    const focused = generatePlan({ goal: "hipertrofia", experience: "avancado", daysPerWeek: 3, focus: "biceps" });
    const count = (plan: typeof base) =>
      plan.flatMap((d) => d.exercises).filter((e) => getExercise(e.slug)?.group === "biceps").length;
    expect(count(focused)).toBeGreaterThan(count(base));
  });
});

describe("exercise library", () => {
  it("offers at least one existing alternative for every exercise", () => {
    for (const exercise of EXERCISES) {
      expect(exercise.alternatives.length).toBeGreaterThan(0);
      for (const slug of exercise.alternatives) expect(getExercise(slug)).toBeDefined();
    }
  });
});
