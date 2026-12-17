import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { EXERCISES, getExercise, GROUP_LABELS } from "./exercises";

export type UserDb = SupabaseClient<Database>;

/** Verifies the caller's bearer token and returns a client that acts as that user (RLS applies). */
export async function authenticate(request: Request): Promise<{ supabase: UserDb; userId: string } | null> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const header = request.headers.get("authorization");
  if (!url || !key || !header?.startsWith("Bearer ")) return null;
  const token = header.slice(7);
  if (token.split(".").length !== 3) return null;
  const supabase = createClient<Database>(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims.sub) return null;
  return { supabase, userId: data.claims.sub };
}

const SLUGS = EXERCISES.map((e) => e.slug);

export const TOOL_LABELS: Record<string, string> = {
  atualizar_exercicio: "Atualizar exercício da ficha",
  substituir_exercicio: "Substituir exercício",
  adicionar_exercicio: "Adicionar exercício",
  remover_exercicio: "Remover exercício",
};

const nullable = (type: string, description: string) => ({ type: [type, "null"], description });

export const COACH_TOOLS = [
  {
    type: "function" as const,
    name: "atualizar_exercicio",
    description:
      "Altera séries, repetições, descanso ou carga de um exercício da ficha. Envie null nos campos que não mudam.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["exercise_id", "series", "repeticoes", "descanso_segundos", "carga_kg"],
      properties: {
        exercise_id: { type: "string", description: "ID do exercício na ficha" },
        series: nullable("integer", "Número de séries (1 a 10)"),
        repeticoes: nullable("string", "Repetições, ex.: 8-12"),
        descanso_segundos: nullable("integer", "Descanso em segundos (10 a 300)"),
        carga_kg: nullable("number", "Carga atual em kg"),
      },
    },
  },
  {
    type: "function" as const,
    name: "substituir_exercicio",
    description: "Troca um exercício da ficha por outro da biblioteca, mantendo séries, repetições e descanso.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["exercise_id", "novo_slug"],
      properties: {
        exercise_id: { type: "string", description: "ID do exercício na ficha" },
        novo_slug: { type: "string", enum: SLUGS, description: "Slug do novo exercício" },
      },
    },
  },
  {
    type: "function" as const,
    name: "adicionar_exercicio",
    description: "Adiciona um exercício da biblioteca ao final de um treino da ficha.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["day_id", "slug", "series", "repeticoes", "descanso_segundos"],
      properties: {
        day_id: { type: "string", description: "ID do treino (dia) na ficha" },
        slug: { type: "string", enum: SLUGS, description: "Slug do exercício" },
        series: { type: "integer" },
        repeticoes: { type: "string" },
        descanso_segundos: { type: "integer" },
      },
    },
  },
  {
    type: "function" as const,
    name: "remover_exercicio",
    description: "Remove um exercício da ficha.",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["exercise_id"],
      properties: { exercise_id: { type: "string", description: "ID do exercício na ficha" } },
    },
  },
];

const sets = z.number().int().min(1).max(10);
const reps = z.string().trim().min(1).max(20);
const rest = z.number().int().min(10).max(300);

const schemas = {
  atualizar_exercicio: z.object({
    exercise_id: z.uuid(),
    series: sets.nullable(),
    repeticoes: reps.nullable(),
    descanso_segundos: rest.nullable(),
    carga_kg: z.number().min(0).max(1000).nullable(),
  }),
  substituir_exercicio: z.object({ exercise_id: z.uuid(), novo_slug: z.string() }),
  adicionar_exercicio: z.object({ day_id: z.uuid(), slug: z.string(), series: sets, repeticoes: reps, descanso_segundos: rest }),
  remover_exercicio: z.object({ exercise_id: z.uuid() }),
};

export type ToolResult = { ok: boolean; mensagem: string };

export function parseToolInput(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

/** Runs one coach tool as the signed-in user. Never throws: failures come back as { ok: false }. */
export async function runCoachTool(supabase: UserDb, name: string, input: unknown): Promise<ToolResult> {
  const fail = (mensagem: string): ToolResult => ({ ok: false, mensagem });
  try {
    if (name === "atualizar_exercicio") {
      const a = schemas.atualizar_exercicio.parse(input);
      const patch: Database["public"]["Tables"]["workout_exercises"]["Update"] = {};
      if (a.series !== null) patch.sets = a.series;
      if (a.repeticoes !== null) patch.reps = a.repeticoes;
      if (a.descanso_segundos !== null) patch.rest_seconds = a.descanso_segundos;
      if (a.carga_kg !== null) patch.load_kg = a.carga_kg;
      if (Object.keys(patch).length === 0) return fail("Nenhuma alteração informada.");
      const { data, error } = await supabase.from("workout_exercises").update(patch).eq("id", a.exercise_id).select("name").maybeSingle();
      if (error) return fail("Erro ao salvar a alteração.");
      return data ? { ok: true, mensagem: `${data.name} atualizado.` } : fail("Exercício não encontrado na ficha.");
    }
    if (name === "substituir_exercicio") {
      const a = schemas.substituir_exercicio.parse(input);
      const target = getExercise(a.novo_slug);
      if (!target) return fail("Exercício não existe na biblioteca.");
      const { data, error } = await supabase
        .from("workout_exercises")
        .update({ exercise_slug: target.slug, name: target.name, load_kg: null })
        .eq("id", a.exercise_id)
        .select("id")
        .maybeSingle();
      if (error) return fail("Erro ao salvar a troca.");
      return data ? { ok: true, mensagem: `Trocado por ${target.name}.` } : fail("Exercício não encontrado na ficha.");
    }
    if (name === "adicionar_exercicio") {
      const a = schemas.adicionar_exercicio.parse(input);
      const target = getExercise(a.slug);
      if (!target) return fail("Exercício não existe na biblioteca.");
      const existing = await supabase.from("workout_exercises").select("position").eq("workout_day_id", a.day_id).order("position", { ascending: false }).limit(1);
      if (existing.error) return fail("Erro ao ler a ficha.");
      const day = await supabase.from("workout_days").select("id, name").eq("id", a.day_id).maybeSingle();
      if (day.error || !day.data) return fail("Treino não encontrado na ficha.");
      const { error } = await supabase.from("workout_exercises").insert({
        workout_day_id: a.day_id,
        position: (existing.data[0]?.position ?? -1) + 1,
        exercise_slug: target.slug,
        name: target.name,
        sets: a.series,
        reps: a.repeticoes,
        rest_seconds: a.descanso_segundos,
      });
      if (error) return fail("Erro ao adicionar o exercício.");
      return { ok: true, mensagem: `${target.name} adicionado em ${day.data.name}.` };
    }
    if (name === "remover_exercicio") {
      const a = schemas.remover_exercicio.parse(input);
      const { data, error } = await supabase.from("workout_exercises").delete().eq("id", a.exercise_id).select("name").maybeSingle();
      if (error) return fail("Erro ao remover o exercício.");
      return data ? { ok: true, mensagem: `${data.name} removido.` } : fail("Exercício não encontrado na ficha.");
    }
    return fail("Ferramenta desconhecida.");
  } catch {
    return fail("Dados inválidos para esta alteração.");
  }
}

/** Snapshot of the user's profile, plan and history that the coach reasons over. */
export async function buildCoachContext(supabase: UserDb, userId: string): Promise<string> {
  const [profile, days, logs, measurements, sessions] = await Promise.all([
    supabase.from("profiles").select("full_name, age, height_cm, weight_kg, experience, goal, days_per_week, focus").eq("id", userId).maybeSingle(),
    supabase.from("workout_days").select("id, name, focus, position, workout_exercises(id, name, exercise_slug, sets, reps, rest_seconds, load_kg, position)").order("position"),
    supabase.from("set_logs").select("exercise_name, reps, load_kg, performed_at").order("performed_at", { ascending: false }).limit(150),
    supabase.from("body_measurements").select("measured_at, weight_kg, waist_cm, chest_cm, arm_cm, thigh_cm").order("measured_at", { ascending: false }).limit(5),
    supabase.from("workout_sessions").select("day_name, performed_at").order("performed_at", { ascending: false }).limit(10),
  ]);

  const plan = (days.data ?? [])
    .map((day) => {
      const items = [...day.workout_exercises]
        .sort((a, b) => a.position - b.position)
        .map((e) => `  - [${e.id}] ${e.name} (${e.exercise_slug}): ${e.sets}x${e.reps}, descanso ${e.rest_seconds}s, carga ${e.load_kg ?? "não registrada"} kg`)
        .join("\n");
      return `Treino [${day.id}] ${day.name} — ${day.focus}\n${items}`;
    })
    .join("\n");

  const best = new Map<string, string>();
  for (const log of logs.data ?? []) {
    if (!best.has(log.exercise_name)) best.set(log.exercise_name, `${log.exercise_name}: ${log.load_kg} kg x ${log.reps} em ${log.performed_at.slice(0, 10)}`);
  }

  return [
    `Data de hoje: ${new Date().toISOString().slice(0, 10)}`,
    `PERFIL: ${JSON.stringify(profile.data ?? {})}`,
    `FICHA ATUAL:\n${plan || "sem ficha"}`,
    `ÚLTIMOS TREINOS: ${(sessions.data ?? []).map((s) => `${s.day_name} em ${s.performed_at.slice(0, 10)}`).join("; ") || "nenhum"}`,
    `ÚLTIMA SÉRIE REGISTRADA POR EXERCÍCIO:\n${[...best.values()].join("\n") || "nenhuma"}`,
    `MEDIDAS RECENTES: ${JSON.stringify(measurements.data ?? [])}`,
    `BIBLIOTECA (slug: nome — grupo):\n${EXERCISES.map((e) => `${e.slug}: ${e.name} — ${GROUP_LABELS[e.group]}`).join("\n")}`,
  ].join("\n\n");
}

export const COACH_INSTRUCTIONS = `Você é o personal trainer virtual do aplicativo FITPERSONAL. Fale em português do Brasil, de forma direta, motivadora e profissional, em respostas curtas.

Seu trabalho é acompanhar a evolução do aluno e adaptar o treino: analise o perfil, a ficha atual e o histórico abaixo antes de responder.

Regras:
- Quando o aluno pedir uma mudança na ficha (trocar exercício, atualizar carga, dar mais atenção a um grupo muscular, reduzir o treino), aplique com as ferramentas e depois explique em poucas linhas o que mudou e por quê. Use os IDs entre colchetes da ficha.
- Para adaptar o treino de um dia sem disposição, proponha uma versão reduzida na conversa; só altere a ficha de forma permanente se o aluno pedir.
- Só use exercícios da biblioteca ao alterar a ficha.
- Nunca mostre IDs nem slugs ao aluno.
- Em caso de dor, lesão ou condição de saúde, oriente a procurar um médico ou profissional de educação física; não dê diagnóstico.
- Fale apenas sobre treino, exercícios, recuperação e hábitos ligados a esses temas.`;
