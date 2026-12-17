import { streamResponse } from "@lovable.dev/ai-gateway";
import type { Json } from "@/integrations/supabase/types";
import { buildCoachContext, COACH_INSTRUCTIONS, COACH_TOOLS, parseToolInput, runCoachTool, TOOL_LABELS, type UserDb } from "./coach.server";

type InputItem =
  | { role: "user" | "assistant"; content: string }
  | { type: "function_call"; call_id: string; name: string; arguments: string }
  | { type: "function_call_output"; call_id: string; output: string };

export type CoachAction = { title: string; ok: boolean; message: string };

const MAX_STEPS = 6;

const isRecord = (value: Json | undefined): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Text and applied plan changes of a stored chat message, in the shape the phone shows. */
export function readParts(parts: Json): { text: string; actions: CoachAction[] } {
  const texts: string[] = [];
  const actions: CoachAction[] = [];
  for (const part of Array.isArray(parts) ? parts : []) {
    if (!isRecord(part)) continue;
    if (part["type"] === "text" && typeof part["text"] === "string") texts.push(part["text"]);
    if (part["type"] === "dynamic-tool") {
      const output = part["output"];
      actions.push({
        title: typeof part["title"] === "string" ? part["title"] : "Alteração na ficha",
        ok: isRecord(output) && output["ok"] === true,
        message: isRecord(output) && typeof output["mensagem"] === "string" ? output["mensagem"] : "",
      });
    }
  }
  return { text: texts.join("\n\n").trim(), actions };
}

/**
 * Saves the user's message, runs the coach (with its plan tools) to the end and saves the answer.
 * Same conversation, context and tools as the web chat route; returns the stored assistant message.
 */
export async function runCoachReply(supabase: UserDb, userId: string, userText: string) {
  const history = await supabase.from("chat_messages").select("role, parts").order("created_at", { ascending: false }).limit(24);
  if (history.error) throw history.error;
  const saved = await supabase.from("chat_messages").insert({ role: "user", parts: [{ type: "text", text: userText }] });
  if (saved.error) throw saved.error;

  const input: InputItem[] = [];
  for (const row of [...history.data].reverse()) {
    const content = readParts(row.parts).text;
    if (content && (row.role === "user" || row.role === "assistant")) input.push({ role: row.role, content });
  }
  input.push({ role: "user", content: userText });

  const context = await buildCoachContext(supabase, userId);
  const instructions = `${COACH_INSTRUCTIONS}\n\n=== DADOS DO ALUNO ===\n${context}`;
  const parts: Json[] = [];

  for (let step = 0; step < MAX_STEPS; step++) {
    const events = await streamResponse({ model: "openai/gpt-6-astra", instructions, input, tools: COACH_TOOLS });
    let text = "";
    const calls: { call_id: string; name: string; arguments: string }[] = [];
    for await (const event of events) {
      if (event.type === "response.output_text.delta") text += event.delta;
      else if (event.type === "response.output_item.done" && event.item.type === "function_call") {
        calls.push({ call_id: event.item.call_id, name: event.item.name, arguments: event.item.arguments });
      }
    }
    if (text) {
      parts.push({ type: "text", text });
      input.push({ role: "assistant", content: text });
    }
    if (calls.length === 0) break;
    for (const call of calls) {
      const toolInput = parseToolInput(call.arguments);
      const result = await runCoachTool(supabase, call.name, toolInput);
      parts.push({
        type: "dynamic-tool",
        toolName: call.name,
        toolCallId: call.call_id,
        title: TOOL_LABELS[call.name] ?? call.name,
        state: "output-available",
        input: toolInput as Json,
        output: result,
      });
      input.push({ type: "function_call", call_id: call.call_id, name: call.name, arguments: call.arguments });
      input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(result) });
    }
  }

  if (parts.length === 0) return null;
  const stored = await supabase.from("chat_messages").insert({ role: "assistant", parts }).select("id, parts, created_at").single();
  if (stored.error) throw stored.error;
  return stored.data;
}
