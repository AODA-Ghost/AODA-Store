import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PRODUCT_CATEGORIES, getCatalogCategories, normalizeCategoryName, persistCatalogCategories } from "./catalog";
import { categorySlug } from "../../../server/db";

describe("catalog categories", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", {
      store: {} as Record<string, string>,
      getItem(key: string) { return this.store[key] ?? null; },
      setItem(key: string, value: string) { this.store[key] = value; },
      removeItem(key: string) { delete this.store[key]; },
      clear() { this.store = {}; },
    });
  });

  it("normaliza um nome de categoria e remove espaços duplicados", () => {
    expect(normalizeCategoryName("  nova   categoria  ")).toBe("Nova categoria");
    expect(normalizeCategoryName("t-shirts")).toBe("T-shirts");
  });

  it("gera slugs limpos a partir do nome da categoria", () => {
    expect(categorySlug("T-shirts")).toBe("t-shirts");
    expect(categorySlug("Casacos")).toBe("casacos");
    expect(categorySlug("Acessórios")).toBe("acessorios");
    expect(categorySlug("Objetos")).toBe("objetos");
    expect(categorySlug("Edições")).toBe("edicoes");
    expect(categorySlug("Coleção Especial")).toBe("colecao-especial");
  });

  it("mantém exactamente as cinco categorias oficiais", () => {
    const categoryNames = DEFAULT_PRODUCT_CATEGORIES.map((c) => c.name);
    expect(categoryNames).toEqual(["T-shirts", "Casacos", "Acessórios", "Objetos", "Edições"]);
  });

  it("mantém as categorias padrão quando não há categorias personalizadas", () => {
    expect(getCatalogCategories()).toEqual(DEFAULT_PRODUCT_CATEGORIES);
  });

  it("adiciona categoria personalizada e persiste em localStorage", () => {
    persistCatalogCategories([{ name: "Acessórios de Casa", description: "Objetos para o lar", image: "/assets/custom.jpg" }]);

    const categories = getCatalogCategories();
    expect(categories.some((category) => category.name === "Acessórios de casa")).toBe(true);
    expect((globalThis as typeof globalThis & { localStorage: { store: Record<string, string> } }).localStorage.store["aoda.product.categories.v1"]).toContain("Acessórios de casa");
  });
});
