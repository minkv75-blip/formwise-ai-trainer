import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-xl font-bold">Não foi possível carregar</h1>
      <p className="text-sm text-muted-foreground">
        {error instanceof Error ? error.message : "Tente de novo em instantes."}
      </p>
      <Button
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Tentar de novo
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-xl font-bold">Não encontrado</h1>
      <p className="text-sm text-muted-foreground">Este item não existe mais.</p>
      <Button asChild>
        <Link to="/inicio">Voltar ao início</Link>
      </Button>
    </div>
  );
}
