import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { ClientDetailContent } from "@/components/recorte/ClientDetail";

export const Route = createFileRoute("/_authenticated/clientes/$id")({
  staticData: { sitemap: false },
  head: ({ params }) => ({
    links: pageIdentity(`/clientes/${encodeURIComponent(params.id)}`).links, meta: [...pageIdentity(`/clientes/${encodeURIComponent(params.id)}`).meta,{ title: "Ficha do cliente — Recorte" }, { name: "description", content: "Histórico, plano e preferências do cliente." }, { property: "og:title", content: "Ficha do cliente — Recorte" }, { property: "og:description", content: "Histórico, plano e preferências do cliente." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Ficha,
});

function Ficha() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <Link to="/clientes" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="h-4 w-4" />Clientes</Link>
      <div className="relative mt-3 rounded-2xl border bg-card">
        <ClientDetailContent id={id} onClose={() => void nav({ to: "/clientes" })} />
      </div>
    </div>
  );
}
