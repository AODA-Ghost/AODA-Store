import { defineConfig } from "vitest/config";
import path from "path";

const templateRoot = path.resolve(import.meta.dirname);

export default defineConfig({
  root: templateRoot,
  define: {
    "import.meta.env.VITE_WHATSAPP_NUMBER": JSON.stringify("244900000000"),
    "import.meta.env.VITE_BANK_NAME": JSON.stringify("Banco Atlântico"),
    "import.meta.env.VITE_BANK_ACCOUNT_HOLDER": JSON.stringify("Stefanio Elisandro Suluka Costa"),
    "import.meta.env.VITE_BANK_IBAN": JSON.stringify("AO06005500005258779510183"),
  },
  resolve: {
    alias: {
      "@": path.resolve(templateRoot, "client", "src"),
      "@shared": path.resolve(templateRoot, "shared"),
      "@assets": path.resolve(templateRoot, "attached_assets"),
    },
  },
  test: {
    environment: "node",
    include: ["server/**/*.test.ts", "server/**/*.spec.ts", "client/**/*.test.ts", "client/**/*.spec.ts"],
  },
});
