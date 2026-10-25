import postgres from "postgres";
import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { categories, favorites, inventoryProducts, orderItems, orders, profiles, type InventoryProduct, type Order, type OrderItem, type OrderStatus, type Profile } from "../drizzle/schema";
import { aggregateRequestedQuantities } from "./inventoryUtils";
import { canTransition } from "./orderRules";

type Db = NonNullable<ReturnType<typeof getDb>>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type AnyQuery = Db | Tx;

let _db: ReturnType<typeof drizzle> | null = null;
let _connectionError: Error | null = null;

export function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      const connection = postgres(process.env.DATABASE_URL, {
        max: 5,
        prepare: false,
        statement_timeout: 30000,
        onnotice: () => {},
      } as any);
      
      _db = drizzle(connection);
      
      // Test connection
      connection`SELECT 1`.catch((error) => {
        _connectionError = error as Error;
        const code = error && typeof error === "object" && "code" in error ? String((error as { code?: string }).code) : undefined;
        console.warn("[DB Warning] Banco de dados indisponível:", code ?? error);
      });
    } catch (error) {
      _connectionError = error as Error;
      console.error("[DB Init Error]", error);
      return null;
    }
  }
  return _db;
}

export function getConnectionError() {
  return _connectionError;
}
async function requireDb() { const db = getDb(); if (!db) throw new Error("A base de dados não está disponível. Configure DATABASE_URL."); return db; }

type SeedProduct = { externalId: string; name: string; category: string; image: string; price: number; stock: number; tag?: string; description?: string; colors?: string[]; sizes?: string[] };
const seed = (product: SeedProduct) => ({ ...product, tag: product.tag || "AODA", description: product.description || `Peça AODA — ${product.name}.`, galleryJson: JSON.stringify([product.image]), colorsJson: JSON.stringify(product.colors || ["AODA"]), sizesJson: JSON.stringify(product.sizes || ["Único"]) });
const image = (name: string) => `/assets/${name}`;
function defaultCategoryImage(name: string) {
  const key = name.toLowerCase();
  if (key.includes("casaco")) return image("aoda-cape-editorial_d68e7b41.jpg");
  if (key.includes("objeto")) return image("objects-aoda-dark.jpg");
  if (key.includes("acess")) return image("Sacolas-product-4-3.jpg");
  if (key.includes("edi")) return image("casacos-product-9.jpg");
  return image("hero_nature_73790e3c.jpg");
}
export function normalizeCategoryName(value: string) {
  const trimmed = value.trim().replace(/[_\s]+/g, " ");
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}
export function categorySlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 90) || "categoria";
}
const DEFAULT_CATEGORY_SEED = [
  { name: "T-shirts", slug: "t-shirts", description: "Algodão, gesto e presença.", image: image("hero_nature_73790e3c.jpg") },
  { name: "Casacos", slug: "casacos", description: "Silhuetas que ocupam espaço.", image: image("aoda-cape-editorial_d68e7b41.jpg") },
  { name: "Acessórios", slug: "acessorios", description: "Detalhes que contam antes de falar.", image: image("Sacolas-product-4-3.jpg") },
  { name: "Objetos", slug: "objetos", description: "Peças para viver a marca fora do espelho.", image: image("objects-aoda-dark.jpg") },
  { name: "Edições", slug: "edicoes", description: "Pequenas séries. Grande presença.", image: image("casacos-product-9.jpg") },
];
const inventorySeed = [
  seed({ externalId: "aoda-tee-bantu-marfil", name: "T-shirt Bantu — Marfim", category: "T-shirts", image: image("product-12_bfe740e2.jpg"), price: 20000, stock: 18, tag: "Nova peça", colors: ["Marfim"], sizes: ["S", "M", "L", "XL"] }),
  seed({ externalId: "aoda-tee-bantu-carvao", name: "T-shirt Bantu — Carvão", category: "T-shirts", image: image("product-10_47d61e8f.jpg"), price: 20500, stock: 16, tag: "Nova peça", colors: ["Carvão", "Verde AODA"], sizes: ["S", "M", "L", "XL"] }),
  seed({ externalId: "aoda-polo-assinatura", name: "Polo Assinatura", category: "T-shirts", image: image("photo_6_2026-06-22_22-55-12_7872ff57.jpg"), price: 24000, stock: 12, tag: "Nova peça", colors: ["Carvão", "Branco"], sizes: ["S", "M", "L", "XL"] }),
  seed({ externalId: "aoda-tee-sombra", name: "T-shirt Sombra", category: "T-shirts", image: image("photo_8_2026-06-22_22-55-12_9b6ac5a2.jpg"), price: 21500, stock: 14, tag: "Edição visual", colors: ["Carvão", "Marfim"], sizes: ["S", "M", "L", "XL"] }),
  seed({ externalId: "aoda-tee-movimento-urbano", name: "T-shirt Movimento Urbano", category: "T-shirts", image: image("product-1_90833847.jpg"), price: 22500, stock: 10, tag: "Arquivo urbano", colors: ["Carvão"], sizes: ["S", "M", "L", "XL"] }),
  seed({ externalId: "aoda-tee-movement", name: "T-shirt Movimento", category: "T-shirts", image: image("tshirt-teal-front_4011e20e.jpg"), price: 18500, stock: 24, tag: "Essencial", colors: ["Marfim", "Carvão"], sizes: ["XS", "S", "M", "L", "XL"] }),
  seed({ externalId: "aoda-cape-night", name: "Casacos-Ghosts", category: "Casacos", image: image("aoda-cape-editorial_d68e7b41.jpg"), price: 42000, stock: 7, tag: "Nova coleção", colors: ["Carvão"] }),
  seed({ externalId: "aoda-tee-tide", name: "T-shirt Maré", category: "T-shirts", image: image("tshirt-duo_89ed3832.jpg"), price: 19800, stock: 16, tag: "Edição limitada", colors: ["Verde AODA", "Marfim"], sizes: ["S", "M", "L", "XL"] }),
  seed({ externalId: "aoda-pouch-object", name: "Sacola Dark", category: "Acessórios", image: image("sacolas-product-4-2.jpg"), price: 12800, stock: 11, tag: "Objeto diário", colors: ["Carvão", "Pedra"] }),
  seed({ externalId: "aoda-home-piece", name: "Objeto Presença", category: "Objetos", image: image("objects-aoda-dark.jpg"), price: 16500, stock: 5, tag: "AODA casa", colors: ["Preto"] }),
  seed({ externalId: "aoda-tee-archive", name: "T-shirt Arquivo 01", category: "Edições", image: image("tshirt-backs_40d2e509.jpg"), price: 24500, stock: 4, tag: "Arquivo", colors: ["Carvão", "Areia"], sizes: ["S", "M", "L"] }),
  seed({ externalId: "aoda-scarf-line", name: "Sacola AODA", category: "Acessórios", image: image("sacolas-product-4-1.jpg"), price: 14200, stock: 8, tag: "Novo", colors: ["Verde AODA", "Preto"] }),
  seed({ externalId: "aoda-art-series", name: "Série Estúdio 02", category: "Edições", image: image("casacos-product-9.jpg"), price: 28500, stock: 6, tag: "Série curta", colors: ["Carvão"], sizes: ["M", "L"] }),
];

export async function upsertProfile(input: { id: string; name?: string; email: string; role?: "client" | "admin" }): Promise<Profile | undefined> { const db = getDb(); if (!db) return undefined; const result = await db.insert(profiles).values({ id: input.id, name: input.name || "Cliente AODA", email: input.email, role: input.role || "client" }).onConflictDoUpdate({ target: profiles.id, set: { name: input.name || "Cliente AODA", email: input.email, updatedAt: new Date() } }).returning(); return result[0]; }
export async function updateProfile(input: { id: string; name?: string; email?: string; avatarUrl?: string | null; role?: "client" | "admin" }): Promise<Profile | undefined> { const db = await requireDb(); const previous = await getProfile(input.id) ?? { id: input.id, name: "Cliente AODA", email: "", role: input.role || "client", avatarUrl: null, createdAt: new Date(), updatedAt: new Date() };
  const nextName = input.name?.trim() || previous.name || "Cliente AODA";
  const nextEmail = input.email?.trim() || previous.email || "";
  const nextAvatar = input.avatarUrl !== undefined ? (input.avatarUrl?.trim() || null) : previous.avatarUrl ?? null;
  const result = await db.update(profiles).set({ name: nextName, email: nextEmail, avatarUrl: nextAvatar, role: input.role || previous.role || "client", updatedAt: new Date() }).where(eq(profiles.id, input.id)).returning();
  return result[0] ?? (await upsertProfile({ id: input.id, name: nextName, email: nextEmail, role: input.role || previous.role || "client" })); }
export async function getProfile(id: string) { const db = getDb(); if (!db) return undefined; return (await db.select().from(profiles).where(eq(profiles.id, id)).limit(1))[0]; }
function parseStringArray(value: string | null, fallback: string[]) { try { const parsed: unknown = value ? JSON.parse(value) : fallback; return Array.isArray(parsed) && parsed.every(item => typeof item === "string") ? parsed : fallback; } catch { return fallback; } }
function serializeProduct(product: InventoryProduct) { return { id: product.id, externalId: product.externalId, name: product.name, category: product.category, categoryId: product.categoryId, image: product.image || "/aoda-favicon.png", gallery: parseStringArray(product.galleryJson, product.image ? [product.image] : []), tag: product.tag, description: product.description, colors: parseStringArray(product.colorsJson, ["AODA"]), sizes: parseStringArray(product.sizesJson, ["Único"]), price: product.price, stock: product.stock, lowStockThreshold: product.lowStockThreshold }; }
export type CatalogProductInput = { name: string; category: string; image: string; gallery: string[]; tag: string; description: string; colors: string[]; sizes: string[]; price: number; stock: number; lowStockThreshold?: number };
function fallbackCatalogProducts() {
  return inventorySeed.map((product, index) => ({
    id: String(index),
    externalId: product.externalId,
    name: product.name,
    category: product.category,
    image: product.image || "/aoda-favicon.png",
    gallery: [product.image],
    tag: product.tag || "AODA",
    description: product.description || `Peça AODA — ${product.name}.`,
    colors: product.colors || ["AODA"],
    sizes: product.sizes || ["Único"],
    price: product.price,
    stock: product.stock,
    lowStockThreshold: 5,
  }));
}

async function uniqueCategorySlug(db: Db, base: string) {
  let slug = base;
  let suffix = 2;
  while ((await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).limit(1)).length) {
    slug = `${base.slice(0, 94)}-${suffix++}`;
  }
  return slug;
}
async function syncInventoryCategoryLinks(db: Db) {
  await db.execute(sql`update "inventory_products" as product set "category_id" = category."id" from "categories" as category where product."category_id" is null and lower(product."category") = lower(category."name")`);
}
async function resolveCategoryId(db: AnyQuery, categoryName: string) {
  const normalized = categoryName.trim().toLowerCase();
  if (!normalized) return null;
  const row = (await db.select({ id: categories.id }).from(categories).where(sql`lower(${categories.name}) = ${normalized}`).limit(1))[0];
  return row?.id ?? null;
}
export async function ensureCategorySeed() {
  const db = getDb();
  if (!db) return;
  for (const category of DEFAULT_CATEGORY_SEED) {
    await db.insert(categories).values(category).onConflictDoNothing({ target: categories.name });
  }
}
export type CategoryInput = { name: string; description?: string; image?: string; active?: boolean };
export async function listCategories(options: { includeInactive?: boolean } = {}) {
  await ensureCategorySeed();
  const db = await requireDb();
  const rows = await db.select().from(categories).where(options.includeInactive ? undefined : eq(categories.active, true)).orderBy(asc(categories.createdAt), asc(categories.name));
  return rows.map(category => ({ id: category.id, name: category.name, slug: category.slug, description: category.description, image: category.image || defaultCategoryImage(category.name), active: category.active, createdAt: category.createdAt, updatedAt: category.updatedAt }));
}
export async function createCategory(input: CategoryInput) {
  const db = await requireDb();
  const name = normalizeCategoryName(input.name);
  if (name.length < 2) throw new Error("O nome da categoria tem de ter pelo menos 2 caracteres.");
  const duplicate = (await db.select({ id: categories.id }).from(categories).where(sql`lower(${categories.name}) = ${name.toLowerCase()}`).limit(1))[0];
  if (duplicate) throw new Error("Já existe uma categoria com este nome.");
  const slug = await uniqueCategorySlug(db, categorySlug(name));
  try {
    const result = await db.insert(categories).values({
      name,
      slug,
      description: input.description?.trim() || `${name} da coleção AODA.`,
      image: input.image?.trim() || defaultCategoryImage(name),
      active: input.active ?? true,
    }).returning();
    return result[0];
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String((error as { code?: string }).code) : undefined;
    if (code === "23505") throw new Error("Já existe uma categoria com este nome.");
    throw error;
  }
}
export async function updateCategory(id: string, input: Partial<CategoryInput>) {
  const db = await requireDb();
  const current = (await db.select().from(categories).where(eq(categories.id, id)).limit(1))[0];
  if (!current) throw new Error("Categoria não encontrada.");
  const name = input.name !== undefined ? normalizeCategoryName(input.name) : current.name;
  if (name.length < 2) throw new Error("O nome da categoria tem de ter pelo menos 2 caracteres.");
  if (name.toLowerCase() !== current.name.toLowerCase()) {
    const duplicate = (await db.select({ id: categories.id }).from(categories).where(and(sql`lower(${categories.name}) = ${name.toLowerCase()}`, sql`${categories.id} <> ${id}`)).limit(1))[0];
    if (duplicate) throw new Error("Já existe uma categoria com este nome.");
  }
  const slug = name.toLowerCase() === current.name.toLowerCase() ? current.slug : await uniqueCategorySlug(db, categorySlug(name));
  const updated = await db.update(categories).set({
    name,
    slug,
    description: input.description !== undefined ? input.description.trim() : current.description,
    image: input.image !== undefined ? (input.image.trim() || defaultCategoryImage(name)) : current.image,
    active: input.active ?? current.active,
    updatedAt: new Date(),
  }).where(eq(categories.id, id)).returning();
  if (name !== current.name) {
    await db.update(inventoryProducts).set({ category: name, updatedAt: new Date() }).where(eq(inventoryProducts.categoryId, id));
  }
  return updated[0];
}
export async function ensureInventorySeed() { const db = getDb(); if (!db) return; try { await ensureCategorySeed(); } catch (error) { console.warn("[Categories] Seed indisponível:", error); } for (const product of inventorySeed) await db.insert(inventoryProducts).values(product).onConflictDoUpdate({ target: inventoryProducts.externalId, set: { name: product.name, category: product.category, image: product.image, galleryJson: product.galleryJson, tag: product.tag, description: product.description, colorsJson: product.colorsJson, sizesJson: product.sizesJson, price: product.price } }); try { await syncInventoryCategoryLinks(db); } catch (error) { console.warn("[Categories] Ligação de produtos indisponível:", error); } }
export async function listInventory() {
  try {
    await ensureInventorySeed();
    const db = await requireDb();
    return (await db.select().from(inventoryProducts).where(eq(inventoryProducts.active, true))).map(serializeProduct);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/EAI_AGAIN|ENOTFOUND|getaddrinfo|ECONNREFUSED|fetch failed/i.test(message)) {
      console.warn("[Inventory] Banco temporariamente indisponível. Usando fallback em memória.", message);
      return fallbackCatalogProducts();
    }
    throw error;
  }
}
export async function listLowStock() { await ensureInventorySeed(); const db = await requireDb(); return (await db.select().from(inventoryProducts).where(and(eq(inventoryProducts.active, true), lte(inventoryProducts.stock, inventoryProducts.lowStockThreshold)))).map(serializeProduct); }
export async function createInventoryProduct(input: CatalogProductInput) { const db = await requireDb(); const externalId = `aoda-${input.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 90)}-${crypto.randomUUID().slice(0, 6)}`; const categoryId = await resolveCategoryId(db, input.category).catch(() => null); await db.insert(inventoryProducts).values({ externalId, name: input.name, category: input.category, categoryId, image: input.image, galleryJson: JSON.stringify(input.gallery), tag: input.tag, description: input.description, colorsJson: JSON.stringify(input.colors), sizesJson: JSON.stringify(input.sizes), price: input.price, stock: input.stock, lowStockThreshold: input.lowStockThreshold || 5 }); return externalId; }
export async function updateInventoryProduct(externalId: string, input: CatalogProductInput) { const db = await requireDb(); const categoryId = await resolveCategoryId(db, input.category).catch(() => null); const result = await db.update(inventoryProducts).set({ name: input.name, category: input.category, categoryId, image: input.image, galleryJson: JSON.stringify(input.gallery), tag: input.tag, description: input.description, colorsJson: JSON.stringify(input.colors), sizesJson: JSON.stringify(input.sizes), price: input.price, stock: input.stock, lowStockThreshold: input.lowStockThreshold || 5, updatedAt: new Date() }).where(eq(inventoryProducts.externalId, externalId)).returning({ id: inventoryProducts.id }); if (!result.length) throw new Error("A peça não existe no inventário do estúdio."); }
export async function setInventoryStock(externalId: string, stock: number) { const db = await requireDb(); const result = await db.update(inventoryProducts).set({ stock, updatedAt: new Date() }).where(eq(inventoryProducts.externalId, externalId)).returning({ id: inventoryProducts.id }); if (!result.length) throw new Error("A peça não existe no inventário do estúdio."); }
export async function listFavorites(userId: string) { const db = await requireDb(); const rows = await db.select({ externalId: inventoryProducts.externalId }).from(favorites).innerJoin(inventoryProducts, eq(favorites.productId, inventoryProducts.id)).where(eq(favorites.userId, userId)); return rows.map(row => row.externalId); }
export async function toggleFavorite(userId: string, externalId: string) { const db = await requireDb(); const product = (await db.select({ id: inventoryProducts.id }).from(inventoryProducts).where(eq(inventoryProducts.externalId, externalId)).limit(1))[0]; if (!product) throw new Error("Produto não encontrado."); const existing = (await db.select({ id: favorites.id }).from(favorites).where(and(eq(favorites.userId, userId), eq(favorites.productId, product.id))).limit(1))[0]; if (existing) await db.delete(favorites).where(eq(favorites.id, existing.id)); else await db.insert(favorites).values({ userId, productId: product.id }); return listFavorites(userId); }
export type OrderRequest = { paymentMethod: "transfer" | "cod"; customerName: string; customerEmail: string; customerPhone: string; shippingAddress: string; province: string; municipality: string; idempotencyKey?: string; items: { externalId: string; quantity: number; selectedSize: string; selectedColor: string }[] };

const idempotencyCache = new Map<string, { orderId: string; orderNumber: string; subtotal: number; shippingFee: number; total: number; newlyLowStock: { name: string; stock: number }[]; inserted: boolean; expiresAt: number }>();

export async function createOrderWithInventory(userId: string | null, input: OrderRequest) { await ensureInventorySeed(); const db = await requireDb(); const requested = aggregateRequestedQuantities(input.items); if (!requested.length) throw new Error("A encomenda não contém produtos.");
  const idempotencyKey = input.idempotencyKey?.trim();
  if (idempotencyKey) {
    const cached = idempotencyCache.get(idempotencyKey.toLowerCase());
    if (cached && Date.now() < cached.expiresAt) {
      return cached;
    }
  }

  try {
    return await db.transaction(async tx => {
      if (idempotencyKey) {
        const existing = (await tx.select().from(orders).where(eq(orders.idempotencyKey, idempotencyKey.toLowerCase())).limit(1))[0];
        if (existing) {
          return { orderId: existing.id, orderNumber: existing.orderNumber, subtotal: existing.subtotal, shippingFee: existing.shippingFee, total: existing.total, newlyLowStock: [], inserted: false };
        }
      }

      const externalIds = requested.map(item => item.externalId);
      const products = await tx.select().from(inventoryProducts).where(and(inArray(inventoryProducts.externalId, externalIds), eq(inventoryProducts.active, true)));
      if (products.length !== externalIds.length) throw new Error("Uma ou mais peças já não estão disponíveis.");
      const byId = new Map(products.map(product => [product.externalId, product]));
      const newlyLowStock: { name: string; stock: number }[] = [];
      for (const line of requested) {
        const product = byId.get(line.externalId)!;
        const nextStock = product.stock - line.quantity;
        if (product.stock > product.lowStockThreshold && nextStock <= product.lowStockThreshold) newlyLowStock.push({ name: product.name, stock: nextStock });
        const result = await tx.update(inventoryProducts).set({ stock: sql`${inventoryProducts.stock} - ${line.quantity}`, updatedAt: new Date() }).where(and(eq(inventoryProducts.id, product.id), gte(inventoryProducts.stock, line.quantity))).returning({ id: inventoryProducts.id });
        if (!result.length) throw new Error(`${product.name} já não tem stock suficiente.`);
      }
      const subtotal = requested.reduce((sum, line) => sum + (byId.get(line.externalId)?.price || 0) * line.quantity, 0);
      const shippingFee = 1800;
      const orderNumber = `AODA-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const inserted = await tx.insert(orders).values({ orderNumber, userId, idempotencyKey: idempotencyKey?.toLowerCase() || null, paymentMethod: input.paymentMethod, customerName: input.customerName, customerEmail: input.customerEmail, customerPhone: input.customerPhone, shippingAddress: input.shippingAddress, province: input.province, municipality: input.municipality, subtotal, shippingFee, total: subtotal + shippingFee }).returning({ id: orders.id });
      const orderId = inserted[0].id;
      await tx.insert(orderItems).values(input.items.map(line => { const product = byId.get(line.externalId)!; return { orderId, inventoryProductId: product.id, productName: product.name, unitPrice: product.price, quantity: line.quantity, selectedSize: line.selectedSize, selectedColor: line.selectedColor }; }));
      const result = { orderId, orderNumber, subtotal, shippingFee, total: subtotal + shippingFee, newlyLowStock, inserted: true };
      if (idempotencyKey) { idempotencyCache.set(idempotencyKey.toLowerCase(), { ...result, inserted: false, expiresAt: Date.now() + 15 * 60 * 1000 }); }
      return result;
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const code = typeof error === "object" && error && "code" in error ? String((error as { code?: string }).code) : undefined;
    if (idempotencyKey && code === "23505") {
      const existing = (await db.select().from(orders).where(eq(orders.idempotencyKey, idempotencyKey.toLowerCase())).limit(1))[0];
      if (existing) {
        return { orderId: existing.id, orderNumber: existing.orderNumber, subtotal: existing.subtotal, shippingFee: existing.shippingFee, total: existing.total, newlyLowStock: [], inserted: false };
      }
    }
    throw new Error(message);
  }
}

function serializeOrder(order: Order, items: OrderItem[]) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentProofPath: order.paymentProofPath,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    shippingAddress: order.shippingAddress,
    province: order.province,
    municipality: order.municipality,
    subtotal: order.subtotal,
    shippingFee: order.shippingFee,
    total: order.total,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: items.map(item => ({ id: item.id, inventoryProductId: item.inventoryProductId, productName: item.productName, unitPrice: item.unitPrice, quantity: item.quantity, selectedSize: item.selectedSize, selectedColor: item.selectedColor })),
  };
}

async function loadOrderItems(q: AnyQuery, orderIds: string[]) {
  const map = new Map<string, OrderItem[]>();
  if (!orderIds.length) return map;
  const rows = await q.select().from(orderItems).where(inArray(orderItems.orderId, orderIds));
  for (const row of rows) {
    const list = map.get(row.orderId) ?? [];
    list.push(row);
    map.set(row.orderId, list);
  }
  return map;
}

export type OrderListInput = { page?: number; limit?: number; status?: OrderStatus };

export async function listOrdersForUser(userId: string) {
  const db = await requireDb();
  const rows = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  const items = await loadOrderItems(db, rows.map(order => order.id));
  return rows.map(order => serializeOrder(order, items.get(order.id) ?? []));
}

export async function listOrdersForAdmin(input: OrderListInput = {}) {
  const db = await requireDb();
  const page = Math.max(1, Math.trunc(input.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.trunc(input.limit ?? 30)));
  const where = input.status ? eq(orders.status, input.status) : undefined;
  const [rows, counts] = await Promise.all([
    db.select().from(orders).where(where).orderBy(desc(orders.createdAt)).limit(limit).offset((page - 1) * limit),
    db.select({ count: sql<number>`count(*)::int` }).from(orders).where(where),
  ]);
  const items = await loadOrderItems(db, rows.map(order => order.id));
  return { orders: rows.map(order => serializeOrder(order, items.get(order.id) ?? [])), total: counts[0]?.count ?? 0, page, limit };
}

export async function getOrderById(orderId: string): Promise<Order | undefined> {
  const db = await requireDb();
  return (await db.select().from(orders).where(eq(orders.id, orderId)).limit(1))[0];
}

export async function setPaymentProofPath(orderId: string, path: string) {
  const db = await requireDb();
  const result = await db.update(orders).set({ paymentProofPath: path, updatedAt: new Date() }).where(eq(orders.id, orderId)).returning({ id: orders.id });
  if (!result.length) throw new Error("Encomenda não encontrada.");
}

export async function getOrderStats() {
  const db = await requireDb();
  const [row] = await db.select({
    totalOrders: sql<number>`count(*)::int`,
    pendingOrders: sql<number>`count(*) filter (where status = 'pending')::int`,
    totalRevenue: sql<number>`coalesce(sum(case when status <> 'cancelled' then total else 0 end), 0)::int`,
    monthlyRevenue: sql<number>`coalesce(sum(case when status <> 'cancelled' and created_at >= date_trunc('month', current_date) then total else 0 end), 0)::int`,
  }).from(orders);

  return {
    totalOrders: Number(row?.totalOrders ?? 0),
    pendingOrders: Number(row?.pendingOrders ?? 0),
    totalRevenue: Number(row?.totalRevenue ?? 0),
    monthlyRevenue: Number(row?.monthlyRevenue ?? 0),
  };
}

export async function updateOrderStatus(orderId: string, nextStatus: OrderStatus) {
  const db = await requireDb();
  return db.transaction(async tx => {
    const current = (await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1).for("update"))[0];
    if (!current) throw new Error("Encomenda não encontrada.");
    if (!canTransition(current.status, nextStatus)) throw new Error(`Transição inválida: ${current.status} → ${nextStatus}.`);
    const items = (await loadOrderItems(tx, [orderId])).get(orderId) ?? [];
    if (nextStatus === "cancelled") {
      for (const item of items) {
        await tx.update(inventoryProducts).set({ stock: sql`${inventoryProducts.stock} + ${item.quantity}`, updatedAt: new Date() }).where(eq(inventoryProducts.id, item.inventoryProductId));
      }
    }
    const updated = (await tx.update(orders).set({ status: nextStatus, updatedAt: new Date() }).where(eq(orders.id, orderId)).returning())[0];
    return serializeOrder(updated, items);
  });
}
