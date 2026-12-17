import type { SaveProfileInput } from "./api.gen";
import { parseNumber } from "./format";

export type Goal = SaveProfileInput["goal"];
export type Experience = SaveProfileInput["experience"];
export type Focus = NonNullable<SaveProfileInput["focus"]>;

export const GOALS: { value: Goal; title: string; hint: string }[] = [
  { value: "hipertrofia", title: "Hipertrofia", hint: "Ganhar massa muscular" },
  { value: "emagrecimento", title: "Emagrecimento", hint: "Perder gordura" },
  { value: "condicionamento", title: "Condicionamento", hint: "Mais fôlego e resistência" },
];

export const EXPERIENCES: { value: Experience; title: string; hint: string }[] = [
  { value: "iniciante", title: "Iniciante", hint: "Menos de 6 meses de academia" },
  { value: "intermediario", title: "Intermediário", hint: "De 6 meses a 2 anos treinando" },
  { value: "avancado", title: "Avançado", hint: "Mais de 2 anos de treino constante" },
];

export const FOCUS_OPTIONS: { value: Focus | "nenhum"; label: string }[] = [
  { value: "nenhum", label: "Sem foco" },
  { value: "peito", label: "Peito" },
  { value: "costas", label: "Costas" },
  { value: "pernas", label: "Pernas" },
  { value: "ombros", label: "Ombros" },
  { value: "biceps", label: "Bíceps" },
  { value: "triceps", label: "Tríceps" },
  { value: "abdomen", label: "Abdômen" },
];

export type BodyFields = { fullName: string; age: string; heightCm: string; weightKg: string };

/** Checks the typed body data; returns the clean values or the message to show beside the form. */
export function readBody(fields: BodyFields): { ok: true; value: { fullName: string; age: number; heightCm: number; weightKg: number } } | { ok: false; message: string } {
  const fullName = fields.fullName.trim();
  const age = parseNumber(fields.age);
  const heightCm = parseNumber(fields.heightCm);
  const weightKg = parseNumber(fields.weightKg);
  if (fullName.length < 2) return { ok: false, message: "Informe seu nome." };
  if (age === null || !Number.isInteger(age) || age < 12 || age > 90) return { ok: false, message: "Idade entre 12 e 90 anos." };
  if (heightCm === null || heightCm < 120 || heightCm > 230) return { ok: false, message: "Altura entre 120 e 230 cm." };
  if (weightKg === null || weightKg < 30 || weightKg > 250) return { ok: false, message: "Peso entre 30 e 250 kg." };
  return { ok: true, value: { fullName, age, heightCm, weightKg } };
}
