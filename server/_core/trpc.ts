import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { GENERIC_ERR_MSG, NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from "@shared/const";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    // Erros inesperados (Postgres, ficheiros, rede) trazem mensagens internas.
    // Só os TRPCError explícitos, escritos para o utilizador, mantêm a mensagem.
    const isUnexpected = error.code === "INTERNAL_SERVER_ERROR" && error.cause !== undefined;
    if (!isUnexpected) return shape;
    return { ...shape, message: GENERIC_ERR_MSG };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  return next({ ctx: { ...ctx, user: ctx.user } });
});
export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
  return next({ ctx: { ...ctx, user: ctx.user } });
});
