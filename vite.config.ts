import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";

/**
 * Injeta o script de analytics apenas quando o endpoint e o website id estão
 * configurados. Sem isto, o build deixava `%VITE_ANALYTICS_ENDPOINT%` no HTML.
 */
function analyticsPlugin(): Plugin {
  let endpoint = "";
  let websiteId = "";

  return {
    name: "aoda-analytics",
    configResolved(config) {
      endpoint = (config.env.VITE_ANALYTICS_ENDPOINT ?? "").trim().replace(/\/+$/, "");
      websiteId = (config.env.VITE_ANALYTICS_WEBSITE_ID ?? "").trim();
    },
    transformIndexHtml() {
      if (!endpoint || !websiteId) return [];
      return [
        {
          tag: "script",
          attrs: { defer: true, src: `${endpoint}/umami`, "data-website-id": websiteId },
          injectTo: "body" as const,
        },
      ];
    },
  };
}

export default defineConfig(({ command }) => ({
  // O plugin de localização de JSX só serve para desenvolvimento: em produção
  // expunha caminhos e linhas do código-fonte em atributos data-loc no DOM.
  plugins: [
    ...(command === "serve" ? [jsxLocPlugin()] : []),
    react(),
    tailwindcss(),
    analyticsPlugin(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("recharts") || id.includes("d3-")) return "charts";
            if (id.includes("@googlemaps") || id.includes("google-maps")) return "maps";
            if (id.includes("@radix-ui") || id.includes("lucide-react") || id.includes("framer-motion")) return "ui";
            if (id.includes("react") || id.includes("scheduler")) return "react-vendor";
            if (id.includes("@tanstack") || id.includes("superjson") || id.includes("axios") || id.includes("zod")) return "data";
            return "vendor";
          }
        },
      },
    },
  },
  server: {
    host: true,
    allowedHosts: ["localhost", "127.0.0.1"],
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
}));
