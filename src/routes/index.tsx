import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, BookOpen, Check, Dumbbell, MessageCircle, UserRound } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FITPERSONAL — O personal trainer que evolui com você" },
      {
        name: "description",
        content:
          "Treino personalizado, biblioteca de exercícios, gráficos de evolução e um personal de IA que adapta sua ficha conforme o seu desempenho.",
      },
      { property: "og:title", content: "FITPERSONAL — O personal trainer que evolui com você" },
      {
        property: "og:description",
        content:
          "Treino personalizado, gráficos de evolução e um personal de IA que adapta sua ficha conforme o seu desempenho.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: UserRound, title: "Perfil físico", text: "Idade, altura, peso, experiência e objetivo definem o seu ponto de partida." },
  { icon: Dumbbell, title: "Treino personalizado", text: "Divisão semanal com séries, repetições, descanso e alternativas para máquinas ocupadas." },
  { icon: BookOpen, title: "Biblioteca de exercícios", text: "Músculos trabalhados e a execução correta de cada movimento." },
  { icon: Activity, title: "Evolução", text: "Histórico de cargas, medidas corporais e gráficos para comparar o seu desempenho." },
];

const PLANS = [
  { name: "Gratuito", items: ["Fichas básicas", "Histórico de treinos"], highlight: false },
  { name: "Premium", items: ["Personal de IA", "Adaptação do treino", "Estatísticas"], highlight: true },
  { name: "Pro", items: ["IA avançada", "Acompanhamento completo"], highlight: false },
];

const CHAT = [
  { from: "user", text: "Hoje estou sem disposição. Adapte meu treino." },
  { from: "coach", text: "Sem problema. Reduzi para 3 exercícios e 2 séries cada — 25 minutos e você mantém a sequência." },
  { from: "user", text: "Aumentei 5 kg no supino. Atualize minha ficha." },
  { from: "coach", text: "Boa! Supino reto atualizado para 65 kg. Na próxima semana tentamos 8 repetições limpas." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Logo />
        <Button asChild variant="ghost" size="sm">
          <Link to="/auth">Entrar</Link>
        </Button>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="grid items-center gap-10 py-8 md:grid-cols-2 md:py-16">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-primary/30 bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              Personal trainer virtual com IA
            </p>
            <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl">
              O treino que <span className="text-primary">evolui</span> junto com você.
            </h1>
            <p className="mt-4 max-w-md text-base text-muted-foreground">
              O FITPERSONAL monta, acompanha e adapta seus treinos conforme o seu desempenho. Nada de
              ficha pronta esquecida na gaveta.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="xl" className="glow-primary">
                <Link to="/auth">Começar agora</Link>
              </Button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-sm rounded-[2rem] border bg-surface p-4">
            <div className="rounded-3xl bg-card p-5">
              <p className="text-xs text-muted-foreground">Treino de hoje</p>
              <p className="mt-1 font-display text-xl font-bold">Treino A · Empurrar</p>
              <p className="text-sm text-muted-foreground">Peito, ombros e tríceps</p>
              <div className="mt-4 flex items-end gap-1.5" aria-hidden="true">
                {[35, 48, 44, 60, 66, 74, 90].map((h, i) => (
                  <div
                    key={i}
                    className={i === 6 ? "w-full rounded-md bg-primary" : "w-full rounded-md bg-muted"}
                    style={{ height: `${h}px` }}
                  />
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Carga total por semana</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-card p-4">
                <p className="text-xs text-muted-foreground">Supino</p>
                <p className="font-display text-2xl font-bold text-primary">+5 kg</p>
              </div>
              <div className="rounded-2xl bg-card p-4">
                <p className="text-xs text-muted-foreground">Semana</p>
                <p className="font-display text-2xl font-bold">3/4</p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-10">
          <h2 className="text-2xl font-bold">Tudo o que um personal acompanha</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl border bg-card p-5">
                <f.icon className="size-6 text-primary" />
                <h3 className="mt-3 text-lg font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-8 py-10 md:grid-cols-2 md:items-center">
          <div>
            <MessageCircle className="size-6 text-primary" />
            <h2 className="mt-3 text-2xl font-bold">Converse com o seu personal</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Peça uma troca de exercício, avise que a carga subiu ou diga que quer mais atenção aos
              braços. A IA analisa o seu histórico e ajusta a ficha na hora.
            </p>
          </div>
          <div className="space-y-3 rounded-3xl border bg-surface p-4">
            {CHAT.map((m, i) =>
              m.from === "user" ? (
                <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground">
                  {m.text}
                </p>
              ) : (
                <p key={i} className="max-w-[90%] text-sm text-foreground">
                  {m.text}
                </p>
              ),
            )}
          </div>
        </section>

        <section className="py-10">
          <h2 className="text-2xl font-bold">Planos</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            No lançamento, todos os recursos estão liberados para quem criar a conta.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {PLANS.map((p) => (
              <div
                key={p.name}
                className={`rounded-2xl border p-5 ${p.highlight ? "border-primary bg-accent/40" : "bg-card"}`}
              >
                <h3 className="text-lg font-bold">{p.name}</h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {p.items.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="size-4 shrink-0 text-primary" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t px-5 py-6 text-center text-xs text-muted-foreground">
        FITPERSONAL · Orientações de treino não substituem avaliação médica.
      </footer>
    </div>
  );
}
