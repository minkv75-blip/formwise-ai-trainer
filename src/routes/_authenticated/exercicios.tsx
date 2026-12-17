import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, Search } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { EXERCISES, getExercise, GROUP_LABELS, videoSearchUrl, type MuscleGroup } from "@/lib/exercises";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/exercicios")({
  head: () => ({ meta: [{ title: "Biblioteca de exercícios — FITPERSONAL" }, { name: "robots", content: "noindex" }] }),
  validateSearch: z.object({
    q: z.string().optional().catch(undefined),
    grupo: z.string().optional().catch(undefined),
    ex: z.string().optional().catch(undefined),
  }),
  component: LibraryPage,
});

const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function LibraryPage() {
  const { q, grupo, ex } = Route.useSearch();
  const navigate = Route.useNavigate();
  const groups = Object.keys(GROUP_LABELS) as MuscleGroup[];
  const term = normalize(q ?? "");
  const list = EXERCISES.filter(
    (e) =>
      (!grupo || e.group === grupo) &&
      (!term || normalize(`${e.name} ${e.muscles.join(" ")} ${e.equipment}`).includes(term)),
  );
  const selected = ex ? getExercise(ex) : undefined;

  return (
    <div className="px-5 pt-6">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="shrink-0 rounded-full">
          <Link to="/treino" aria-label="Voltar para o treino">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="truncate text-xl font-extrabold">Biblioteca de exercícios</h1>
      </header>

      <div className="relative mt-5">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Buscar exercício"
          placeholder="Buscar exercício ou músculo"
          className="h-12 rounded-xl pl-10"
          value={q ?? ""}
          onChange={(e) => {
            const value = e.target.value;
            void navigate({ to: ".", search: (prev) => ({ ...prev, q: value || undefined }), replace: true });
          }}
        />
      </div>

      <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5">
        <Link to="." search={(prev) => ({ ...prev, grupo: undefined })} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold", !grupo ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}>
          Todos
        </Link>
        {groups.map((g) => (
          <Link key={g} to="." search={(prev) => ({ ...prev, grupo: g })} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold", grupo === g ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}>
            {GROUP_LABELS[g]}
          </Link>
        ))}
      </div>

      <ul className="mt-5 space-y-3">
        {list.map((e) => (
          <li key={e.slug}>
            <Link to="." search={(prev) => ({ ...prev, ex: e.slug })} className="block rounded-2xl border bg-card p-4 hover:border-primary/50">
              <span className="block font-semibold">{e.name}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{GROUP_LABELS[e.group]} · {e.equipment}</span>
              <span className="mt-2 flex flex-wrap gap-1.5">
                {e.muscles.map((m) => (
                  <span key={m} className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium">{m}</span>
                ))}
              </span>
            </Link>
          </li>
        ))}
        {list.length === 0 && <li className="py-10 text-center text-sm text-muted-foreground">Nenhum exercício encontrado.</li>}
      </ul>

      <Drawer open={selected !== undefined} onOpenChange={(open) => { if (!open) void navigate({ to: ".", search: (prev) => ({ ...prev, ex: undefined }) }); }}>
        <DrawerContent className="mx-auto max-w-md">
          {selected && (
            <div className="max-h-[80dvh] overflow-y-auto px-5 pb-8">
              <DrawerHeader className="px-0 text-left">
                <DrawerTitle className="text-xl">{selected.name}</DrawerTitle>
                <DrawerDescription>{GROUP_LABELS[selected.group]} · {selected.equipment}</DrawerDescription>
              </DrawerHeader>
              <h3 className="text-sm font-bold">Músculos trabalhados</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selected.muscles.map((m) => (
                  <span key={m} className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{m}</span>
                ))}
              </div>
              <h3 className="mt-5 text-sm font-bold">Execução correta</h3>
              <ol className="mt-2 space-y-2">
                {selected.steps.map((step, i) => (
                  <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-sm">
                    <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <Button asChild variant="secondary" className="mt-5 h-11 w-full">
                <a href={videoSearchUrl(selected.name)} target="_blank" rel="noreferrer">
                  Ver vídeos de demonstração <ExternalLink />
                </a>
              </Button>
              <h3 className="mt-5 text-sm font-bold">Alternativas</h3>
              <div className="mt-2 space-y-2">
                {selected.alternatives.map((slug) => {
                  const alt = getExercise(slug);
                  return alt ? (
                    <Link key={slug} to="." search={(prev) => ({ ...prev, ex: slug })} className="block rounded-xl bg-muted px-4 py-3 text-sm font-semibold hover:bg-accent">
                      {alt.name}
                    </Link>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
