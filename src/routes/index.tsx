import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarDays, Users, Wallet, Image as ImageIcon, Check, ChevronRight, MessageCircle, QrCode, Menu, X, Plus } from "lucide-react";
import { Logo, LogoMark, StatusPill } from "@/components/recorte/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Recorte — Gestão completa para barbearias" },
      { name: "description", content: "Agenda, clientes, Clube de assinatura e financeiro da sua barbearia em um só lugar. Pix direto na sua conta, sem intermediário." },
      { property: "og:title", content: "Recorte — Gestão completa para barbearias" },
      { property: "og:description", content: "Agenda, clientes, financeiro e Clube de assinatura em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("transition-all duration-700 ease-out motion-reduce:transition-none", shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0", className)} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

const NAV = [
  { href: "#funcionalidades", label: "Funcionalidades" },
  { href: "#clube", label: "Clube" },
  { href: "#planos", label: "Planos" },
];

function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 md:px-8">
          <Logo className="text-foreground [&_span]:text-lg" />
          <nav className="hidden flex-1 items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            {NAV.map((n) => <a key={n.href} href={n.href} className="hover:text-foreground">{n.label}</a>)}
          </nav>
          <div className="ml-auto hidden items-center gap-4 md:flex">
            <Link to="/entrar" className="text-sm font-semibold">Entrar</Link>
            <Link to="/cadastro" className="flex h-10 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-gold">Criar conta grátis</Link>
          </div>
          <button onClick={() => setMenuOpen(!menuOpen)} className="ml-auto md:hidden" aria-label="Menu">{menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
        {menuOpen && (
          <div className="border-t bg-background px-5 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium">
              {NAV.map((n) => <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="text-muted-foreground">{n.label}</a>)}
              <Link to="/entrar" onClick={() => setMenuOpen(false)} className="text-foreground">Entrar</Link>
            </nav>
            <Link to="/cadastro" className="mt-4 flex h-11 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-gold">Criar conta grátis</Link>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-ink-foreground">
        <div className="gold-line absolute top-20 right-0 h-px w-2/3 -rotate-6 opacity-70" />
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1.1fr_1fr] md:items-center md:px-8 md:py-24">
          <Reveal>
            <span className="inline-block rounded-full bg-gold/15 px-3 py-1 text-xs font-bold tracking-wide text-gold uppercase">Barbeiros e barbearias</span>
            <h1 className="mt-4 text-4xl leading-tight font-bold md:text-5xl">Sua barbearia merece mais organização. E você, mais controle.</h1>
            <p className="mt-4 max-w-md text-lg text-ink-muted">Gerencie seus clientes, organize seus atendimentos e acompanhe o dinheiro da sua barbearia em um só lugar. Pelo celular, sem planilha.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/cadastro" className="flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground shadow-gold">Criar conta grátis<ChevronRight className="h-4 w-4" /></Link>
              <a href="#funcionalidades" className="flex h-12 items-center rounded-full border-2 border-ink-foreground/30 px-6 font-bold">Ver como funciona</a>
            </div>
          </Reveal>
          <Reveal delay={150} className="relative mx-auto flex w-full max-w-sm justify-center gap-4 py-4 md:max-w-none">
            <div className="w-40 -rotate-3 animate-[float_6s_ease-in-out_infinite] rounded-2xl bg-card p-3 text-foreground shadow-2xl md:w-48">
              <p className="text-[10px] text-muted-foreground">Início · terça-feira</p>
              <div className="mt-2 rounded-xl bg-ink p-2.5 text-ink-foreground">
                <p className="text-[9px] text-ink-muted">Próximo horário</p>
                <p className="font-display text-xl font-bold">14:30</p>
                <p className="text-[10px]">Corte · Lucas<br /><span className="text-ink-muted">com João</span></p>
              </div>
              <div className="mt-2 rounded-lg border p-2 text-[10px]"><p className="text-muted-foreground">Hoje</p><b>6 horários</b></div>
            </div>
            <div className="mt-10 w-40 rotate-3 animate-[float_7s_ease-in-out_infinite_0.5s] rounded-2xl bg-card p-3 text-foreground shadow-2xl md:w-48">
              <p className="text-[10px] text-muted-foreground">Clube</p>
              <div className="mt-2 space-y-2">
                <div className="flex items-center justify-between rounded-lg bg-muted p-2"><span className="text-[10px] font-semibold">Marcos</span><StatusPill kind="atrasado" /></div>
                <div className="flex items-center justify-between rounded-lg bg-muted p-2"><span className="text-[10px] font-semibold">Pedro</span><StatusPill kind="limite" /></div>
              </div>
              <div className="mt-2 flex h-8 items-center justify-center rounded-lg bg-primary text-[10px] font-bold text-primary-foreground">Cobrar</div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Problemas */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
        <Reveal>
          <h2 className="text-2xl font-bold md:text-3xl">Chega de administrar sua barbearia no improviso.</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">Caderno, print de conversa, planilha solta. O Recorte junta tudo isso num lugar só.</p>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {[
            "Informações de clientes espalhadas em caderno, celular e memória.",
            "Difícil saber quem pagou, quem deve e quanto entrou no mês.",
            "Mensalistas do Clube sem controle de quantos cortes já usaram.",
            "Nenhuma visão única da agenda, dos clientes e do financeiro.",
          ].map((t, i) => (
            <Reveal key={t} delay={i * 80} className="flex items-start gap-3 rounded-2xl border bg-card p-5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">✕</span>
              <p className="text-sm">{t}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Funcionalidades */}
      <section id="funcionalidades" className="bg-muted/40 py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <Reveal><h2 className="text-2xl font-bold md:text-3xl">Tudo o que você precisa para administrar sua barbearia.</h2></Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              { icon: CalendarDays, title: "Agenda", text: "Horários e atendimentos organizados por barbeiro, sem conflito." },
              { icon: Users, title: "Clientes", text: "Histórico completo de cada cliente, sempre à mão." },
              { icon: Wallet, title: "Financeiro", text: "Receitas, despesas e metas num só painel." },
              { icon: ImageIcon, title: "Portfólio", text: "Mostre seus cortes e atraia mais clientes." },
            ].map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 80} className="rounded-2xl border bg-card p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-ink-foreground"><Icon className="h-4 w-4" /></span>
                <b className="mt-3 block">{title}</b>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Clube */}
      <section id="clube" className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <Reveal>
            <h2 className="text-2xl font-bold md:text-3xl">Seu Clube em dia, sem planilha.</h2>
            <p className="mt-3 max-w-md text-muted-foreground">Acompanhe os planos de assinatura, quantos cortes cada mensalista já usou e quem está devendo — tudo automático.</p>
            <ul className="mt-5 space-y-2 text-sm">
              {["Planos com limite por serviço (cortes, barba, etc.)", "Aviso automático de quem está atrasado ou no limite", "Cobrança pronta pra enviar no WhatsApp"].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-success" />{t}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={150} className="relative overflow-hidden rounded-2xl bg-ink p-6 text-ink-foreground">
            <div className="gold-line absolute top-4 right-0 h-px w-2/3 -rotate-12 opacity-70" />
            <p className="text-sm text-ink-muted">Clube</p>
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between rounded-lg bg-sidebar-accent p-3"><span className="font-semibold">Marcos · 0 de 4</span><StatusPill kind="atrasado" /></div>
              <div className="flex items-center justify-between rounded-lg bg-sidebar-accent p-3"><span className="font-semibold">Pedro · 4 de 4</span><StatusPill kind="limite" /></div>
            </div>
            <button className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-gold"><MessageCircle className="h-4 w-4" />Cobrar pelo WhatsApp</button>
          </Reveal>
        </div>
      </section>

      {/* Pix */}
      <section className="bg-muted/40 py-16 md:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:grid-cols-2 md:px-8">
          <Reveal>
            <h2 className="text-2xl font-bold md:text-3xl">Seu dinheiro, direto na sua conta.</h2>
            <p className="mt-3 max-w-md text-muted-foreground">O Pix é combinado direto com o cliente, usando a sua própria chave. O Recorte não retém, não intermedia e não fica com porcentagem nenhuma.</p>
          </Reveal>
          <Reveal delay={150} className="rounded-2xl border bg-card p-6">
            <p className="text-xs font-semibold text-muted-foreground">CHAVE PIX</p>
            <p className="mt-1 text-lg font-bold">Pix direto na conta do barbeiro</p>
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-muted p-3 text-sm text-muted-foreground"><QrCode className="h-8 w-8 shrink-0" />O cliente paga, você confirma com um toque quando o Pix cair na sua conta.</div>
          </Reveal>
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
        <Reveal><h2 className="text-2xl font-bold md:text-3xl">Planos</h2><p className="mt-2 text-muted-foreground">Comece de graça. Evolua quando sua barbearia crescer.</p></Reveal>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <Reveal className="rounded-2xl border bg-card p-6">
            <p className="text-sm font-semibold text-muted-foreground">Free</p>
            <p className="mt-1 text-3xl font-bold">R$ 0</p>
            <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
              {["Perfil público", "Serviços incluídos", "Agenda básica", "Cadastro simples de clientes"].map((t) => <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-success" />{t}</li>)}
            </ul>
            <Link to="/cadastro" className="mt-6 flex h-11 items-center justify-center rounded-full border-2 border-foreground text-sm font-bold">Começar no Free</Link>
          </Reveal>
          <Reveal delay={100} className="rounded-2xl border bg-card p-6">
            <p className="text-sm font-semibold text-muted-foreground">Essencial</p>
            <p className="mt-1 text-3xl font-bold">R$ 19,90<span className="text-sm font-normal text-muted-foreground">/mês</span></p>
            <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
              {["Tudo do Free", "Agenda completa por barbeiro", "Clientes ilimitados", "Perfil público com agendamento"].map((t) => <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-success" />{t}</li>)}
            </ul>
            <Link to="/cadastro" className="mt-6 flex h-11 items-center justify-center rounded-full border-2 border-foreground text-sm font-bold">Assinar o Essencial</Link>
          </Reveal>
          <Reveal delay={200} className="relative rounded-2xl bg-ink p-6 text-ink-foreground shadow-2xl md:-mt-3 md:mb-3">
            <span className="absolute -top-3 right-6 rounded-full bg-gold px-3 py-1 text-xs font-bold text-ink">Recomendado</span>
            <p className="text-sm text-ink-muted">Total</p>
            <p className="mt-1 text-3xl font-bold text-gold">R$ 79,90<span className="text-sm font-normal text-ink-muted">/mês</span></p>
            <ul className="mt-5 space-y-2 text-sm">
              {["Tudo do Essencial", "Clube de assinatura ilimitado", "Financeiro completo com metas", "Pedidos vindos do link público", "Portfólio de fotos"].map((t) => <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-gold" />{t}</li>)}
            </ul>
            <Link to="/cadastro" className="mt-6 flex h-11 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-gold">Assinar o Total</Link>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-muted/40 py-16 md:py-20">
        <div className="mx-auto max-w-3xl px-5 md:px-8">
          <Reveal><h2 className="text-2xl font-bold md:text-3xl">Perguntas frequentes</h2></Reveal>
          <div className="mt-6 divide-y rounded-2xl border bg-card">
            {[
              { q: "O Recorte cobra comissão dos meus pagamentos?", a: "Não. O Pix é combinado direto entre você e o cliente, usando a sua própria chave. O Recorte não recebe nem repassa pagamentos." },
              { q: "Para quem o Recorte foi feito?", a: "Pra barbeiros autônomos e barbearias com equipe que querem organizar agenda, clientes, Clube e financeiro num só lugar." },
              { q: "Posso trocar de plano depois?", a: "Sim. Você pode mudar de plano quando quiser direto pelo painel." },
              { q: "Como funciona o cadastro?", a: "Leva menos de 3 minutos: você cria a conta, configura sua barbearia e já pode usar." },
              { q: "Como meus dados são tratados?", a: "Os dados dos seus clientes ficam vinculados só à sua conta. Nenhum outro barbeiro ou usuário tem acesso." },
            ].map((item) => <Faq key={item.q} {...item} />)}
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="relative overflow-hidden bg-ink py-16 text-center text-ink-foreground md:py-20">
        <div className="gold-line absolute top-10 left-1/4 h-px w-1/2 rotate-6 opacity-60" />
        <Reveal className="mx-auto max-w-xl px-5">
          <h2 className="text-3xl font-bold md:text-4xl">Sua barbearia no controle. Seu próximo nível começa aqui.</h2>
          <p className="mt-3 text-ink-muted">Organize sua rotina, acompanhe seus resultados e tenha mais controle sobre o seu negócio com o Recorte.</p>
          <Link to="/cadastro" className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-bold text-primary-foreground shadow-gold"><Plus className="h-4 w-4" />Criar conta grátis</Link>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-5 text-center md:flex-row md:justify-between md:text-left">
          <div className="flex items-center gap-2"><LogoMark className="h-7 w-6 text-foreground" /><span className="font-display font-bold">RECORTE</span></div>
          <p className="text-sm text-muted-foreground">Gestão completa pra barbeiros e barbearias.</p>
          <p className="text-sm text-muted-foreground">meurecorte.com.br</p>
        </div>
      </footer>
    </div>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="p-5">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-3 text-left font-semibold">
        {q}<ChevronRight className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-90")} />
      </button>
      {open && <p className="mt-2 text-sm text-muted-foreground">{a}</p>}
    </div>
  );
}
