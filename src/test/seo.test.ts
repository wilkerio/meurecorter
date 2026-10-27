import { describe, expect, it } from "vitest";
import { pageURL, softwareApplication } from "@/lib/seo";

describe("custom-domain page identities", () => {
  it("keeps homepage on the custom domain", () => {
    expect(pageURL("/")).toBe("https://meurecorte.com.br/");
  });
  it("keeps individual pages self-referencing on the custom domain", () => {
    expect(pageURL("/b/minha-barbearia")).toBe("https://meurecorte.com.br/b/minha-barbearia");
  });
  it("rejects external destinations", () => {
    expect(() => pageURL("//example.com/")).toThrow();
  });
  it("describes the real app without fabricated ratings", () => {
    expect(softwareApplication.url).toBe("https://meurecorte.com.br");
    expect(softwareApplication.applicationCategory).toBe("BusinessApplication");
    expect(softwareApplication).not.toHaveProperty("aggregateRating");
  });
});