import { createFileRoute, Link } from "@tanstack/react-router";
import { APP_DESCRIPTION, pageIdentity, softwareApplication } from "@/lib/seo";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarDays, Users, Wallet, Image as ImageIcon, Check, ChevronRight, MessageCircle, QrCode, Menu, X, Plus } from "lucide-react";
import { Logo, LogoMark, StatusPill } from "@/components/recorte/ui";
import { cn } from "@/lib/utils";
import heroMockup from "@/assets/landing-hero-mockup.jpg";
import shopImg from "@/assets/landing-shop.jpg";
import clubImg from "@/assets/landing-club.jpg";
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
  { href: "#clube", label: "Clube" },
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
          <Reveal delay={200} className="relative mx-auto mt-12 max-w-5xl">
            <div className="absolute -inset-x-10 -bottom-10 top-10 rounded-full bg-gold/20 blur-3xl" />
            <img src={heroMockup} alt="App Recorte aberto no celular e no notebook mostrando a agenda do dia" width={1536} height={1152} className="relative w-full animate-[float_8s_ease-in-out_infinite] rounded-2xl shadow-2xl ring-1 ring-ink-foreground/10" />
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
          <div className="mt-12 grid gap-4 md:grid-cols-4">
            {[
              { icon: CalendarDays, title: "Agenda", text: "Horários por barbeiro, sem conflito e sem furo." },
              { icon: Users, title: "Clientes", text: "Histórico completo de cada cliente, sempre à mão." },
              { icon: Wallet, title: "Financeiro", text: "Receitas, despesas e metas num só painel." },
              { icon: ImageIcon, title: "Portfólio", text: "Mostre seus cortes e atraia mais clientes." },
            ].map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 80} className="group rounded-2xl border border-ink-foreground/10 bg-ink-foreground/[0.04] p-6 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-gold/40">
                <span className="text-xs font-bold text-gold">0{i + 1}</span>
                <span className="mt-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 text-gold transition-colors group-hover:bg-gold group-hover:text-ink"><Icon className="h-5 w-5" /></span>
                <b className="mt-4 block text-lg">{title}</b>
                <p className="mt-1 text-sm text-ink-muted">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Clube */}
      <section id="clube" className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <Reveal className="order-2 md:order-1">
            <p className="text-xs font-bold tracking-[0.18em] text-gold uppercase">Clube de assinatura</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Receita recorrente, sem planilha.</h2>
            <p className="mt-4 max-w-md text-muted-foreground">Acompanhe os planos, quantos cortes cada mensalista já usou e quem está devendo — tudo automático.</p>
            <ul className="mt-6 space-y-3 text-sm">
              {["Planos com limite por serviço (cortes, barba, etc.)", "Aviso automático de quem está atrasado ou no limite", "Cobrança pronta pra enviar no WhatsApp"].map((t) => (
                <li key={t} className="flex items-center gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success/15"><Check className="h-3.5 w-3.5 text-success" /></span>{t}</li>
              ))}
            </ul>
            <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border bg-card p-3 pr-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><MessageCircle className="h-5 w-5" /></span>
              <div className="text-sm"><b className="block">Cobrar pelo WhatsApp</b><span className="text-muted-foreground">Um toque, mensagem pronta.</span></div>
            </div>
          </Reveal>
          <Reveal delay={150} className="relative order-1 md:order-2">
            <div className="absolute -inset-6 rounded-[2rem] bg-gold/15 blur-2xl" />
            <img src={clubImg} alt="Tela do Clube de assinatura no celular" loading="lazy" width={1024} height={1280} className="relative mx-auto max-h-[560px] w-auto rounded-3xl object-cover shadow-2xl" />
          </Reveal>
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
            <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Comece de graça. Cresça quando quiser.</h2>
            <p className="mx-auto mt-3 max-w-xl text-ink-muted">Horário vazio e cobrança esquecida também têm custo. Comece no Free e escolha um plano pago só quando precisar de mais controle.</p>
            <p className="mt-4 inline-flex items-center justify-center gap-2 text-sm font-bold text-gold"><Check className="h-4 w-4 shrink-0" />Sem fidelidade. Cancele quando quiser.</p>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-3 md:items-stretch">
            {[
              { name: "Free", price: "R$ 0", items: ["Perfil público", "Serviços incluídos", "Agenda básica", "Cadastro simples de clientes"], cta: "Quero começar grátis" },
              { name: "Essencial", price: "R$ 19,90", items: ["Tudo do Free", "Agenda completa por barbeiro", "Clientes ilimitados", "Perfil público com agendamento"], cta: "Quero o Essencial" },
              { name: "Total", price: "R$ 79,90", items: ["Tudo do Essencial", "Clube de assinatura ilimitado", "Financeiro completo com metas", "Pedidos vindos do link público", "Portfólio de fotos"], cta: "Quero o Total", featured: true },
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
