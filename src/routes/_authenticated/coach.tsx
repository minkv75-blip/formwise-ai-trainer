import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef } from "react";
import { Wrench } from "lucide-react";
import { z } from "zod";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@/components/ai-elements/tool";
import { LogoMark } from "@/components/Logo";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { chatQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/coach")({
  head: () => ({ meta: [{ title: "Personal de IA — FITPERSONAL" }, { name: "robots", content: "noindex" }] }),
  validateSearch: z.object({ msg: z.string().optional().catch(undefined) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(chatQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: CoachPage,
});

const SUGGESTIONS = [
  "Hoje estou sem disposição. Adapte meu treino.",
  "Não tenho máquina de remada T. Qual exercício substitui?",
  "Aumentei 5 kg no supino. Atualize minha ficha.",
  "Quero dar mais atenção aos braços.",
];

const transport = new DefaultChatTransport<UIMessage>({
  api: "/api/chat",
  headers: async () => {
    const { data } = await supabase.auth.getSession();
    const headers: Record<string, string> = {};
    if (data.session) headers["Authorization"] = `Bearer ${data.session.access_token}`;
    return headers;
  },
  prepareSendMessagesRequest: ({ messages }) => {
    const last = messages[messages.length - 1];
    const text = last ? last.parts.map((p) => (p.type === "text" ? p.text : "")).join("") : "";
    return { body: { text } };
  },
});

function CoachPage() {
  const { data: rows } = useSuspenseQuery(chatQuery);
  const { msg } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const initialMessages = useMemo(
    () =>
      rows.map(
        (row): UIMessage => ({
          id: row.id,
          role: row.role === "user" ? "user" : "assistant",
          parts: row.parts as UIMessage["parts"],
        }),
      ),
    // History is loaded once; later messages live in the chat state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const { messages, sendMessage, status, stop, error, clearError } = useChat({
    messages: initialMessages,
    transport,
    onFinish: () => {
      void queryClient.invalidateQueries({ queryKey: ["plan"] });
      queryClient.removeQueries({ queryKey: ["chat"] });
    },
  });

  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (!busy) textareaRef.current?.focus();
  }, [busy]);

  const sentPreset = useRef(false);
  useEffect(() => {
    if (!msg || sentPreset.current) return;
    sentPreset.current = true;
    void navigate({ to: ".", search: {}, replace: true });
    void sendMessage({ text: msg });
  }, [msg, navigate, sendMessage]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    clearError();
    void sendMessage({ text: trimmed });
  }

  const last = messages[messages.length - 1];
  const waiting = status === "submitted" || (status === "streaming" && last?.role === "user");

  return (
    <div className="flex h-[calc(100dvh-5rem)] flex-col">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-b px-5 py-4">
        <LogoMark className="size-10" />
        <div className="min-w-0">
          <h1 className="truncate text-lg font-extrabold">Seu personal</h1>
          <p className="truncate text-xs text-muted-foreground">Analisa seu histórico e ajusta a ficha</p>
        </div>
      </header>

      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="gap-5 px-5 py-5">
          {messages.length === 0 && (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <LogoMark className="size-14" />
              <div>
                <h2 className="text-xl font-bold">Como posso ajustar seu treino?</h2>
                <p className="mt-1 text-sm text-muted-foreground">Conte como você está hoje ou o que mudou.</p>
              </div>
              <div className="w-full space-y-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="w-full rounded-2xl border bg-card px-4 py-3 text-left text-sm font-medium hover:border-primary/50">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <MessageContent
                className={
                  message.role === "user"
                    ? "rounded-2xl bg-primary! px-4 py-2.5 font-medium text-primary-foreground!"
                    : "w-full bg-transparent p-0 text-foreground"
                }
              >
                {message.parts.map((part, i) => {
                  if (part.type === "text") {
                    return message.role === "user" ? (
                      <p key={i} className="whitespace-pre-wrap">{part.text}</p>
                    ) : (
                      <MessageResponse key={i}>{part.text}</MessageResponse>
                    );
                  }
                  if (part.type === "dynamic-tool") {
                    const output = part.state === "output-available" ? (part.output as { mensagem?: string } | null) : null;
                    return (
                      <Tool key={i} defaultOpen={false} className="my-1">
                        <ToolHeader type="dynamic-tool" toolName={part.toolName} state={part.state} title={part.title ?? part.toolName} />
                        <ToolContent>
                          <ToolInput input={part.input} />
                          <ToolOutput
                            output={output?.mensagem ? <p className="flex items-center gap-2 p-3 text-sm"><Wrench className="size-4 shrink-0 text-primary" />{output.mensagem}</p> : undefined}
                            errorText={part.state === "output-error" ? part.errorText : undefined}
                          />
                        </ToolContent>
                      </Tool>
                    );
                  }
                  return null;
                })}
              </MessageContent>
            </Message>
          ))}

          {waiting && <Shimmer className="text-sm">Analisando seu histórico…</Shimmer>}
          {error && (
            <p role="alert" className="rounded-2xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm">
              {error.message || "Não foi possível responder. Tente de novo."}
            </p>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t bg-background px-4 py-3">
        <PromptInput onSubmit={(message) => send(message.text)}>
          <PromptInputTextarea ref={textareaRef} autoFocus placeholder="Escreva para o seu personal…" className="min-h-12" />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} onStop={() => void stop()} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
