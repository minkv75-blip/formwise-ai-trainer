import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, LogOut, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery, replacePlan } from "@/lib/data";
import { GROUP_LABELS, type MuscleGroup } from "@/lib/exercises";
import { EXPERIENCE_LABELS, GOAL_LABELS, type Experience, type Goal } from "@/lib/workout-generator";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({ meta: [{ title: "Perfil — FITPERSONAL" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ProfilePage,
});

const schema = z.object({
  full_name: z.string().trim().min(2, "Informe seu nome").max(80),
  age: z.coerce.number().int().min(12, "Idade entre 12 e 90").max(90, "Idade entre 12 e 90"),
  height_cm: z.coerce.number().min(120, "Altura entre 120 e 230 cm").max(230, "Altura entre 120 e 230 cm"),
  weight_kg: z.coerce.number().min(30, "Peso entre 30 e 250 kg").max(250, "Peso entre 30 e 250 kg"),
});

const PLANS = [
  { id: "free", name: "Gratuito", items: ["Fichas básicas", "Histórico"] },
  { id: "premium", name: "Premium", items: ["IA", "Adaptação do treino", "Estatísticas"] },
  { id: "pro", name: "Pro", items: ["IA avançada", "Acompanhamento completo"] },
];

const isGoal = (v: string | null): v is Goal => v !== null && v in GOAL_LABELS;
const isExperience = (v: string | null): v is Experience => v !== null && v in EXPERIENCE_LABELS;
const isGroup = (v: string | null): v is MuscleGroup => v !== null && v in GROUP_LABELS;

function ProfilePage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? "",
    age: String(profile?.age ?? ""),
    height_cm: String(profile?.height_cm ?? ""),
    weight_kg: String(profile?.weight_kg ?? ""),
  });
  const [goal, setGoal] = useState<Goal>(isGoal(profile?.goal ?? null) ? (profile?.goal as Goal) : "hipertrofia");
  const [experience, setExperience] = useState<Experience>(isExperience(profile?.experience ?? null) ? (profile?.experience as Experience) : "iniciante");
  const [days, setDays] = useState(profile?.days_per_week ?? 3);
  const [focus, setFocus] = useState<MuscleGroup | "nenhum">(isGroup(profile?.focus ?? null) ? (profile?.focus as MuscleGroup) : "nenhum");

  async function saveProfile() {
    const parsed = schema.safeParse(form);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Confira os dados.");
    if (!profile) throw new Error("Perfil não encontrado.");
    const { data, error } = await supabase
      .from("profiles")
      .update({ ...parsed.data, goal, experience, days_per_week: days, focus: focus === "nenhum" ? null : focus, updated_at: new Date().toISOString() })
      .eq("id", profile.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    queryClient.setQueryData(profileQuery.queryKey, data);
  }

  const onError = (error: unknown) => toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");

  const save = useMutation({ mutationFn: saveProfile, onSuccess: () => toast.success("Perfil atualizado"), onError });

  const regenerate = useMutation({
    mutationFn: async () => {
      await saveProfile();
      await replacePlan({ goal, experience, daysPerWeek: days, focus: focus === "nenhum" ? null : focus });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["plan"] });
      toast.success("Nova ficha montada");
      await navigate({ to: "/treino" });
    },
    onError,
  });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });
  const busy = save.isPending || regenerate.isPending;

  return (
    <div className="space-y-5 px-5 pt-7">
      <h1 className="text-2xl font-extrabold">Perfil</h1>

      <form
        className="space-y-4 rounded-3xl border bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <h2 className="text-base font-bold">Perfil físico</h2>
        <div className="space-y-1.5">
          <Label htmlFor="p-name">Nome</Label>
          <Input id="p-name" className="h-11" {...field("full_name")} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="p-age">Idade</Label>
            <Input id="p-age" inputMode="numeric" className="h-11" {...field("age")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-height">Altura (cm)</Label>
            <Input id="p-height" inputMode="decimal" className="h-11" {...field("height_cm")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-weight">Peso (kg)</Label>
            <Input id="p-weight" inputMode="decimal" className="h-11" {...field("weight_kg")} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Objetivo</Label>
            <Select value={goal} onValueChange={(v) => isGoal(v) && setGoal(v)}>
              <SelectTrigger aria-label="Objetivo" className="h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(GOAL_LABELS) as Goal[]).map((k) => <SelectItem key={k} value={k}>{GOAL_LABELS[k]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Experiência</Label>
            <Select value={experience} onValueChange={(v) => isExperience(v) && setExperience(v)}>
              <SelectTrigger aria-label="Experiência" className="h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(EXPERIENCE_LABELS) as Experience[]).map((k) => <SelectItem key={k} value={k}>{EXPERIENCE_LABELS[k]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Dias por semana</Label>
            <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
              <SelectTrigger aria-label="Dias por semana" className="h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[2, 3, 4, 5, 6].map((n) => <SelectItem key={n} value={String(n)}>{n} dias</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Atenção extra</Label>
            <Select value={focus} onValueChange={(v) => setFocus(v === "nenhum" || !isGroup(v) ? "nenhum" : v)}>
              <SelectTrigger aria-label="Atenção extra" className="h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="nenhum">Nenhum</SelectItem>
                {(Object.keys(GROUP_LABELS) as MuscleGroup[]).filter((g) => g !== "cardio").map((g) => <SelectItem key={g} value={g}>{GROUP_LABELS[g]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button type="submit" className="h-11 w-full" disabled={busy}>
          {save.isPending ? "Salvando…" : "Salvar perfil"}
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="secondary" className="h-11 w-full" disabled={busy}>
              <RefreshCw /> {regenerate.isPending ? "Montando…" : "Montar nova ficha"}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="max-w-sm rounded-3xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Montar uma nova ficha?</AlertDialogTitle>
              <AlertDialogDescription>
                A ficha atual será substituída por uma nova, feita a partir deste perfil. Seu histórico de cargas continua guardado.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={() => regenerate.mutate()}>Montar nova ficha</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </form>

      <section className="rounded-3xl border bg-card p-5">
        <h2 className="text-base font-bold">Planos</h2>
        <p className="mt-1 text-sm text-muted-foreground">No lançamento, todos os recursos estão liberados para você.</p>
        <ul className="mt-4 space-y-3">
          {PLANS.map((plan) => (
            <li key={plan.id} className={`rounded-2xl border p-4 ${plan.id === "premium" ? "border-primary/60 bg-accent/30" : "bg-muted"}`}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-bold">{plan.name}</h3>
                {plan.id !== "free" && <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground">Liberado no lançamento</span>}
              </div>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {plan.items.map((item) => (
                  <li key={item} className="flex items-center gap-2"><Check className="size-4 shrink-0 text-primary" />{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <Button variant="outline" className="h-11 w-full" onClick={() => void signOut()}>
        <LogOut /> Sair
      </Button>
    </div>
  );
}
