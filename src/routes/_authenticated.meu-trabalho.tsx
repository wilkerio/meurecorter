import { createFileRoute } from "@tanstack/react-router";
import { EmBreve } from "@/components/recorte/EmBreve";

export const Route = createFileRoute("/_authenticated/meu-trabalho")({
  head: () => ({ meta: [{ title: "Meu trabalho — Recorte" }, { name: "description", content: "Serviços, preços e equipe." }, { property: "og:title", content: "Meu trabalho — Recorte" }, { property: "og:description", content: "Serviços, preços e equipe." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <EmBreve title="Meu trabalho" text="Serviços, preços e equipe. Esta tela chega na próxima etapa." />,
});
