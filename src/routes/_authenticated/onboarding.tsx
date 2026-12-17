import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { LogoMark } from "@/components/Logo";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery, replacePlan } from "@/lib/data";
import { GROUP_LABELS, type MuscleGroup } from "@/lib/exercises";
import { EXPERIENCE_LABELS, GOAL_LABELS, type Experience, type Goal } from "@/lib/workout-generator";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Seu perfil — FITPERSONAL" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Onboarding,
});

const bodySchema = z.object({
  full_name: z.string().trim().min(2, "Informe seu nome").max(80),
  age: z.coerce.number().int().min(12, "Idade entre 12 e 90").max(90, "Idade entre 12 e 90"),
  height_cm: z.coerce.number().min(120, "Altura entre 120 e 230 cm").max(230, "Altura entre 120 e 230 cm"),
  weight_kg: z.coerce.number().min(30, "Peso entre 30 e 250 kg").max(250, "Peso entre 30 e 250 kg"),
});

const EXPERIENCE_HINTS: Record<Experience, string> = {
  iniciante: "Menos de 6 meses de academia",
  intermediario: "De 6 meses a 2 anos treinando",
  avancado: "Mais de 2 anos de treino constante",
};

const GOAL_HINTS: Record<Goal, string> = {
  hipertrofia: "Ganhar massa muscular",
  emagrecimento: "Perder gordura",
  condicionamento: "Mais fôlego e resistência",
};

const FOCUS_OPTIONS: MuscleGroup[] = ["peito", "costas", "pernas", "ombros", "biceps", "triceps", "abdomen"];

function Choice({ selected, onClick, title, hint }: { selected: boolean; onClick: () => void; title: string; hint?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "w-full rounded-2xl border p-4 text-left transition-colors",
        selected ? "border-primary bg-accent/50" : "bg-card hover:border-primary/40",
      )}
    >
      <span className="block font-semibold">{title}</span>
      {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
    </button>
  );
}

function Onboarding() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const [step, setStep] = useState(0);
  const [body, setBody] = useState({
    full_name: profile?.full_name ?? "",
    age: profile?.age ? String(profile.age) : "",
    height_cm: profile?.height_cm ? String(profile.height_cm) : "",
    weight_kg: profile?.weight_kg ? String(profile.weight_kg) : "",
  });
  const [experience, setExperience] = useState<Experience>("iniciante");
  const [goal, setGoal] = useState<Goal>("hipertrofia");
  const [days, setDays] = useState(3);
  const [focus, setFocus] = useState<MuscleGroup | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const parsed = bodySchema.parse(body);
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sessão expirada. Entre novamente.");
      const { data, error } = await supabase
        .from("profiles")
        .upsert({
          id: auth.user.id,
          ...parsed,
          experience,
          goal,
          days_per_week: days,
          focus,
          onboarded: true,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      await replacePlan({ goal, experience, daysPerWeek: days, focus });
      const measured = await supabase.from("body_measurements").insert({ weight_kg: parsed.weight_kg });
      if (measured.error) throw new Error(measured.error.message);
      return data;
    },
    onSuccess: async (data) => {
      queryClient.setQueryData(profileQuery.queryKey, data);
      await queryClient.invalidateQueries({ queryKey: ["plan"] });
      await queryClient.invalidateQueries({ queryKey: ["measurements"] });
      toast.success("Sua ficha está pronta!");
      await navigate({ to: "/inicio", replace: true });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível salvar."),
  });

  function next() {
    if (step === 0) {
      const result = bodySchema.safeParse(body);
      if (!result.success) {
        toast.error(result.error.issues[0]?.message ?? "Confira os dados.");
        return;
      }
    }
    if (step < 2) setStep(step + 1);
    else save.mutate();
  }

  const field = (key: keyof typeof body) => ({
    value: body[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setBody((b) => ({ ...b, [key]: e.target.value })),
  });

  return (
    <div className="flex min-h-dvh flex-col px-5 py-6">
      <div className="flex items-center gap-3">
        <LogoMark />
        <div className="flex flex-1 gap-1.5" aria-label={`Passo ${step + 1} de 3`}>
          {[0, 1, 2].map((i) => (
            <div key={i} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />
          ))}
        </div>
      </div>

      <div className="mt-8 flex-1">
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-extrabold">Seu perfil físico</h1>
              <p className="mt-1 text-sm text-muted-foreground">Usamos esses dados para montar a sua ficha.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" autoComplete="name" className="h-12" {...field("full_name")} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label htmlFor="age">Idade</Label>
                <Input id="age" inputMode="numeric" className="h-12" {...field("age")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="height">Altura (cm)</Label>
                <Input id="height" inputMode="decimal" className="h-12" {...field("height_cm")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight">Peso (kg)</Label>
                <Input id="weight" inputMode="decimal" className="h-12" {...field("weight_kg")} />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold">Experiência na academia</h1>
              <div className="mt-4 space-y-3">
                {(Object.keys(EXPERIENCE_LABELS) as Experience[]).map((key) => (
                  <Choice key={key} selected={experience === key} onClick={() => setExperience(key)} title={EXPERIENCE_LABELS[key]} hint={EXPERIENCE_HINTS[key]} />
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-7">
            <div>
              <h1 className="text-2xl font-extrabold">Seu objetivo</h1>
              <div className="mt-4 space-y-3">
                {(Object.keys(GOAL_LABELS) as Goal[]).map((key) => (
                  <Choice key={key} selected={goal === key} onClick={() => setGoal(key)} title={GOAL_LABELS[key]} hint={GOAL_HINTS[key]} />
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-base font-bold">Dias de treino por semana</h2>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {[2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={days === n}
                    onClick={() => setDays(n)}
                    className={cn("h-12 rounded-xl border font-display text-lg font-bold", days === n ? "border-primary bg-primary text-primary-foreground" : "bg-card")}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-base font-bold">Quer dar atenção extra a algum grupo? <span className="font-normal text-muted-foreground">(opcional)</span></h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {FOCUS_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={focus === g}
                    onClick={() => setFocus(focus === g ? null : g)}
                    className={cn("rounded-full border px-4 py-2 text-sm font-semibold", focus === g ? "border-primary bg-primary text-primary-foreground" : "bg-card")}
                  >
                    {GROUP_LABELS[g]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="sticky bottom-0 mt-8 flex gap-3 bg-background py-4">
        {step > 0 && (
          <Button type="button" variant="secondary" size="xl" onClick={() => setStep(step - 1)} disabled={save.isPending}>
            Voltar
          </Button>
        )}
        <Button type="button" size="xl" className="flex-1" onClick={next} disabled={save.isPending}>
          {step < 2 ? "Continuar" : save.isPending ? "Montando sua ficha…" : "Montar minha ficha"}
        </Button>
      </div>
    </div>
  );
}
