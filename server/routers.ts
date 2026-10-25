import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createCategory, createInventoryProduct, createOrderWithInventory, getOrderById, getOrderStats, listCategories, listFavorites, listInventory, listLowStock, listOrdersForAdmin, listOrdersForUser, setInventoryStock, setPaymentProofPath, toggleFavorite, updateCategory, updateInventoryProduct, updateOrderStatus, updateProfile } from "./db";
import { deletePaymentProof, paymentProofSignedUrl, storagePut, storagePutProof } from "./storage";
import { notifyOwner } from "./_core/notification";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { systemRouter } from "./_core/systemRouter";
import { canUploadProof, canViewProof } from "./orderRules";

const productInput = z.object({ name: z.string().trim().min(2).max(255), category: z.string().trim().min(2).max(80), image: z.string().trim().min(1), gallery: z.array(z.string().trim().min(1)).max(12), tag: z.string().trim().min(1).max(120), description: z.string().trim().min(2).max(3000), colors: z.array(z.string().trim().min(1).max(80)).min(1).max(20), sizes: z.array(z.string().trim().min(1).max(40)).min(1).max(20), price: z.number().int().min(0).max(100000000), stock: z.number().int().min(0).max(100000), lowStockThreshold: z.number().int().min(0).max(100000).optional() });
const categoryInput = z.object({ name: z.string().trim().min(2).max(80), description: z.string().trim().max(1000).optional(), image: z.string().trim().max(2048).optional(), active: z.boolean().optional() });
const categoryUpdateInput = z.object({ id: z.string().uuid(), name: z.string().trim().min(2).max(80).optional(), description: z.string().trim().max(1000).optional(), image: z.string().trim().max(2048).optional(), active: z.boolean().optional() });
function categoryError(error: unknown): TRPCError {
  if (error instanceof Error && error.message.startsWith("Já existe uma categoria")) return new TRPCError({ code: "CONFLICT", message: error.message });
  if (error instanceof Error && error.message.startsWith("Categoria não encontrada")) return new TRPCError({ code: "NOT_FOUND", message: error.message });
  return new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível guardar a categoria. Tente novamente." });
}
export const orderInput = z.object({ paymentMethod: z.enum(["transfer", "cod"]), customerName: z.string().trim().min(3).max(255), customerEmail: z.string().trim().email().max(320), customerPhone: z.string().trim().min(7).max(64), shippingAddress: z.string().trim().min(6).max(1000), province: z.string().trim().min(2).max(120), municipality: z.string().trim().min(2).max(120), idempotencyKey: z.string().trim().min(1).max(128).optional(), items: z.array(z.object({ externalId: z.string().min(1).max(128), quantity: z.number().int().min(1).max(20), selectedSize: z.string().trim().min(1).max(40), selectedColor: z.string().trim().min(1).max(80) })).min(1).max(30) });

function detectImageMimeType(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "image/png";
  if (buffer.length >= 12 && buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 && buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) return "image/webp";
  return null;
}

type ProofMime = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

function detectProofMimeType(buffer: Buffer): ProofMime | null {
  if (buffer.length >= 5 && buffer.subarray(0, 4).toString("latin1") === "%PDF") return "application/pdf";
  return detectImageMimeType(buffer);
}

function extensionForMime(mime: ProofMime): string {
  switch (mime) {
    case "image/jpeg": return "jpg";
    case "image/png": return "png";
    case "image/webp": return "webp";
    case "application/pdf": return "pdf";
  }
}

const proofMimeSchema = z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const orderStatusSchema = z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]);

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
  categories: router({
    list: publicProcedure.query(async () => {
      try {
        return await listCategories();
      } catch (error) {
        console.error("[Categories List] Error:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Categorias indisponíveis temporariamente." });
      }
    }),
    adminList: adminProcedure.query(async () => {
      try {
        return await listCategories({ includeInactive: true });
      } catch (error) {
        console.error("[Categories Admin List] Error:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível carregar as categorias." });
      }
    }),
    create: adminProcedure.input(categoryInput).mutation(async ({ input }) => {
      try {
        return await createCategory(input);
      } catch (error) {
        console.error("[Create Category] Error:", error);
        throw categoryError(error);
      }
    }),
    update: adminProcedure.input(categoryUpdateInput).mutation(async ({ input }) => {
      try {
        return await updateCategory(input.id, input);
      } catch (error) {
        console.error("[Update Category] Error:", error);
        throw categoryError(error);
      }
    }),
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
        if (order.inserted) {
          const notificationContent = `${order.orderNumber} · ${input.customerName} · ${new Intl.NumberFormat("pt-AO").format(order.total)} Kz · ${input.paymentMethod === "transfer" ? "transferência (comprovativo por rever)" : "pagamento na entrega"}.`;
          void notifyOwner({
            title: "AODA / nova encomenda",
            content: notificationContent,
            templateKey: "new-order",
            variables: {
              "1": order.orderNumber,
              "2": input.customerName,
              "3": new Intl.NumberFormat("pt-AO").format(order.total),
            },
          }).catch((error) => {
            console.error("[Orders] Owner notification unavailable:", error);
          });
          if (order.newlyLowStock.length) {
            const lowStockContent = `${order.newlyLowStock.map(item => `${item.name}: ${item.stock} un.`).join(" · ")} após a encomenda ${order.orderNumber}.`;
            void notifyOwner({
              title: "AODA / alerta de stock baixo",
              content: lowStockContent,
              templateKey: "low-stock",
              variables: {
                "1": order.orderNumber,
                "2": order.newlyLowStock.map(item => `${item.name}: ${item.stock} un.`).join(" · "),
              },
            }).catch((error) => {
              console.error("[Inventory] Owner notification unavailable:", error);
            });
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
    }),
    mine: protectedProcedure.query(async ({ ctx }) => {
      try {
        return await listOrdersForUser(ctx.user.id);
      } catch (error) {
        console.error("[Orders Mine] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível carregar as tuas encomendas. Tente novamente."
        });
      }
    }),
    stats: adminProcedure.query(async () => {
      try {
        return await getOrderStats();
      } catch (error) {
        console.error("[Orders Stats] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível carregar as estatísticas da loja."
        });
      }
    }),
    list: adminProcedure.input(z.object({
      page: z.number().int().min(1).optional(),
      limit: z.number().int().min(1).max(100).optional(),
      status: orderStatusSchema.optional(),
    })).query(async ({ input }) => {
      try {
        return await listOrdersForAdmin({ page: input.page, limit: input.limit, status: input.status });
      } catch (error) {
        console.error("[Orders List] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível carregar as encomendas. Tente novamente."
        });
      }
    }),
    updateStatus: adminProcedure.input(z.object({ orderId: z.string().uuid(), status: orderStatusSchema })).mutation(async ({ input }) => {
      try {
        return await updateOrderStatus(input.orderId, input.status);
      } catch (error) {
        if (error instanceof Error && error.message.startsWith("Transição inválida")) {
          throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
        }
        console.error("[Update Order Status] Error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Não foi possível atualizar o estado da encomenda."
        });
      }
    }),
    uploadProof: publicProcedure.input(z.object({
      orderId: z.string().uuid(),
      customerEmail: z.string().trim().email().max(320),
      mimeType: proofMimeSchema,
      fileName: z.string().min(1).max(255),
      base64: z.string().min(1),
    })).mutation(async ({ ctx, input }) => {
      const data = Buffer.from(input.base64, "base64");
      if (!data.length) throw new TRPCError({ code: "BAD_REQUEST", message: "O ficheiro está vazio." });
      if (data.length > 5 * 1024 * 1024) throw new TRPCError({ code: "BAD_REQUEST", message: "O comprovativo pode ter, no máximo, 5 MB." });
      const actualType = detectProofMimeType(data);
      if (actualType !== input.mimeType) throw new TRPCError({ code: "BAD_REQUEST", message: "O ficheiro não é um comprovativo válido (JPG, PNG, WebP ou PDF)." });

      const order = await getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Encomenda não encontrada." });
      const matchesCustomerEmail = input.customerEmail.toLowerCase() === order.customerEmail.toLowerCase();
      const isOwnerOrAdmin = Boolean(ctx.user && (ctx.user.id === order.userId || ctx.user.role === "admin"));
      if (!isOwnerOrAdmin && !matchesCustomerEmail) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Este comprovativo não pode ser anexado a esta encomenda." });
      }
      if (!canUploadProof(order, ctx.user, input.customerEmail)) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Esta encomenda já não aceita comprovativos." });
      }

      const safeBaseName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "comprovativo";
      const key = `orders/${order.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeBaseName.slice(0, 60)}.${extensionForMime(input.mimeType)}`;
      try {
        await storagePutProof(key, data, input.mimeType);
      } catch (error) {
        console.error("[Upload Proof] Error:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível guardar o comprovativo. Tente novamente." });
      }
      try {
        await setPaymentProofPath(order.id, key);
      } catch (error) {
        console.error("[Upload Proof] Persist error:", error);
        try {
          await deletePaymentProof(key);
        } catch (cleanupError) {
          console.error("[Upload Proof] Cleanup error:", cleanupError);
        }
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível associar o comprovativo à encomenda." });
      }
      void notifyOwner({
        title: "AODA / comprovativo recebido",
        content: `${order.orderNumber} · ${order.customerName} · comprovativo para rever.`,
        templateKey: "proof",
        variables: {
          "1": order.orderNumber,
          "2": order.customerName,
        },
      }).catch((error) => {
        console.error("[Orders] Owner notification unavailable:", error);
      });
      return { ok: true, path: key };
    }),
    getProofUrl: protectedProcedure.input(z.object({ orderId: z.string().uuid() })).query(async ({ ctx, input }) => {
      const order = await getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Encomenda não encontrada." });
      if (!canViewProof(order, ctx.user)) throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para ver este comprovativo." });
      if (!order.paymentProofPath) return null;
      try {
        return await paymentProofSignedUrl(order.paymentProofPath, 3600);
      } catch (error) {
        console.error("[Proof URL] Error:", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível gerar o link do comprovativo." });
      }
    }),
  })
});

export type AppRouter = typeof appRouter;
