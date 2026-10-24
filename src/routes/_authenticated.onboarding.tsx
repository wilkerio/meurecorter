import { pageIdentity } from "@/lib/seo";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, Scissors, MapPin, Clock, Check, Plus, Info, ArrowRight } from "lucide-react";
import { Field, LogoMark, OutlineButton } from "@/components/recorte/ui";
import { setState, defaultServices, useUser, uid } from "@/lib/store";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  staticData: { sitemap: false },
  head: () => ({
    links: pageIdentity("/onboarding").links,
    meta: [...pageIdentity("/onboarding").meta,
      { title: "Configurar painel — Recorte" },
      { name: "description", content: "Configure sua barbearia, serviços e Pix em menos de 3 minutos." },
      { property: "og:title", content: "Configurar painel — Recorte" },
      { property: "og:description", content: "Configure sua barbearia em menos de 3 minutos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Onboarding,
});

const DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const STEPS = ["Sua barbearia", "Seus serviços", "Como receber"];

function Onboarding() {
  const nav = useNavigate();
  const user = useUser();
  const [services, setServices] = useState(defaultServices);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [shop, setShop] = useState(user?.shop ?? { name: "", address: "", days: DAYS.slice(0, 6), open: "09:00", close: "19:00", lunchStart: "12:00", lunchEnd: "13:00" });
  const [active, setActive] = useState<string[]>(services.slice(0, 3).map((s) => s.id));
  const [pix, setPix] = useState(user?.pix ?? { type: "Celular", key: "" });

  const finish = async () => {
    if (busy) return;
    if (!shop.name.trim()) { toast.error("Informe o nome da barbearia."); setStep(0); return; }
    if (!active.length) { toast.error("Escolha pelo menos um serviço."); setStep(1); return; }
    setBusy(true);
    try {
      await setState((s) => ({ ...s, users: s.users.map((u) => ({ ...u, shop, pix, onboarded: true })), services: services.filter((s) => active.includes(s.id)) }));
      await nav({ to: "/inicio" });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  };
  const addService = () => {
    const name = prompt("Nome do serviço?");
    if (!name) return;
    const price = Number(prompt("Preço (R$)?") || 0);
    const id = uid();
    if (!Number.isFinite(price) || price < 0) { toast.error("Informe um preço válido."); return; }
    setServices((s) => [...s, { id, name, minutes: 30, price }]);
    setActive((a) => [...a, id]);
  };

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-[38%] flex-col bg-ink p-10 text-ink-foreground md:flex">
        <LogoMark className="h-8 w-7" />
        <h1 className="mt-20 text-3xl font-bold">Vamos configurar<br />seu painel.</h1>
        <p className="mt-2 text-ink-muted">Leva menos de 3 minutos.</p>
        <ol className="mt-12 space-y-5">
          {STEPS.map((t, i) => (
            <li key={t} className="flex items-center gap-3">
              <span className={cn("flex h-7 w-7 items-center justify-center rounded-full border text-sm", i < step ? "border-ink-foreground bg-ink-foreground text-ink" : i === step ? "border-gold bg-gold text-ink" : "border-ink-muted text-ink-muted")}>
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span className={i > step ? "text-ink-muted" : "font-semibold"}>{t}</span>
            </li>
          ))}
        </ol>
        <div className="gold-line mt-auto h-px w-full -rotate-12" />
      </aside>

      <main className="flex flex-1 flex-col px-6 py-8 md:px-16 md:py-16">
        <div className="mx-auto w-full max-w-xl flex-1">
          <p className="text-sm text-muted-foreground">Passo {step + 1} de 3</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {STEPS.map((_, i) => <div key={i} className={cn("h-1.5 rounded-full", i < step ? "bg-foreground" : i === step ? "bg-gold" : "bg-muted")} />)}
          </div>

          {step === 0 && (
            <section className="mt-6 space-y-4">
              <h2 className="text-2xl font-bold">Conte sobre sua barbearia</h2>
              <p className="text-sm text-muted-foreground">Esses dados aparecem para seus clientes no link de agendamento.</p>
              <button type="button" className="flex items-center gap-3 text-sm font-semibold"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-field"><Camera className="h-5 w-5" /></span>Adicionar logo ou foto <span className="font-normal text-muted-foreground">(opcional)</span></button>
              <Field label="Nome da barbearia ou nome profissional" icon={<Scissors />} placeholder="Ex.: Barbearia do Rafael" value={shop.name} onChange={(e) => setShop({ ...shop, name: e.target.value })} />
              <Field label="Endereço (opcional)" icon={<MapPin />} placeholder="Rua, número e bairro" value={shop.address} onChange={(e) => setShop({ ...shop, address: e.target.value })} />
              <div>
                <p className="mb-2 text-sm">Dias de atendimento</p>
                <div className="flex flex-wrap gap-2">
                  {DAYS.map((d) => {
                    const on = shop.days.includes(d);
                    return <button key={d} type="button" onClick={() => setShop({ ...shop, days: on ? shop.days.filter((x) => x !== d) : [...shop.days, d] })} className={cn("h-9 w-14 rounded-full text-sm", on ? "bg-ink text-ink-foreground" : "bg-field text-muted-foreground")}>{d}</button>;
                  })}
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm">Horário de atendimento</p>
                <div className="grid grid-cols-2 gap-3">
                  <Field icon={<Clock />} type="time" value={shop.open} onChange={(e) => setShop({ ...shop, open: e.target.value })} />
                  <Field icon={<Clock />} type="time" value={shop.close} onChange={(e) => setShop({ ...shop, close: e.target.value })} />
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm">Horário de almoço</p>
                <div className="grid grid-cols-2 gap-3">
                  <Field icon={<Clock />} type="time" value={shop.lunchStart ?? "12:00"} onChange={(e) => setShop({ ...shop, lunchStart: e.target.value })} />
                  <Field icon={<Clock />} type="time" value={shop.lunchEnd ?? "13:00"} onChange={(e) => setShop({ ...shop, lunchEnd: e.target.value })} />
                </div>
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="mt-6 space-y-4">
              <h2 className="text-2xl font-bold">O que você oferece?</h2>
              <p className="text-sm text-muted-foreground">Escolha seus serviços e ajuste preço e duração.</p>
              <div className="grid gap-3 md:grid-cols-2">
                {services.map((s) => {
                  const on = active.includes(s.id);
                  const update = (patch: Partial<typeof s>) => setServices((ss) => ss.map((x) => (x.id === s.id ? { ...x, ...patch } : x)));
                  return (
                    <div key={s.id} className={cn("relative flex items-center gap-3 rounded-xl border-2 p-3 text-left", on ? "border-foreground" : "border-border bg-muted text-muted-foreground")}>
                      <button type="button" onClick={() => setActive(on ? active.filter((x) => x !== s.id) : [...active, s.id])} className="flex flex-1 items-center gap-3 text-left">
                        <Scissors className="h-5 w-5 shrink-0" />
                        <span className="flex-1"><b className="block text-sm">{s.name}</b></span>
                      </button>
                      <div className="flex shrink-0 items-center gap-1 text-xs">
                        <input
                          type="number"
                          min={5}
                          step={5}
                          value={s.minutes}
                          onChange={(e) => update({ minutes: Number(e.target.value) || 0 })}
                          className="w-10 rounded-md border border-border bg-card px-1 py-0.5 text-right text-xs text-foreground outline-none focus:border-gold"
                        />
                        <span className="text-muted-foreground">min</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5 text-sm font-bold text-foreground">
                        <span className="text-muted-foreground">R$</span>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={s.price}
                          onChange={(e) => update({ price: Number(e.target.value) || 0 })}
                          className="w-14 rounded-md border border-border bg-card px-1 py-0.5 text-right text-sm font-bold text-foreground outline-none focus:border-gold"
                        />
                      </div>
                      {on && <span className="absolute -top-2 -right-2 h-4 w-4 rounded-full bg-gold" />}
                    </div>
                  );
                })}
              </div>
              <button type="button" onClick={addService} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-sm"><Plus className="h-4 w-4" />Adicionar outro serviço</button>
              <p className="flex items-center gap-2 text-xs text-muted-foreground"><Info className="h-4 w-4" />Você pode editar tudo depois, em Meu trabalho.</p>
            </section>
          )}

          {step === 2 && (
            <section className="mt-6 space-y-4">
              <h2 className="text-2xl font-bold">Como você quer receber?</h2>
              <p className="text-sm text-muted-foreground">Cadastre sua chave Pix. O dinheiro dos clientes cai direto na sua conta.</p>
              <p className="text-sm">Tipo de chave</p>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {["CPF ou CNPJ", "Celular", "E-mail", "Aleatória"].map((t) => (
                  <button key={t} type="button" onClick={() => setPix({ ...pix, type: t })} className={cn("h-10 rounded-lg text-sm", pix.type === t ? "bg-ink text-ink-foreground" : "bg-field")}>{t}</button>
                ))}
              </div>
              <Field label="Chave Pix" placeholder={pix.type === "Celular" ? "(00) 00000-0000" : "Digite sua chave"} value={pix.key} onChange={(e) => setPix({ ...pix, key: e.target.value })} />
              <div className="flex gap-3 rounded-xl bg-muted p-4 text-sm">
                <Info className="h-5 w-5 shrink-0" />
                <p><b>Seu dinheiro, direto na sua conta</b><br /><span className="text-muted-foreground">O Recorte não recebe nem repassa seus pagamentos. Você confirma cada Pix com um toque.</span></p>
              </div>
            </section>
          )}

          <div className="mt-8 flex items-center justify-between gap-3">
            {step > 0 ? <OutlineButton onClick={() => setStep(step - 1)}>← Voltar</OutlineButton> : <span />}
            <button disabled={busy} onClick={() => (step < 2 ? setStep(step + 1) : finish())} className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground shadow-gold">
              {step < 2 ? "Continuar" : "Concluir e abrir meu painel"}<ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {step === 2 && <button onClick={finish} className="mt-3 block w-full text-center text-sm underline md:w-auto md:text-left">Fazer depois</button>}
        </div>
      </main>
    </div>
  );
}
