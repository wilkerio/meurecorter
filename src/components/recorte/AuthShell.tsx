import type { ReactNode } from "react";
import { CircleCheck } from "lucide-react";
import hero from "@/assets/hero-razor.jpg";
import { Logo, LogoMark } from "./ui";

export function AuthShell({ title, subtitle, mobileTitle, children }: { title: ReactNode; subtitle: string; mobileTitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-ink md:flex md:items-center md:justify-center md:bg-muted md:p-8">
      <div className="md:flex md:w-full md:max-w-5xl md:overflow-hidden md:rounded-2xl md:bg-card md:shadow-2xl">
        {/* Hero */}
        <div className="relative h-[42vh] min-h-[300px] overflow-hidden md:h-auto md:min-h-[640px] md:w-1/2">
          <img src={hero} alt="Navalha e pente sobre couro" className="absolute inset-0 h-full w-full object-cover" width={1024} height={1280} />
          <div className="absolute inset-0 bg-hero-overlay" />
          <div className="gold-line absolute bottom-[30%] left-0 h-px w-full -rotate-12 opacity-80" />
          <div className="relative flex h-full flex-col px-7 pt-8 pb-14 text-ink-foreground md:p-12">
            <Logo className="hidden md:flex" />
            <div className="flex justify-center md:hidden"><LogoMark className="h-14 w-12 text-ink-foreground" /></div>
            <div className="mt-auto md:mt-auto md:mb-auto">
              <h1 className="text-3xl leading-tight font-bold md:text-5xl">{mobileTitle ? <><span className="md:hidden">{mobileTitle}</span><span className="hidden md:inline">{title}</span></> : title}</h1>
              <p className="mt-2 max-w-sm text-ink-foreground/80 md:text-xl">{subtitle}</p>
            </div>
            <ul className="hidden space-y-3 text-lg md:block">
              {["Agenda sem conflito", "Pix direto na sua conta", "Clube de assinatura em dia"].map((t) => (
                <li key={t} className="flex items-center gap-3"><CircleCheck className="h-6 w-6 fill-gold text-ink" />{t}</li>
              ))}
            </ul>
          </div>
        </div>
        {/* Form */}
        <div className="relative -mt-6 rounded-t-3xl bg-card px-7 pt-4 pb-10 md:mt-0 md:flex md:w-1/2 md:flex-col md:rounded-none md:px-14 md:py-10">
          <div className="mx-auto mb-6 h-1.5 w-14 rounded-full bg-gold" />
          <div className="md:my-auto">{children}</div>
          <p className="mt-8 hidden text-right text-sm text-muted-foreground md:block">meurecorte.com.br</p>
        </div>
      </div>
    </div>
  );
}
