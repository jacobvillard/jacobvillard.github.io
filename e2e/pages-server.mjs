/**
 * A static server that answers like GitHub Pages, for the end-to-end tests:
 *   - an existing file is served with 200;
 *   - a folder without a trailing slash redirects (301) to the slash form, then serves its index.html;
 *   - /name falls back to name.html;
 *   - anything else gets 404.html with status 404.
 * Unlike `vite preview`, it never turns an unknown path into a 200, so the tests see real statuses.
 *
 *   node e2e/pages-server.mjs <root> <port>
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? "dist");
const port = Number(process.argv[3] ?? 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".mp4": "video/mp4",
};

const isFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile();
const send = (res, status, file) => {
  res.writeHead(status, { "content-type": types[path.extname(file).toLowerCase()] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
};

http
  .createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return send(res, 404, path.join(root, "404.html"));
    }
    const target = path.join(root, pathname);
    if (target !== root && !target.startsWith(root + path.sep)) return send(res, 404, path.join(root, "404.html"));

    if (isFile(target)) return send(res, 200, target);
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
      if (!url.pathname.endsWith("/")) {
        res.writeHead(301, { location: `${url.pathname}/${url.search}` });
        return res.end();
      }
      const index = path.join(target, "index.html");
      if (isFile(index)) return send(res, 200, index);
    }
    if (isFile(`${target}.html`)) return send(res, 200, `${target}.html`);
    return send(res, 404, path.join(root, "404.html"));
  })
  .listen(port, () => console.log(`Pages-style server on http://localhost:${port} serving ${root}`));
