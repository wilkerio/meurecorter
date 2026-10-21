import { createFileRoute } from "@tanstack/react-router";
import { EmBreve } from "@/components/recorte/EmBreve";

export const Route = createFileRoute("/_authenticated/clube")({
  head: () => ({ meta: [{ title: "Clube — Recorte" }, { name: "description", content: "Planos de assinatura e assinantes." }, { property: "og:title", content: "Clube — Recorte" }, { property: "og:description", content: "Planos de assinatura e assinantes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <EmBreve title="Clube" text="Planos de assinatura e assinantes. Esta tela chega na próxima etapa." />,
});
