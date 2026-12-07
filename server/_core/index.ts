import express from "express";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { validateServerEnvironment } from "./env";
import { createRateLimiter } from "./rateLimit";
import { proofFilePath, publicUploadsDir, verifyProofToken } from "../storage";
import { bootstrapAdminFromEnv } from "../bootstrap";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const env = validateServerEnvironment(process.env);
const allowedOrigins = new Set(env.CORS_ALLOWED_ORIGINS);
const rateLimiter = createRateLimiter({ maxRequestsPerMinute: Number(env.RATE_LIMIT_PER_MINUTE || 500) });

const logger = {
  info: (...args: unknown[]) => console.log("[server]", ...args),
  warn: (...args: unknown[]) => console.warn("[server]", ...args),
  error: (...args: unknown[]) => console.error("[server]", ...args),
};

async function startServer() {
  const app = express();
  const server = createServer(app);
  const isProduction = env.NODE_ENV === "production";

  logger.info("[Server Init]", {
    isProduction,
    hasDatabaseUrl: Boolean(env.DATABASE_URL),
    hasSessionSecret: Boolean(env.SESSION_SECRET),
    uploadsDir: env.UPLOADS_DIR,
  });

  app.disable("x-powered-by");
  app.set("trust proxy", Number(env.TRUST_PROXY || 1));
  app.use((req, res, next) => {
    const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
    }
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,X-Requested-With");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "geolocation=(), camera=(), microphone=()");
    res.setHeader("X-DNS-Prefetch-Control", "off");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    if (isProduction) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }

    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }

    const now = Date.now();
    const result = rateLimiter(req, now);

    if (!result.allowed) {
      res.setHeader("Retry-After", String(Math.ceil(result.retryAfterMs / 1000)));
      res.status(429).json({ message: "Muitas requisições em pouco tempo. Tenta novamente dentro de um minuto." });
      return;
    }

    next();
  });

  app.use("/uploads", express.static(publicUploadsDir(), { maxAge: "1y", immutable: true, fallthrough: false }));

  app.get("/api/proofs/:token", async (req, res) => {
    const key = await verifyProofToken(req.params.token);
    if (!key) {
      res.status(404).json({ message: "Comprovativo não encontrado." });
      return;
    }

    try {
      res.setHeader("Cache-Control", "private, no-store");
      res.sendFile(proofFilePath(key), (error) => {
        if (error && !res.headersSent) res.status(404).end();
      });
    } catch {
      res.status(404).json({ message: "Comprovativo não encontrado." });
    }
  });

  app.use("/api/trpc", (req, res, next) => {
    const isProofUpload = req.originalUrl.includes("orders.uploadProof");
    const parser = express.json({ limit: isProofUpload ? "8mb" : "12mb" });
    parser(req, res, next);
  });
  app.use("/api/trpc", express.urlencoded({ extended: true, limit: "8mb" }));
  app.use("/api/trpc", createExpressMiddleware({ router: appRouter, createContext }));

  if (isProduction) {
    const staticPath = path.resolve(__dirname, "public");
    app.use(express.static(staticPath));
    app.get("*", (_req, res) => res.sendFile(path.join(staticPath, "index.html")));
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  await bootstrapAdminFromEnv();

  const port = Number(env.PORT || 3001);
  server.listen(port, "0.0.0.0", () => {
    logger.info(`Server running on http://localhost:${port}/`);

    if (!env.DATABASE_URL) {
      logger.warn("DATABASE_URL não configurado");
      logger.warn("Banco de dados indisponível");
    }
  });
}

startServer().catch((error) => {
  logger.error("Failed to start server", error);
  process.exitCode = 1;
});
