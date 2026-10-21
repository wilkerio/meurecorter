import { createFileRoute } from "@tanstack/react-router";
import { EmBreve } from "@/components/recorte/EmBreve";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({ meta: [{ title: "Configurações — Recorte" }, { name: "description", content: "Dados da barbearia, Pix e conta." }, { property: "og:title", content: "Configurações — Recorte" }, { property: "og:description", content: "Dados da barbearia, Pix e conta." }] }),
  component: () => <EmBreve title="Configurações" text="Dados da barbearia, Pix e conta. Esta tela chega na próxima etapa." />,
});
