import { EXERCISES, getExercise, type MuscleGroup } from "./exercises";

export type Goal = "hipertrofia" | "emagrecimento" | "condicionamento";
export type Experience = "iniciante" | "intermediario" | "avancado";

export const GOAL_LABELS: Record<Goal, string> = {
  hipertrofia: "Hipertrofia",
  emagrecimento: "Emagrecimento",
  condicionamento: "Condicionamento",
};

export const EXPERIENCE_LABELS: Record<Experience, string> = {
  iniciante: "Iniciante",
  intermediario: "Intermediário",
  avancado: "Avançado",
};

export type PlanInput = {
  goal: Goal;
  experience: Experience;
  daysPerWeek: number;
  focus?: MuscleGroup | null;
};

export type PlanExercise = {
  slug: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
};

export type PlanDay = { name: string; focus: string; exercises: PlanExercise[] };

type Template = { name: string; focus: string; slugs: string[] };

const T = {
  fullA: { name: "Corpo inteiro A", focus: "Pernas, peito e costas", slugs: ["agachamento-livre", "supino-reto", "puxada-frontal", "desenvolvimento-halteres", "rosca-direta", "prancha"] },
  fullB: { name: "Corpo inteiro B", focus: "Pernas, peito e costas", slugs: ["leg-press", "supino-inclinado-halteres", "remada-baixa", "elevacao-lateral", "triceps-pulley", "abdominal-crunch"] },
  fullC: { name: "Corpo inteiro C", focus: "Posterior, peito e costas", slugs: ["stiff", "flexao", "remada-unilateral-halter", "afundo", "rosca-martelo", "prancha"] },
  upperA: { name: "Superior A", focus: "Peito, costas e braços", slugs: ["supino-reto", "remada-curvada", "desenvolvimento-halteres", "puxada-frontal", "rosca-direta", "triceps-pulley"] },
  lowerA: { name: "Inferior A", focus: "Pernas e abdômen", slugs: ["agachamento-livre", "leg-press", "mesa-flexora", "cadeira-extensora", "elevacao-panturrilha", "prancha"] },
  upperB: { name: "Superior B", focus: "Peito, costas e braços", slugs: ["supino-inclinado-halteres", "remada-baixa", "elevacao-lateral", "crucifixo-maquina", "rosca-martelo", "triceps-testa"] },
  lowerB: { name: "Inferior B", focus: "Posterior e glúteos", slugs: ["stiff", "afundo", "leg-press", "mesa-flexora", "elevacao-panturrilha", "abdominal-crunch"] },
  push: { name: "Empurrar", focus: "Peito, ombros e tríceps", slugs: ["supino-reto", "supino-inclinado-halteres", "desenvolvimento-halteres", "elevacao-lateral", "triceps-pulley", "triceps-testa"] },
  pull: { name: "Puxar", focus: "Costas e bíceps", slugs: ["puxada-frontal", "remada-curvada", "remada-baixa", "face-pull", "rosca-direta", "rosca-martelo"] },
  legs: { name: "Pernas", focus: "Quadríceps, posterior e panturrilha", slugs: ["agachamento-livre", "leg-press", "stiff", "cadeira-extensora", "mesa-flexora", "elevacao-panturrilha"] },
} satisfies Record<string, Template>;

function split(days: number, experience: Experience): Template[] {
  if (days <= 2) return [T.fullA, T.fullB];
  if (days === 3) return experience === "iniciante" ? [T.fullA, T.fullB, T.fullC] : [T.push, T.pull, T.legs];
  if (days === 4) return [T.upperA, T.lowerA, T.upperB, T.lowerB];
  if (days === 5) return [T.push, T.pull, T.legs, T.upperB, T.lowerB];
  return [T.push, T.pull, T.legs, { ...T.push, name: "Empurrar 2" }, { ...T.pull, name: "Puxar 2" }, { ...T.legs, name: "Pernas 2" }];
}

const PRESCRIPTION: Record<Goal, { reps: string; restSeconds: number; finisher: string | null }> = {
  hipertrofia: { reps: "8-12", restSeconds: 90, finisher: null },
  emagrecimento: { reps: "12-15", restSeconds: 45, finisher: "esteira-hiit" },
  condicionamento: { reps: "15-20", restSeconds: 30, finisher: "burpee" },
};

/** Builds the starting weekly plan from the physical profile. */
export function generatePlan(input: PlanInput): PlanDay[] {
  const days = Math.min(6, Math.max(2, Math.round(input.daysPerWeek)));
  const rx = PRESCRIPTION[input.goal];
  const sets = input.goal === "hipertrofia" && input.experience !== "iniciante" ? 4 : 3;

  return split(days, input.experience).map((template, index) => {
    const slugs = [...template.slugs];
    if (input.focus) {
      const trainsFocus = slugs.some((s) => getExercise(s)?.group === input.focus);
      const extra = EXERCISES.find((e) => e.group === input.focus && !slugs.includes(e.slug));
      if (trainsFocus && extra) slugs.push(extra.slug);
    }
    const exercises: PlanExercise[] = slugs.flatMap((slug) => {
      const exercise = getExercise(slug);
      if (!exercise) return [];
      if (slug === "prancha") return [{ slug, name: exercise.name, sets: 3, reps: "30-45s", restSeconds: 30 }];
      return [{ slug, name: exercise.name, sets, reps: rx.reps, restSeconds: rx.restSeconds }];
    });
    const finisher = rx.finisher ? getExercise(rx.finisher) : undefined;
    if (finisher) {
      exercises.push({
        slug: finisher.slug,
        name: finisher.name,
        sets: finisher.slug === "burpee" ? 3 : 1,
        reps: finisher.slug === "burpee" ? "12" : "12 min",
        restSeconds: 45,
      });
    }
    return { name: `Treino ${String.fromCharCode(65 + index)} · ${template.name}`, focus: template.focus, exercises };
  });
}
