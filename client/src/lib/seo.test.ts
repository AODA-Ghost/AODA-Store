import { describe, expect, it } from "vitest";
import { buildOrganizationSchema, buildProductSchema, getPageMeta } from "@/lib/seo";

describe("seo metadata", () => {
  it("builds product schema with essential commerce fields", () => {
    const schema = buildProductSchema({
      name: "T-shirt Bantu — Marfim",
      description: "T-shirt branca AODA com assinatura gráfica Bantu e corte essencial em algodão.",
      image: "/assets/product-12_bfe740e2.jpg",
      category: "T-shirts",
      price: 20000,
      url: "https://www.aoda-store.com/shop?focus=aoda-tee-bantu-marfim",
      sku: "aoda-tee-bantu-marfim",
    });

    expect(schema["@type"]).toBe("Product");
    expect(schema.name).toBe("T-shirt Bantu — Marfim");
    expect(schema.offers["@type"]).toBe("Offer");
    expect(schema.offers.priceCurrency).toBe("AOA");
  });

  it("builds organization schema and page metadata for category routes", () => {
    const organization = buildOrganizationSchema();
    const meta = getPageMeta({
      title: "Casacos | AODA",
      description: "Casacos AODA com presença, volume e silhueta contemporânea para vestir o teu dia.",
      canonical: "https://www.aoda-store.com/casacos",
    });

    expect(organization["@type"]).toBe("Organization");
    expect(meta.title).toContain("Casacos");
    expect(meta.canonical).toBe("https://www.aoda-store.com/casacos");
  });
});
