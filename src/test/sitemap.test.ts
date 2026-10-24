import { describe, expect, it } from "vitest";
import type { AnyRoute } from "@tanstack/react-router";
import { isSitemapRouteIncluded, sitemapXML } from "@/lib/sitemap";
import { SITE_ORIGIN } from "@/lib/seo";

describe("public sitemap", () => {
  it("uses the published origin without fabricated modification dates", () => {
    const xml = sitemapXML(SITE_ORIGIN, [{ path: "/" }, { path: "/entrar" }, { path: "/cadastro" }]);
    expect(xml).toContain("<loc>https://meurecorte.com.br/</loc>");
    expect(xml).toContain("<loc>https://meurecorte.com.br/entrar</loc>");
    expect(xml).toContain("<loc>https://meurecorte.com.br/cadastro</loc>");
    expect(xml).not.toContain("<lastmod>");
  });

  it("excludes descendants of the authenticated subtree", () => {
    const parent = { options: { staticData: { sitemap: "exclude-subtree" } } } as unknown as AnyRoute;
    const child = { isRoot: false, options: { staticData: { sitemap: true } }, parentRoute: parent } as unknown as AnyRoute;
    expect(isSitemapRouteIncluded(child)).toBe(false);
  });

  it("rejects paths that could point outside the published origin", () => {
    expect(() => sitemapXML(SITE_ORIGIN, [{ path: "//example.com/" }])).toThrow("Invalid sitemap path");
  });
});