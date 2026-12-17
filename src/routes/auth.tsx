import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — FITPERSONAL" },
      { name: "description", content: "Entre no FITPERSONAL para acessar seu treino e sua evolução." },
      { property: "og:title", content: "Entrar — FITPERSONAL" },
      { property: "og:description", content: "Entre no FITPERSONAL para acessar seu treino e sua evolução." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]!">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [pending, setPending] = useState<"google" | "lovable" | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void navigate({ to: "/inicio", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function signIn(provider: "google" | "lovable") {
    setPending(provider);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      setPending(null);
      toast.error("Não foi possível entrar. Tente de novo.");
      return;
    }
    if (result.redirected) return;
    await navigate({ to: "/inicio", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm">
        <Link to="/" aria-label="FITPERSONAL — página inicial">
          <Logo />
        </Link>
        <h1 className="mt-8 text-3xl font-extrabold leading-tight">
          Seu treino, <span className="text-primary">do seu jeito</span>.
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Entre para montar sua ficha e acompanhar a sua evolução.
        </p>

        <div className="mt-8 space-y-3">
          <Button
            type="button"
            onClick={() => void signIn("google")}
            disabled={pending !== null}
            className="h-12 w-full gap-2.5 rounded-xl border border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] shadow-none hover:bg-[#1f1f20]"
          >
            <GoogleLogo />
            Continuar com Google
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void signIn("lovable")}
            disabled={pending !== null}
            className="h-12 w-full gap-2.5 rounded-xl text-sm font-medium"
          >
            <LovableMark className="size-[18px]!" />
            Continuar com Lovable
          </Button>
        </div>

        <p className="mt-8 text-xs text-muted-foreground">
          As orientações do FITPERSONAL não substituem avaliação médica ou de um profissional de
          educação física.
        </p>
      </div>
    </div>
  );
}
