import { createFileRoute, Link, Outlet, useNavigate, redirect, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Home, CalendarDays, Users, Wallet, Crown, Scissors, Briefcase, Inbox, Settings, LogOut, MoreHorizontal, Sparkles, CreditCard, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/recorte/ui";
import { NovoHorario } from "@/components/recorte/NovoHorario";
import { logout, useUser, useStore, hydrateStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { GoldButton } from "@/components/recorte/ui";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  beforeLoad: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) throw redirect({ to: "/entrar" });
    await hydrateStore();
  },
  component: Painel,
});

const NAV = [
  { to: "/inicio", label: "Início", icon: Home },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/financeiro", label: "Financeiro", icon: Wallet },
  { to: "/clube", label: "Clube", icon: Crown },
  { to: "/pedidos", label: "Pedidos", icon: Inbox },
  { to: "/servicos", label: "Serviços", icon: Scissors },
  { to: "/meu-trabalho", label: "Meu trabalho", icon: Briefcase },
] as const;

export const novoHorarioEvent = "recorte:novo-horario";
export const openNovoHorario = () => window.dispatchEvent(new Event(novoHorarioEvent));

const MORE = [...NAV.slice(4), { to: "/assinatura", label: "Assinatura", icon: CreditCard }, { to: "/configuracoes", label: "Configurações", icon: Settings }] as const;
const TRIAL_DAYS = 14;

function Painel() {
  const user = useUser();
  const nav = useNavigate();
  const { ready, error } = useStore((s) => s);
  const pathname = useLocation({ select: (l) => l.pathname });
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [trialDaysLeft, setTrialDaysLeft] = useState<number | null>(null);
  useEffect(() => {
    if (ready && user && !user.onboarded && pathname !== "/onboarding") void nav({ to: "/onboarding" });
  }, [ready, user, nav, pathname]);
  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener(novoHorarioEvent, h);
    return () => window.removeEventListener(novoHorarioEvent, h);
  }, []);
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user: authUser } }) => {
      if (!authUser?.created_at) return;
      const days = Math.floor((Date.now() - new Date(authUser.created_at).getTime()) / 86400000);
      setTrialDaysLeft(TRIAL_DAYS - days);
    });
  }, []);
  if (error) return <div className="p-8 text-center"><p>{error}</p><GoldButton onClick={() => void hydrateStore(true)} className="mt-4">Tentar novamente</GoldButton></div>;
  if (!ready || !user) return <p className="p-8 text-muted-foreground">Carregando seus dados…</p>;
  if (pathname === "/onboarding") return <Outlet />;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {trialDaysLeft !== null && (
        <div className="flex items-center justify-center gap-2 bg-gold/15 px-4 py-2 text-center text-xs font-semibold text-foreground md:text-sm">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" />
          <span>
            {trialDaysLeft > 0
              ? <>Modo de demonstração — faltam <b>{trialDaysLeft} dia{trialDaysLeft !== 1 ? "s" : ""}</b> de teste grátis.</>
              : <>Seu período de demonstração de {TRIAL_DAYS} dias acabou.</>}
          </span>
          <Link to="/assinatura" className="shrink-0 rounded-full bg-ink px-3 py-1 text-xs font-bold text-ink-foreground hover:brightness-110">Assinar agora</Link>
        </div>
      )}
      <div className="md:flex md:flex-1">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-sidebar p-4 text-sidebar-foreground md:flex">
        <Logo className="mb-8 px-2 [&_span]:text-xl" />
        <nav className="space-y-0.5">
          {NAV.map(({ to, label, icon: I }) => (
            <Link key={to} to={to} className="relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground" activeProps={{ className: "!bg-sidebar-accent !text-sidebar-foreground font-semibold [&_svg]:text-gold" }}>
              {({ isActive }: { isActive?: boolean }) => (
                <>
                  {isActive && <span className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-gold" />}
                  <I className="h-4 w-4" />{label}
                </>
              )}
            </Link>
          ))}
          <Link to="/assinatura" className="relative mt-4 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground" activeProps={{ className: "!bg-sidebar-accent !text-sidebar-foreground [&_svg]:text-gold" }}>
            <CreditCard className="h-4 w-4" />Assinatura
          </Link>
          <Link to="/configuracoes" className="relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground" activeProps={{ className: "!bg-sidebar-accent !text-sidebar-foreground [&_svg]:text-gold" }}>
            <Settings className="h-4 w-4" />Configurações
          </Link>
          {user.email === "wilkergpt@gmail.com" && (
            <Link to="/superadmin" className="relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground" activeProps={{ className: "!bg-sidebar-accent !text-sidebar-foreground [&_svg]:text-gold" }}>
              <ShieldAlert className="h-4 w-4" />Super Admin
            </Link>
          )}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-xl bg-sidebar-accent p-3 ring-1 ring-white/5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold to-gold/70 font-bold text-ink">{user.name[0]}</span>
          <div className="min-w-0 flex-1 text-sm"><b className="block truncate" title={user.name}>{user.name}</b><span className="text-xs text-ink-muted">Recorte Pro</span></div>
          <button onClick={() => void logout().then(() => nav({ to: "/entrar" })).catch((e) => toast.error(e.message))} aria-label="Sair" className="shrink-0"><LogOut className="h-4 w-4 text-ink-muted" /></button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-24 md:pb-0"><Outlet /></main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card py-2 md:hidden">
        {[NAV[0], NAV[1], NAV[2], NAV[3]].map(({ to, label, icon: I }) => (
          <Link key={to} to={to} className="flex flex-col items-center gap-0.5 text-[11px] text-muted-foreground" activeProps={{ className: "!text-foreground font-semibold" }}>
            <I className="h-5 w-5" />{label}
          </Link>
        ))}
        <button onClick={() => setMoreOpen(true)} className="flex flex-col items-center gap-0.5 text-[11px] text-muted-foreground">
          <MoreHorizontal className="h-5 w-5" />Mais
        </button>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-40 flex items-end bg-ink/60 md:hidden" onClick={() => setMoreOpen(false)}>
          <div className="w-full rounded-t-2xl bg-card p-4 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-muted" />
            <nav className="space-y-1">
              {[...MORE, ...(user.email === "wilkergpt@gmail.com" ? [{ to: "/superadmin", label: "Super Admin", icon: ShieldAlert }] : [])].map(({ to, label, icon: I }) => (
                <Link key={to} to={to} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium" activeProps={{ className: "bg-accent" }}>
                  <I className="h-5 w-5" />{label}
                </Link>
              ))}
              <button onClick={() => { setMoreOpen(false); void logout().then(() => nav({ to: "/entrar" })).catch((e) => toast.error(e.message)); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium text-destructive">
                <LogOut className="h-5 w-5" />Sair
              </button>
            </nav>
          </div>
        </div>
      )}

      <NovoHorario open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
