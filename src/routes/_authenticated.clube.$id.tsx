import { pageIdentity } from "@/lib/seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { ClubMemberDetailContent } from "@/components/recorte/ClubMemberDetail";

export const Route = createFileRoute("/_authenticated/clube/$id")({
  staticData: { sitemap: false },
  head: ({ params }) => ({
    links: pageIdentity(`/clube/${encodeURIComponent(params.id)}`).links, meta: [...pageIdentity(`/clube/${encodeURIComponent(params.id)}`).meta,{ title: "Ficha do assinante — Recorte" }, { name: "description", content: "Plano, histórico e pagamentos do assinante." }, { property: "og:title", content: "Ficha do assinante — Recorte" }, { property: "og:description", content: "Plano, histórico e pagamentos do assinante." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Ficha,
});

function Ficha() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  return (
    <div className="mx-auto max-w-6xl p-5 md:p-8">
      <Link to="/clube" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="h-4 w-4" />Clube</Link>
      <div className="relative mt-3 rounded-2xl border bg-card">
        <ClubMemberDetailContent id={id} onClose={() => void nav({ to: "/clube" })} />
      </div>
    </div>
  );
}
