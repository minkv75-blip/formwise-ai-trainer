import { createFileRoute } from "@tanstack/react-router";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import {
  authenticate,
  buildCoachContext,
  COACH_INSTRUCTIONS,
  COACH_TOOLS,
  parseToolInput,
  runCoachTool,
  TOOL_LABELS,
} from "@/lib/coach.server";

const bodySchema = z.object({ text: z.string().trim().min(1).max(2000) });

type InputItem =
  | { role: "user" | "assistant"; content: string }
  | { type: "function_call"; call_id: string; name: string; arguments: string }
  | { type: "function_call_output"; call_id: string; output: string };

type SavedPart =
  | { type: "text"; text: string }
  | { type: "dynamic-tool"; toolName: string; toolCallId: string; title: string; state: "output-available"; input: Json; output: Json };

const MAX_STEPS = 6;

function textOf(parts: Json): string {
  if (!Array.isArray(parts)) return "";
  return parts
    .map((part) =>
      part && typeof part === "object" && !Array.isArray(part) && part["type"] === "text" && typeof part["text"] === "string"
        ? part["text"]
        : "",
    )
    .join("")
    .trim();
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authenticate(request);
        if (!auth) return new Response("Unauthorized", { status: 401 });
        const { supabase, userId } = auth;

        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Mensagem inválida", { status: 400 });
        const userText = parsed.data.text;

        const history = await supabase
          .from("chat_messages")
          .select("role, parts")
          .order("created_at", { ascending: false })
          .limit(24);
        if (history.error) {
          console.error("chat history", history.error.message);
          return new Response("Erro ao carregar a conversa", { status: 500 });
        }
        const saved = await supabase.from("chat_messages").insert({ role: "user", parts: [{ type: "text", text: userText }] });
        if (saved.error) {
          console.error("chat save user", saved.error.message);
          return new Response("Erro ao salvar a mensagem", { status: 500 });
        }

        const input: InputItem[] = [];
        for (const row of [...history.data].reverse()) {
          const content = textOf(row.parts);
          if (content && (row.role === "user" || row.role === "assistant")) input.push({ role: row.role, content });
        }
        input.push({ role: "user", content: userText });

        const context = await buildCoachContext(supabase, userId);
        const instructions = `${COACH_INSTRUCTIONS}\n\n=== DADOS DO ALUNO ===\n${context}`;

        const stream = createUIMessageStream({
          execute: async ({ writer }) => {
            const parts: SavedPart[] = [];
            writer.write({ type: "start" });
            try {
              for (let step = 0; step < MAX_STEPS; step++) {
                const events = await streamResponse({
                  model: "openai/gpt-6-astra",
                  instructions,
                  input,
                  tools: COACH_TOOLS,
                });
                const textId = `text-${step}`;
                let text = "";
                const calls: { call_id: string; name: string; arguments: string }[] = [];
                for await (const event of events) {
                  if (event.type === "response.output_text.delta") {
                    if (!text) writer.write({ type: "text-start", id: textId });
                    text += event.delta;
                    writer.write({ type: "text-delta", id: textId, delta: event.delta });
                  } else if (event.type === "response.output_item.done" && event.item.type === "function_call") {
                    calls.push({ call_id: event.item.call_id, name: event.item.name, arguments: event.item.arguments });
                  }
                }
                if (text) {
                  writer.write({ type: "text-end", id: textId });
                  parts.push({ type: "text", text });
                  input.push({ role: "assistant", content: text });
                }
                if (calls.length === 0) break;
                for (const call of calls) {
                  const toolInput = parseToolInput(call.arguments);
                  const title = TOOL_LABELS[call.name] ?? call.name;
                  writer.write({ type: "tool-input-available", toolCallId: call.call_id, toolName: call.name, input: toolInput, dynamic: true, title });
                  const result = await runCoachTool(supabase, call.name, toolInput);
                  writer.write({ type: "tool-output-available", toolCallId: call.call_id, output: result, dynamic: true });
                  parts.push({ type: "dynamic-tool", toolName: call.name, toolCallId: call.call_id, title, state: "output-available", input: toolInput as Json, output: result });
                  input.push({ type: "function_call", call_id: call.call_id, name: call.name, arguments: call.arguments });
                  input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(result) });
                }
              }
            } catch (error) {
              if (error instanceof GatewayError) {
                console.error("coach gateway error", error.code, error.httpStatus, error.ids);
                const message =
                  error.httpStatus === 402
                    ? "Os créditos de IA acabaram. Adicione créditos para continuar usando o personal."
                    : error.httpStatus === 429
                      ? "Muitas mensagens em pouco tempo. Aguarde um instante e tente de novo."
                      : "O personal não conseguiu responder agora. Tente de novo em instantes.";
                writer.write({ type: "error", errorText: message });
              } else {
                console.error("coach error", error);
                writer.write({ type: "error", errorText: "Algo deu errado ao responder. Tente de novo." });
              }
            }
            if (parts.length > 0) {
              const stored = await supabase.from("chat_messages").insert({ role: "assistant", parts });
              if (stored.error) console.error("chat save assistant", stored.error.message);
            }
            writer.write({ type: "finish" });
          },
        });

        return createUIMessageStreamResponse({ stream, headers: { "Cache-Control": "no-store" } });
      },
    },
  },
});
