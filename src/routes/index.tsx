import { createFileRoute, Link } from "@tanstack/react-router";
import { APP_DESCRIPTION, pageIdentity, softwareApplication } from "@/lib/seo";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarDays, Users, Wallet, Image as ImageIcon, Check, ChevronRight, QrCode, Menu, X, Plus, Crown, ShoppingBag } from "lucide-react";
import { Logo, LogoMark, StatusPill } from "@/components/recorte/ui";
import { cn } from "@/lib/utils";
import shopImg from "@/assets/landing-shop.jpg";
import barberImg from "@/assets/landing-barber.jpg";
import t1 from "@/assets/landing-t1.jpg";
import t2 from "@/assets/landing-t2.jpg";
import t3 from "@/assets/landing-t3.jpg";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    links: pageIdentity("/", true).links,
    scripts: [{ type: "application/ld+json", children: JSON.stringify(softwareApplication) }],
    meta: [
      ...pageIdentity("/", true).meta,
      { title: "Recorte — Gestão completa para barbearias" },
      { name: "description", content: APP_DESCRIPTION },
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
  { href: "#depoimentos", label: "Depoimentos" },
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
        <img src={shopImg} alt="" aria-hidden width={1920} height={1088} className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-ink/85 to-ink" />
        <div className="relative mx-auto max-w-6xl px-5 pt-14 pb-10 text-center md:px-8 md:pt-24">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[11px] font-bold tracking-[0.18em] text-gold uppercase">Feito pra barbearia brasileira</span>
            <h1 className="mx-auto mt-6 max-w-3xl text-[2.4rem] leading-[1.05] font-bold tracking-tight md:text-6xl">
              Sua agenda organizada em minutos.<br /><span className="text-gold">Sem caderno bagunçado.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-ink-muted md:text-lg">Comece grátis, sem cartão. Tenha os horários à mão e, quando precisar, acompanhe quem deve e quanto entrou com o Clube e o financeiro.</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/cadastro" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-gold transition-transform hover:-translate-y-0.5 sm:w-auto sm:px-7 sm:text-base">Quero organizar minha barbearia<ChevronRight className="h-4 w-4 shrink-0" /></Link>
              <a href="#funcionalidades" className="flex h-12 w-full items-center justify-center rounded-full border border-ink-foreground/25 px-7 font-semibold transition-colors hover:bg-ink-foreground/10 sm:w-auto">Ver como funciona</a>
            </div>
            <p className="mt-4 text-sm font-semibold text-ink-foreground">Configuração em 3 minutos. Sem instalar nada.</p>
          </Reveal>
          <Reveal delay={200} className="relative mx-auto mt-14 max-w-4xl pb-10 md:pb-16">
            <div className="absolute -inset-x-10 -bottom-10 top-10 rounded-full bg-gold/20 blur-3xl" aria-hidden />
            {/* Laptop — recriação fiel da tela Financeiro */}
            <div className="relative mx-auto hidden w-full max-w-3xl animate-[float_8s_ease-in-out_infinite] md:block">
              <div className="rounded-t-xl border border-ink-foreground/10 bg-[#111214] p-3 shadow-2xl">
                <div className="flex items-center gap-4 rounded-lg bg-black/40 px-4 py-2.5">
                  <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-ink-foreground/20" /><span className="h-2.5 w-2.5 rounded-full bg-ink-foreground/20" /><span className="h-2.5 w-2.5 rounded-full bg-ink-foreground/20" /></div>
                  <div className="flex-1 truncate rounded-md bg-ink-foreground/5 px-3 py-1 text-center text-[11px] text-ink-muted">meurecorte.com.br/financeiro</div>
                </div>
                <div className="mt-2 flex gap-2 overflow-hidden rounded-lg bg-black/60">
                  <div className="hidden w-32 shrink-0 flex-col gap-1 border-r border-ink-foreground/10 p-3 sm:flex">
                    {["Início", "Agenda", "Clientes", "Financeiro", "Clube"].map((item) => (
                      <span key={item} className={cn("rounded-md px-2.5 py-1.5 text-left text-[11px] font-semibold", item === "Financeiro" ? "bg-gold text-ink" : "text-ink-muted")}>{item}</span>
                    ))}
                  </div>
                  <div className="flex-1 space-y-2 p-3">
                    <p className="text-[11px] font-bold text-ink-foreground">Financeiro · outubro</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[["R$ 4.280", "Receita"], ["R$ 980", "Despesas"], ["R$ 41,67", "Ticket médio"]].map(([v, l]) => (
                        <div key={l} className="rounded-md bg-ink-foreground/5 p-2"><p className="text-xs font-bold text-gold">{v}</p><p className="text-[9px] text-ink-muted">{l}</p></div>
                      ))}
                    </div>
                    <div className="flex h-16 items-end gap-1.5 pt-1">
                      {[40, 65, 50, 80, 60, 90, 70].map((h, i) => <div key={i} className="flex-1 rounded-t bg-gold/70" style={{ height: `${h}%` }} />)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="mx-auto h-3 w-[90%] rounded-b-xl bg-gradient-to-b from-ink-foreground/15 to-ink-foreground/5" />
            </div>
            {/* Celular — recriação fiel da tela Agenda */}
            <div className="relative mx-auto -mt-16 w-56 animate-[float_8s_ease-in-out_infinite] [animation-delay:-2s] md:absolute md:-bottom-10 md:right-0 md:mt-0">
              <div className="rounded-[2rem] border-4 border-ink-foreground/10 bg-[#111214] p-2 shadow-2xl">
                <div className="flex items-center justify-between px-2 pt-1 text-[10px] text-ink-foreground"><span>9:41</span><span className="h-1.5 w-1.5 rounded-full bg-gold" /></div>
                <div className="mt-2 rounded-2xl bg-black/50 p-3">
                  <div className="flex items-center gap-1.5"><span className="flex h-5 w-5 items-center justify-center rounded bg-gold text-[10px] font-black text-ink">R</span><span className="text-[11px] font-bold text-ink-foreground">RECORTE</span></div>
                  <p className="mt-3 text-[11px] font-bold text-ink-foreground">Terça-feira, 27 de out</p>
                  <div className="mt-2 space-y-1.5">
                    {[["Diego Almeida", "14:00 · Corte + barba", "bg-success"], ["Juliana Costa", "15:30 · Corte", "bg-gold"]].map(([name, time, color]) => (
                      <div key={name as string} className="flex items-center gap-2 rounded-lg bg-ink-foreground/5 p-2">
                        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", color)} />
                        <div className="min-w-0"><p className="truncate text-[10px] font-semibold text-ink-foreground">{name}</p><p className="truncate text-[9px] text-ink-muted">{time}</p></div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 rounded-lg bg-gold py-1.5 text-center text-[10px] font-bold text-ink">+ Novo horário</div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Números */}
      <section className="border-b bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-10 text-center md:grid-cols-4 md:px-8">
          {[["3 min", "pra configurar"], ["0%", "de taxa no Pix"], ["24h", "agenda aberta"], ["100%", "pelo celular"]].map(([n, l]) => (
            <div key={l}><p className="font-display text-3xl font-bold">{n}</p><p className="mt-1 text-sm text-muted-foreground">{l}</p></div>
          ))}
        </div>
      </section>

      {/* Problemas */}
      <section className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <Reveal className="overflow-hidden rounded-3xl shadow-2xl">
            <img src={barberImg} alt="Barbeiro cortando cabelo de cliente" loading="lazy" width={1280} height={960} className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
          </Reveal>
          <div>
            <Reveal>
              <p className="text-xs font-bold tracking-[0.18em] text-gold uppercase">O problema</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Chega de administrar no improviso.</h2>
              <p className="mt-3 text-muted-foreground">Cada horário perdido é dinheiro que não entra. Cada cobrança esquecida fica pra depois. E o cliente que fica sem resposta pode marcar no concorrente. Chega de gastar seu tempo procurando tudo no caderno.</p>
            </Reveal>
            <div className="mt-8 space-y-3">
              {[
                "Você perde tempo procurando o contato e o horário do cliente.",
                "O cliente esquece de pagar — e você nem sabe quanto ficou pra trás.",
                "Sem contar os serviços do Clube, você atende sem saber se o limite já acabou.",
              ].map((t, i) => (
                <Reveal key={t} delay={i * 80} className="flex items-start gap-3 rounded-xl border bg-card p-4">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-xs text-destructive">✕</span>
                  <p className="text-sm">{t}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Funcionalidades / Como funciona */}
      <section id="funcionalidades" className="relative overflow-hidden bg-ink py-20 text-ink-foreground md:py-28">
        <img src={shopImg} alt="" aria-hidden loading="lazy" width={1920} height={1088} className="absolute inset-0 h-full w-full object-cover opacity-15" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/90 to-ink" />
        <div className="relative mx-auto max-w-6xl px-5 md:px-8">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.18em] text-gold uppercase">Como funciona</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Tudo que sua barbearia precisa. Nada que ela não usa.</h2>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: CalendarDays, title: "Agenda", text: "Horários por barbeiro, sem conflito e sem furo." },
              { icon: Users, title: "Clientes", text: "Histórico completo de cada cliente, sempre à mão." },
              { icon: Wallet, title: "Financeiro", text: "Receitas, despesas e metas num só painel." },
              { icon: Crown, title: "Clube", text: "Mensalistas com limite por serviço e cobrança pronta pro WhatsApp." },
              { icon: ShoppingBag, title: "Pedidos", text: "Agendamento direto do seu link público, sem perder mensagem." },
              { icon: ImageIcon, title: "Portfólio", text: "Mostre seus cortes e atraia mais clientes." },
            ].map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 60} className="group relative overflow-hidden rounded-2xl border border-ink-foreground/10 bg-gradient-to-b from-ink-foreground/[0.06] to-ink-foreground/[0.02] p-7 backdrop-blur transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-gold">
                <span className="pointer-events-none absolute -top-3 right-2 font-display text-7xl font-black text-ink-foreground/[0.05] transition-colors duration-300 group-hover:text-gold/10" aria-hidden>0{i + 1}</span>
                <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden />
                <span className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-gold/15 text-gold ring-1 ring-gold/20 transition-all duration-300 group-hover:bg-gold group-hover:text-ink group-hover:ring-gold"><Icon className="h-5 w-5" /></span>
                <b className="relative mt-5 block text-lg tracking-tight">{title}</b>
                <p className="relative mt-1.5 text-sm leading-relaxed text-ink-muted">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pix */}
      <section className="bg-muted/50 py-20 md:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:grid-cols-2 md:px-8">
          <Reveal>
            <p className="text-xs font-bold tracking-[0.18em] text-gold uppercase">Pagamentos</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Seu dinheiro, direto na sua conta.</h2>
            <p className="mt-4 max-w-md text-muted-foreground">O Pix é combinado direto com o cliente, usando a sua própria chave. O Recorte não retém, não intermedia e não fica com porcentagem nenhuma.</p>
          </Reveal>
          <Reveal delay={150} className="rounded-3xl border bg-card p-7">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground">CHAVE PIX</p>
            <p className="mt-1 text-xl font-bold">Pix direto na conta do barbeiro</p>
            <div className="mt-5 flex items-center gap-4 rounded-2xl bg-muted p-4 text-sm text-muted-foreground"><QrCode className="h-10 w-10 shrink-0 text-foreground" />O cliente paga, você confirma com um toque quando o Pix cair na sua conta.</div>
          </Reveal>
        </div>
      </section>

      {/* Depoimentos */}
      <section id="depoimentos" className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.18em] text-gold uppercase">Quem usa</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Barbeiros que pararam de perder dinheiro.</h2>
        </Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[
            { img: t1, name: "Diego Almeida", role: "Barbeiro autônomo · São Paulo", quote: "Parei de perder cliente de Clube que esquecia de pagar. O aviso de atraso já resolve sozinho." },
            { img: t2, name: "Juliana Costa", role: "Dona da Barbearia JC · BH", quote: "Com 4 barbeiros, a agenda vivia dando conflito. Hoje cada um vê o seu dia e acabou a confusão." },
            { img: t3, name: "Seu Carlos Lima", role: "Barbearia do Carlão · Recife", quote: "30 anos de caderno. Em uma semana no Recorte eu já sabia quanto entrava de verdade no mês." },
          ].map((t, i) => (
            <Reveal key={t.name} delay={i * 100} className="flex flex-col rounded-3xl border bg-card p-7 transition-all duration-300 hover:-translate-y-1">
              <p className="font-display text-4xl leading-none text-gold">“</p>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed">{t.quote}</p>
              <div className="mt-6 flex items-center gap-3 border-t pt-5">
                <img src={t.img} alt={t.name} loading="lazy" width={816} height={816} className="h-12 w-12 rounded-full object-cover" />
                <div><b className="block text-sm">{t.name}</b><span className="text-xs text-muted-foreground">{t.role}</span></div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="relative overflow-hidden bg-ink py-20 text-ink-foreground md:py-28">
        <img src={shopImg} alt="" aria-hidden loading="lazy" width={1920} height={1088} className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/85 to-ink" />
        <div className="relative mx-auto max-w-6xl px-5 md:px-8">
          <Reveal className="text-center">
            <p className="text-xs font-bold tracking-[0.18em] text-gold uppercase">Planos</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">7 dias grátis. Escolha o plano que cabe em você.</h2>
            <p className="mx-auto mt-3 max-w-xl text-ink-muted">Horário vazio e cobrança esquecida também têm custo. Teste qualquer plano por 7 dias, sem compromisso, e fique com o que cabe na sua barbearia.</p>
            <p className="mt-4 inline-flex items-center justify-center gap-2 text-sm font-bold text-gold"><Check className="h-4 w-4 shrink-0" />Sem fidelidade. Cancele quando quiser.</p>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3 md:items-stretch">
            {[
              { name: "Essencial", price: "R$ 14,90", items: ["7 dias de teste grátis", "Perfil público com agendamento", "Agenda completa por barbeiro", "Clientes ilimitados", "Serviços ilimitados"], cta: "Testar 7 dias grátis" },
              { name: "Profissional", price: "R$ 49,90", items: ["7 dias de teste grátis", "Tudo do Essencial", "Financeiro completo com metas", "Pedidos vindos do link público", "Contas a receber"], cta: "Testar 7 dias grátis", featured: true },
              { name: "Total", price: "R$ 75,90", items: ["7 dias de teste grátis", "Tudo do Profissional", "Clube de assinatura ilimitado", "Portfólio de fotos"], cta: "Testar 7 dias grátis" },
            ].map((p, i) => (
              <Reveal key={p.name} delay={i * 100} className={cn(
                "relative flex flex-col rounded-3xl p-7 transition-all duration-300 hover:-translate-y-1.5",
                p.featured ? "bg-card text-foreground shadow-gold ring-2 ring-gold md:scale-[1.03]" : "border border-ink-foreground/15 bg-ink-foreground/[0.04] backdrop-blur hover:border-gold/40",
              )}>
                {p.featured && <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-1 text-xs font-bold text-ink">Mais escolhido</span>}
                <p className={cn("text-sm font-semibold", p.featured ? "text-muted-foreground" : "text-ink-muted")}>{p.name}</p>
                <p className="mt-2 font-display text-4xl font-bold">{p.price}<span className={cn("text-sm font-normal", p.featured ? "text-muted-foreground" : "text-ink-muted")}>/mês</span></p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {p.items.map((t) => <li key={t} className="flex items-center gap-2.5"><Check className={cn("h-4 w-4 shrink-0", p.featured ? "text-success" : "text-gold")} />{t}</li>)}
                </ul>
                <Link to="/cadastro" className={cn("mt-7 flex h-12 items-center justify-center rounded-full text-sm font-bold transition-colors",
                  p.featured ? "bg-primary text-primary-foreground shadow-gold" : "border border-ink-foreground/30 hover:bg-ink-foreground/10")}>{p.cta}</Link>
              </Reveal>
            ))}
          </div>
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
          <h2 className="text-3xl font-bold md:text-4xl">Seu próximo horário não precisa ir pro caderno.</h2>
          <p className="mt-3 text-ink-muted">Comece pela agenda e pelos clientes. Grátis, sem cartão e sem instalar nada.</p>
          <Link to="/cadastro" className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-bold text-primary-foreground shadow-gold"><Plus className="h-4 w-4 shrink-0" />Quero testar grátis agora</Link>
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
