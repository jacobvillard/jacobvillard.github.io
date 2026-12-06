import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import fs from "fs";
import path from "path";

/**
 * GitHub Pages (and `vite preview`) serve a folder's index.html for `/siteHist/v3/`, but the dev
 * server does not: it falls back to the new site's SPA, which shows its 404. This rewrites folder
 * URLs under /siteHist to their index.html during development so the archives open there too.
 */
function archiveFolderIndex(): Plugin {
  const publicDir = path.resolve(__dirname, "public");
  return {
    name: "archive-folder-index",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const pathname = (req.url ?? "").split("?")[0];
        if (pathname.startsWith("/siteHist/") && !path.extname(pathname)) {
          const folder = pathname.endsWith("/") ? pathname : `${pathname}/`;
          const file = path.join(publicDir, decodeURIComponent(folder), "index.html");
          if (file.startsWith(publicDir) && fs.existsSync(file)) req.url = `${folder}index.html`;
        }
        next();
      });
    },
  };
}

// The GitHub Pages extras (404.html SPA fallback, CNAME, .nojekyll) are written by
// the npm build/postbuild scripts in package.json, not by Vite.
export default defineConfig({
  base: "/",
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [archiveFolderIndex(), react()],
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
