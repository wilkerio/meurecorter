import { createFileRoute } from "@tanstack/react-router";
import { EmBreve } from "@/components/recorte/EmBreve";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({ meta: [{ title: "Financeiro — Recorte" }, { name: "description", content: "Entradas, Pix e relatórios da barbearia." }, { property: "og:title", content: "Financeiro — Recorte" }, { property: "og:description", content: "Entradas, Pix e relatórios da barbearia." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <EmBreve title="Financeiro" text="Entradas, Pix e relatórios da barbearia. Esta tela chega na próxima etapa." />,
});
