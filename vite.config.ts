import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// The GitHub Pages extras (404.html SPA fallback, CNAME, .nojekyll) are written by
// the npm build/postbuild scripts in package.json, not by Vite.
export default defineConfig({
  base: "/",
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
