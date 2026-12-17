import { createFileRoute } from "@tanstack/react-router";
import { GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { CoachMessage } from "@/lib/api-schemas/fit";
import { readParts, runCoachReply } from "@/lib/coach-reply.server";

export const Route = createFileRoute("/api/public/coach")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCoachMessages",
        // Oldest first, the most recent 100 messages of the one ongoing conversation.
        output: z.object({ messages: z.array(CoachMessage) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("chat_messages")
            .select("id, role, parts, created_at")
            .order("created_at", { ascending: false })
            .limit(100);
          if (error) throw error;
          return {
            messages: data.reverse().flatMap((row) => {
              const role = row.role === "user" ? ("user" as const) : row.role === "assistant" ? ("assistant" as const) : null;
              return role ? [{ id: row.id, role, ...readParts(row.parts), createdAt: new Date(row.created_at).toISOString() }] : [];
            }),
          };
        },
      }),
      apiPost({
        name: "sendCoachMessage",
        input: z.object({ text: z.string().trim().min(1).max(2000) }),
        output: z.object({ reply: CoachMessage }),
        handler: async ({ input, supabase, userId }) => {
          try {
            const stored = await runCoachReply(supabase, userId, input.text);
            if (!stored) throw apiError(502, "O personal não conseguiu responder agora");
            return {
              reply: {
                id: stored.id,
                role: "assistant" as const,
                ...readParts(stored.parts),
                createdAt: new Date(stored.created_at).toISOString(),
              },
            };
          } catch (error) {
            if (error instanceof GatewayError) {
              console.error("coach gateway error", error.code, error.httpStatus, error.ids);
              if (error.httpStatus === 402) throw apiError(402, "Os créditos de IA acabaram");
              if (error.httpStatus === 429) throw apiError(429, "Muitas mensagens em pouco tempo");
              throw apiError(502, "O personal não conseguiu responder agora");
            }
            throw error;
          }
        },
      }),
    ),
  },
});
