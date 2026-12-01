import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  publicDir: "public",
  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        temperatura: resolve(__dirname, "temperatura/index.html"),
        compras: resolve(__dirname, "compras/index.html"),
        colaboracion28: resolve(__dirname, "colaboracion-28/index.html"),
        colaboracion28Admin: resolve(__dirname, "colaboracion-28/admin/index.html"),
      },
    },
  },
});
