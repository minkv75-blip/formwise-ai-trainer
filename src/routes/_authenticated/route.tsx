import { createFileRoute, Link, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { Activity, Dumbbell, House, MessageCircle, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context, location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const profile = await context.queryClient.ensureQueryData(profileQuery);
    if (!profile?.onboarded && location.pathname !== "/onboarding") {
      throw redirect({ to: "/onboarding" });
    }
  },
  component: AppLayout,
});

const TABS = [
  { to: "/inicio", label: "Início", icon: House },
  { to: "/treino", label: "Treino", icon: Dumbbell },
  { to: "/coach", label: "Personal", icon: MessageCircle },
  { to: "/evolucao", label: "Evolução", icon: Activity },
  { to: "/perfil", label: "Perfil", icon: UserRound },
] as const;

function AppLayout() {
  const { pathname } = useLocation();
  const bare = pathname === "/onboarding";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background">
      <main className={cn("flex min-h-0 flex-1 flex-col", !bare && "pb-20")}>
        <Outlet />
      </main>
      {!bare && (
        <nav
          aria-label="Navegação principal"
          className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
        >
          <ul className="grid grid-cols-5">
            {TABS.map((tab) => {
              const active = pathname.startsWith(tab.to) || (tab.to === "/treino" && pathname.startsWith("/sessao")) || (tab.to === "/treino" && pathname.startsWith("/exercicios"));
              return (
                <li key={tab.to}>
                  <Link
                    to={tab.to}
                    className={cn(
                      "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors",
                      active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <tab.icon className="size-5" />
                    {tab.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
