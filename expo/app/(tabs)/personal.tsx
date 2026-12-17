import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, TextInput, View, type TextInputInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/fit/Icon";
import { ListSkeleton, LoadError } from "@/components/fit/States";
import { useTabInsets } from "@/components/fit/TabScreen";
import { Text } from "@/components/ui/Text";
import { ApiError, sendCoachMessage, type ListCoachMessagesOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { keys, useCoachMessages } from "@/lib/queries";
import { useThemeColors } from "@/lib/theme";

type Message = ListCoachMessagesOutput["messages"][number];

const SUGGESTIONS = [
  "Hoje estou sem disposição. Adapte meu treino.",
  "Quero dar mais atenção aos braços.",
  "Não tenho a máquina de um exercício. O que substitui?",
];

/** Coach replies use **bold**; everything else is plain text. */
function Rich({ text }: { text: string }) {
  const parts = text.split("**");
  return (
    <Text className="text-[17px] leading-[24px] text-foreground">
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Text key={i} className="text-[17px] font-semibold text-foreground">
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}

function Bubble({ message }: { message: Message }) {
  const c = useThemeColors();
  if (message.role === "user") {
    return (
      <View className="mb-inset max-w-[86%] self-end rounded-card bg-secondary px-inset py-item">
        <Text className="text-[17px] leading-[24px] text-foreground">{message.text}</Text>
      </View>
    );
  }
  return (
    <View className="mb-group gap-stack">
      {message.actions.map((action, i) => (
        <View key={i} className="flex-row items-center gap-stack">
          <Icon sf={action.ok ? "checkmark.circle.fill" : "exclamationmark.circle"} md={action.ok ? "check_circle" : "error"} size={18} color={action.ok ? c.primary : c.destructive} />
          <Text className="flex-1 text-[15px] text-muted-foreground">{action.message || action.title}</Text>
        </View>
      ))}
      {message.text ? <Rich text={message.text} /> : null}
    </View>
  );
}

export default function Coach() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const pad = useTabInsets();
  const queryClient = useQueryClient();
  const messages = useCoachMessages();
  const list = useRef<FlatList<Message>>(null);
  const input = useRef<TextInputInstance>(null);
  const [text, setText] = useState("");
  const [failed, setFailed] = useState<string | null>(null);
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboard(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboard(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const send = useMutation({
    mutationFn: (value: string) => sendCoachMessage({ text: value }),
    onMutate: (value) => {
      setFailed(null);
      setText("");
      // The person's message shows at once; the reply joins it when it arrives.
      queryClient.setQueryData<Message[]>(keys.coach, (old = []) => [...old, { id: `sending-${Date.now()}`, role: "user", text: value, actions: [], createdAt: new Date().toISOString() }]);
    },
    onSuccess: ({ reply }) => {
      queryClient.setQueryData<Message[]>(keys.coach, (old = []) => [...old, reply]);
      // The coach may have changed the plan.
      if (reply.actions.length > 0) void queryClient.invalidateQueries({ queryKey: keys.plan });
    },
    onError: (error, value) => {
      setText(value);
      queryClient.setQueryData<Message[]>(keys.coach, (old = []) => old.filter((m) => !(m.id.startsWith("sending-") && m.text === value)));
      setFailed(
        error instanceof ApiError && error.status === 402
          ? "Os créditos de IA acabaram. O personal volta quando houver créditos."
          : error instanceof ApiError && error.status === 429
            ? "Muitas mensagens em pouco tempo. Aguarde um instante."
            : "O personal não conseguiu responder. Sua mensagem continua aqui: envie de novo.",
      );
    },
  });

  function submit(value: string) {
    const clean = value.trim();
    if (!clean || send.isPending) return;
    send.mutate(clean.slice(0, 2000));
  }

  // iPhone's tab bar floats over the screen; the keyboard covers it while typing.
  const barBottom = Platform.OS === "ios" ? (keyboard ? 8 : insets.bottom + 64) : pad.bottom + 8;
  const data = messages.data ?? [];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        ref={list}
        data={data}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => <Bubble message={item} />}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={[readable, { paddingTop: pad.top + 16, paddingHorizontal: 20, paddingBottom: 16 }]}
        ListHeaderComponent={
          <View className="mb-inset">
            <Text accessibilityRole="header" className="font-display text-[34px] leading-[41px] text-foreground">
              Personal
            </Text>
            {messages.isPending ? (
              <View className="mt-inset">
                <ListSkeleton rows={3} />
              </View>
            ) : messages.isError ? (
              <LoadError what="a conversa" onRetry={() => void messages.refetch()} />
            ) : data.length === 0 ? (
              <View className="mt-stack">
                <Text className="text-[17px] leading-[22px] text-muted-foreground">Peça ajustes na ficha, tire dúvidas de execução ou conte como foi o treino.</Text>
                <View className="mt-inset gap-stack">
                  {SUGGESTIONS.map((suggestion) => (
                    <Pressable key={suggestion} accessibilityRole="button" onPress={() => submit(suggestion)} className="min-h-[52px] justify-center rounded-control bg-card px-inset py-item active:opacity-70">
                      <Text className="text-[17px] leading-[22px] text-foreground">{suggestion}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        }
        ListFooterComponent={
          send.isPending ? (
            <View className="mb-inset flex-row items-center gap-stack" accessibilityLiveRegion="polite">
              <ActivityIndicator color={c.primary} />
              <Text className="text-[15px] text-muted-foreground">O personal está analisando seu histórico…</Text>
            </View>
          ) : failed ? (
            <Text className="mb-inset text-[15px] text-destructive">{failed}</Text>
          ) : undefined
        }
      />
      <View className="flex-row items-end gap-stack bg-background px-margin pt-stack" style={[readable, { paddingBottom: barBottom }]}>
        <TextInput
          ref={input}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={2000}
          placeholder="Mensagem para o personal"
          placeholderTextColor={c.mutedForeground}
          accessibilityLabel="Mensagem para o personal"
          className="max-h-[120px] min-h-[44px] flex-1 rounded-card bg-input px-inset py-[11px] text-[17px] text-foreground"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          accessibilityState={{ disabled: !text.trim() || send.isPending }}
          disabled={!text.trim() || send.isPending}
          onPress={() => submit(text)}
          className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80"
          style={{ opacity: !text.trim() || send.isPending ? 0.4 : 1 }}
        >
          <Icon sf="arrow.up" md="arrow_upward" size={20} color={c.primaryForeground} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
