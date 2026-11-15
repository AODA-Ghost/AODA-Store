/** AODA Editorial Matéria Viva — dados de catálogo de fallback, extensíveis para o catálogo remoto. */
import { aodaAsset } from "@/lib/assets";

export type ProductCategory = string;

export type Product = {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  oldPrice?: number;
  image: string;
  tag: string;
  colors: string[];
  sizes: string[];
  description: string;
  gallery?: string[];
  stock?: number;
  lowStockThreshold?: number;
  active?: boolean;
};

export type CatalogCategory = {
  name: string;
  description: string;
  image: string;
};

const PRODUCT_CATEGORY_STORAGE_KEY = "aoda.product.categories.v1";

export const DEFAULT_PRODUCT_CATEGORIES: CatalogCategory[] = [
  { name: "T-shirts", description: "Algodão, gesto e presença.", image: aodaAsset("heroNature") },
  { name: "Casacos", description: "Silhuetas que ocupam espaço.", image: aodaAsset("capeEditorial") },
  { name: "Acessórios", description: "Detalhes que contam antes de falar.", image: aodaAsset("sacolasProduct3") },
  { name: "Objetos", description: "Peças para viver a marca fora do espelho.", image: aodaAsset("objectsDark") },
  { name: "Edições", description: "Pequenas séries. Grande presença.", image: aodaAsset("product9Editorial") },
];

export const categories: CatalogCategory[] = DEFAULT_PRODUCT_CATEGORIES;

export function normalizeCategoryName(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const compact = trimmed.replace(/[_]+/g, " ").replace(/\s+/g, " ");
  const normalized = compact.replace(/\s*-\s*/g, "-");
  return normalized.charAt(0).toUpperCase() + normalized.slice(1).toLowerCase();
}

function getDefaultCategoryImage(name: string) {
  const key = name.toLowerCase();
  if (key.includes("casaco")) return aodaAsset("capeEditorial");
  if (key.includes("objeto")) return aodaAsset("objectsDark");
  if (key.includes("acess")) return aodaAsset("sacolasProduct3");
  if (key.includes("edi")) return aodaAsset("product9Editorial");
  return aodaAsset("heroNature");
}

function getCategoryStorage() {
  if (typeof window !== "undefined" && "localStorage" in window) {
    return window.localStorage;
  }

  if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
    return globalThis.localStorage as Storage;
  }

  return null;
}

export function getCatalogCategories(): CatalogCategory[] {
  const storage = getCategoryStorage();
  if (!storage) {
    return DEFAULT_PRODUCT_CATEGORIES;
  }

  try {
    const raw = storage.getItem(PRODUCT_CATEGORY_STORAGE_KEY);
    if (!raw) return DEFAULT_PRODUCT_CATEGORIES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_PRODUCT_CATEGORIES;

    const byName = new Map<string, CatalogCategory>();
    DEFAULT_PRODUCT_CATEGORIES.forEach((category) => {
      byName.set(category.name.toLowerCase(), { ...category });
    });

    parsed.forEach((item) => {
      if (!item || typeof item !== "object") return;
      const candidate = item as { name?: unknown; description?: unknown; image?: unknown };
      const name = normalizeCategoryName(typeof candidate.name === "string" ? candidate.name : "");
      if (!name) return;
      byName.set(name.toLowerCase(), {
        name,
        description: typeof candidate.description === "string" && candidate.description.trim() ? candidate.description.trim() : `${name} da coleção AODA.`,
        image: typeof candidate.image === "string" && candidate.image.trim() ? candidate.image.trim() : getDefaultCategoryImage(name),
      });
    });

    return Array.from(byName.values());
  } catch {
    return DEFAULT_PRODUCT_CATEGORIES;
  }
}

export function persistCatalogCategories(categoriesToPersist: CatalogCategory[]) {
  const storage = getCategoryStorage();
  if (!storage) {
    return categoriesToPersist;
  }

  const next = categoriesToPersist
    .map((category) => ({
      name: normalizeCategoryName(category.name),
      description: category.description.trim(),
      image: category.image.trim(),
    }))
    .filter((category) => category.name.length > 0)
    .filter((category, index, list) => list.findIndex((item) => item.name.toLowerCase() === category.name.toLowerCase()) === index);

  storage.setItem(PRODUCT_CATEGORY_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function defineCatalogCategory(name: string, description?: string, image?: string) {
  const normalized = normalizeCategoryName(name);
  if (!normalized) return getCatalogCategories();

  const current = getCatalogCategories();
  const next = current.filter((category) => category.name.toLowerCase() !== normalized.toLowerCase());
  next.push({
    name: normalized,
    description: description?.trim() || `${normalized} da coleção AODA.`,
    image: image?.trim() || getDefaultCategoryImage(normalized),
  });

  return persistCatalogCategories(next);
}

export const fallbackProducts: Product[] = [
  { id: "aoda-tee-bantu-marfil", name: "T-shirt Bantu — Marfim", category: "T-shirts", price: 20000, stock: 18, image: aodaAsset("product12"), gallery: [aodaAsset("product12"), aodaAsset("heroNatureCatalog"), aodaAsset("photo3"), aodaAsset("product11")], tag: "Nova peça", colors: ["Marfim"], sizes: ["S", "M", "L", "XL"], description: "T-shirt branca AODA com assinatura gráfica Bantu e corte essencial em algodão." },
  { id: "aoda-tee-bantu-carvao", name: "T-shirt Bantu — Carvão", category: "T-shirts", price: 20500, stock: 16, image: aodaAsset("product10"), gallery: [aodaAsset("product10"), aodaAsset("photo2"), aodaAsset("photo3")], tag: "Nova peça", colors: ["Carvão", "Verde AODA"], sizes: ["S", "M", "L", "XL"], description: "T-shirt carvão com corte limpo e camada gráfica verde AODA." },
  { id: "aoda-polo-assinatura", name: "Polo Assinatura", category: "T-shirts", price: 24000, stock: 12, image: aodaAsset("photo6"), gallery: [aodaAsset("photo6"), aodaAsset("photo7"), aodaAsset("product8"), aodaAsset("product9"), aodaAsset("photo4")], tag: "Nova peça", colors: ["Carvão", "Branco"], sizes: ["S", "M", "L", "XL"], description: "Polo preto AODA de presença discreta, com acabamento contrastante." },
  { id: "aoda-tee-sombra", name: "T-shirt Sombra", category: "T-shirts", price: 21500, stock: 14, image: aodaAsset("photo8"), gallery: [aodaAsset("photo8"), aodaAsset("product5")], tag: "Edição visual", colors: ["Carvão", "Marfim"], sizes: ["S", "M", "L", "XL"], description: "T-shirt gráfica com composição de frente e costas em contraste." },
  { id: "aoda-tee-movimento-urbano", name: "T-shirt Movimento Urbano", category: "T-shirts", price: 22500, stock: 10, image: aodaAsset("product1"), gallery: [aodaAsset("product1"), aodaAsset("product2"), aodaAsset("product6"), aodaAsset("product3"), aodaAsset("heroUrban")], tag: "Arquivo urbano", colors: ["Carvão"], sizes: ["S", "M", "L", "XL"], description: "T-shirt AODA usada no ritmo da cidade e tratada como parte do arquivo vivo." },
  { id: "aoda-tee-movement", name: "T-shirt Movimento", category: "T-shirts", price: 18500, image: aodaAsset("tshirtTealFront"), gallery: [aodaAsset("tshirtTealFront"), aodaAsset("tshirtDuo"), aodaAsset("tshirtBacks")], tag: "Essencial", colors: ["Marfim", "Carvão"], sizes: ["XS", "S", "M", "L", "XL"], description: "Algodão pesado com corte solto e assinatura AODA em contraste." },
  { id: "aoda-cape-night", name: "Sacola-AODA", category: "Casacos", price: 42000, image: aodaAsset("capeEditorial"), tag: "Nova coleção", colors: ["Carvão"], sizes: ["Único"], description: "Casacos de volume escultural para construir a tua própria silhueta." },
  { id: "aoda-tee-tide", name: "T-shirt Maré", category: "T-shirts", price: 19800, oldPrice: 22500, image: aodaAsset("tshirtDuo"), gallery: [aodaAsset("tshirtDuo"), aodaAsset("tshirtTealFront")], tag: "Edição limitada", colors: ["Verde AODA", "Marfim"], sizes: ["S", "M", "L", "XL"], description: "Malha confortável, bordado discreto e cor que fica na memória." },
  { id: "aoda-pouch-object", name: "Sacolas Dark", category: "Acessórios", price: 12800, image: aodaAsset("sacolasProduct2"), tag: "Objeto diário", colors: ["Carvão", "Pedra"], sizes: ["Único"], description: "Uma Sacola de material tátil para os objetos que te acompanham." },
  { id: "aoda-home-piece", name: "Objeto Presença", category: "Objetos", price: 16500, image: aodaAsset("objectsDark"), tag: "AODA casa", colors: ["Preto"], sizes: ["Único"], description: "Uma pequena peça de coleção para guardar, expor ou oferecer." },
  { id: "aoda-tee-archive", name: "T-shirt Arquivo 01", category: "Edições", price: 24500, image: aodaAsset("tshirtBacks"), gallery: [aodaAsset("tshirtBacks"), aodaAsset("poloDuo")], tag: "Arquivo", colors: ["Carvão", "Areia"], sizes: ["S", "M", "L"], description: "Uma edição numerada que recupera um gesto gráfico da AODA." },
  { id: "aoda-scarf-line", name: "Sacola AODA", category: "Acessórios", price: 14200, image: aodaAsset("sacolasProduct1"), tag: "Novo", colors: ["Verde AODA", "Preto"], sizes: ["Único"], description: "Tecido leve e gráfico para mudar a leitura de qualquer conjunto." },
  { id: "aoda-art-series", name: "Série Estúdio 02", category: "Edições", price: 28500, image: aodaAsset("product9Editorial"), tag: "Série curta", colors: ["Carvão"], sizes: ["M", "L"], description: "Uma peça de edição curta para quem acompanha o ritmo do estúdio." },
];

export const formatKz = (value: number) => value > 0 ? new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", maximumFractionDigits: 0 }).format(value) : "Preço por definir";
