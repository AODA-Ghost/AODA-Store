import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createInventoryProduct, createOrderWithInventory, listFavorites, listInventory, listLowStock, setInventoryStock, toggleFavorite, updateInventoryProduct, updateProfile } from "./db";
import { storagePut } from "./storage";
import { notifyOwner } from "./_core/notification";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { systemRouter } from "./_core/systemRouter";

const productInput = z.object({ name: z.string().trim().min(2).max(255), category: z.string().trim().min(2).max(80), image: z.string().trim().min(1), gallery: z.array(z.string().trim().min(1)).max(12), tag: z.string().trim().min(1).max(120), description: z.string().trim().min(2).max(3000), colors: z.array(z.string().trim().min(1).max(80)).min(1).max(20), sizes: z.array(z.string().trim().min(1).max(40)).min(1).max(20), price: z.number().int().min(0).max(100000000), stock: z.number().int().min(0).max(100000), lowStockThreshold: z.number().int().min(0).max(100000).optional() });
const orderInput = z.object({ paymentMethod: z.enum(["transfer", "cod"]), customerName: z.string().trim().min(3).max(255), customerEmail: z.string().trim().email().max(320), customerPhone: z.string().trim().min(7).max(64), shippingAddress: z.string().trim().min(6).max(1000), province: z.string().trim().min(2).max(120), municipality: z.string().trim().min(2).max(120), idempotencyKey: z.string().trim().min(1).max(128).optional(), items: z.array(z.object({ externalId: z.string().min(1).max(128), quantity: z.number().int().min(1).max(20), selectedSize: z.string().trim().min(1).max(40), selectedColor: z.string().trim().min(1).max(80) })).min(1).max(30) });

function detectImageMimeType(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "image/png";
  if (buffer.length >= 12 && buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 && buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) return "image/webp";
  return null;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => ctx.user),
    logout: protectedProcedure.mutation(() => ({ success: true } as const)),
    updateProfile: protectedProcedure.input(z.object({
      name: z.string().trim().min(2).max(120).optional(),
      email: z.string().trim().email().max(320).optional(),
      avatarUrl: z.string().trim().max(2048).optional().nullable(),
    })).mutation(async ({ ctx, input }) => {
      const profile = await updateProfile({
        id: ctx.user.id,
        name: input.name,
        email: input.email ?? ctx.user.email,
        avatarUrl: input.avatarUrl,
        role: ctx.user.role,
      });

      if (!profile) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível guardar o perfil." });
      }

      return profile;
    })
  }),
  favorites: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      try {
        return await listFavorites(ctx.user.id);
      } catch (error) {
        console.error("[Favorites] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível carregar favoritos. Tente novamente mais tarde."
        });
      }
    }),
    toggle: protectedProcedure.input(z.object({ externalId: z.string().min(1).max(128) })).mutation(async ({ ctx, input }) => {
      try {
        return await toggleFavorite(ctx.user.id, input.externalId);
      } catch (error) {
        console.error("[Toggle Favorite] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível alterar favorito. Tente novamente mais tarde."
        });
      }
    })
  }),
  inventory: router({
    list: publicProcedure.query(async () => {
      try {
        return await listInventory();
      } catch (error) {
        console.error("[Inventory List] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Catálogo indisponível temporariamente."
        });
      }
    }),
    lowStock: adminProcedure.query(async () => {
      try {
        return await listLowStock();
      } catch (error) {
        console.error("[Low Stock] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível carregar itens com stock baixo."
        });
      }
    }),
    create: adminProcedure.input(productInput).mutation(async ({ input }) => {
      try {
        return await createInventoryProduct(input);
      } catch (error) {
        console.error("[Create Product] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível criar o produto."
        });
      }
    }),
    update: adminProcedure.input(z.object({ externalId: z.string().min(1).max(128), product: productInput })).mutation(async ({ input }) => {
      try {
        return await updateInventoryProduct(input.externalId, input.product);
      } catch (error) {
        console.error("[Update Product] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível atualizar o produto."
        });
      }
    }),
    setStock: adminProcedure.input(z.object({ externalId: z.string().min(1).max(128), stock: z.number().int().min(0).max(100000) })).mutation(async ({ input }) => {
      try {
        return await setInventoryStock(input.externalId, input.stock);
      } catch (error) {
        console.error("[Set Stock] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível atualizar o stock."
        });
      }
    }),
    uploadImage: adminProcedure.input(z.object({ fileName: z.string().min(1).max(255), mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]), base64: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      const data = Buffer.from(input.base64, "base64");
      if (!data.length || data.length > 10 * 1024 * 1024) throw new TRPCError({ code: "BAD_REQUEST", message: "Cada imagem pode ter, no máximo, 10 MB." });
      const actualType = detectImageMimeType(data);
      if (!actualType || actualType !== input.mimeType) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "O ficheiro não é uma imagem válida JPEG, PNG ou WebP." });
      }
      const safeBaseName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "upload";
      const safeName = safeBaseName.length > 120 ? `${safeBaseName.slice(0, 120)}.png` : safeBaseName;
      try {
        return await storagePut(`products/${ctx.user.id}/${Date.now()}-${safeName}`, data, input.mimeType);
      } catch (error) {
        console.error("[Upload Image] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível fazer upload da imagem."
        });
      }
    })
  }),
  orders: router({
    create: publicProcedure.input(orderInput).mutation(async ({ ctx, input }) => {
      try {
        const order = await createOrderWithInventory(ctx.user?.id || null, input);
        if (order.newlyLowStock.length) {
          try {
            await notifyOwner({
              title: "AODA / alerta de stock baixo",
              content: `${order.newlyLowStock.map(item => `${item.name}: ${item.stock} un.`).join(" · ")} após a encomenda ${order.orderNumber}.`
            });
          } catch (error) {
            console.warn("[Inventory] Owner notification unavailable:", error);
          }
        }
        return order;
      } catch (error) {
        console.error("[Create Order] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível processar a encomenda. Tente novamente."
        });
      }
    })
  })
});

export type AppRouter = typeof appRouter;
