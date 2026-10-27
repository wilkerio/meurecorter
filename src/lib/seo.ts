export const SITE_ORIGIN = "https://meurecorte.com.br";
export const APP_DESCRIPTION = "Agenda, clientes, Clube de assinatura e financeiro para barbearias e barbeiros autônomos, no celular e no computador.";

export function pageURL(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//") || /[?#\\]/.test(path)) {
    throw new Error("Expected a site-local page path without query or fragment");
  }
  return new URL(path, SITE_ORIGIN).href;
}

// Canonicals belong only to leaf routes: parent links are concatenated, not deduplicated.
export function pageIdentity(path: string, shareImage = false) {
  const url = pageURL(path);
  return {
    links: [{ rel: "canonical", href: url }],
    meta: [
      { property: "og:url", content: url },
      ...(shareImage ? [
        { property: "og:image", content: `${SITE_ORIGIN}/og-image.jpg` },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: "Recorte — agenda, clientes, Clube de assinatura e financeiro para barbearias" },
        { name: "twitter:image", content: `${SITE_ORIGIN}/og-image.jpg` },
      ] : []),
    ],
  };
}

export const softwareApplication = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Recorte",
  description: APP_DESCRIPTION,
  url: SITE_ORIGIN,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "pt-BR",
};