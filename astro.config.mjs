import { defineConfig } from "astro/config";
import { existsSync, createReadStream, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const LOCAL_FILES = new Map([
  ["/__local_data/quipus_hackathon.csv", { path: fileURLToPath(new URL("./data/quipus_hackathon.csv", import.meta.url)), label: "data/quipus_hackathon.csv" }],
  ["/__local_data/medium_cords.csv", { path: fileURLToPath(new URL("./data/medium_cords.csv", import.meta.url)), label: "data/medium_cords.csv" }],
  ["/__local_data/medium_quipus.csv", { path: fileURLToPath(new URL("./data/medium_quipus.csv", import.meta.url)), label: "data/medium_quipus.csv" }],
]);

function serveLocalCsvInDev() {
  return {
    name: "serve-local-csv-in-dev",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || "").split("?")[0];
        const entry = LOCAL_FILES.get(cleanUrl);
        if (!entry) return next();
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        if (!existsSync(entry.path)) {
          res.statusCode = 404;
          res.end(`Local CSV not found at ${entry.label}`);
          return;
        }
        const stat = statSync(entry.path);
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-CSV-Source", entry.label);
        res.setHeader("X-CSV-Bytes", String(stat.size));
        if (req.method === "HEAD") {
          res.statusCode = 200;
          res.end();
          return;
        }
        createReadStream(entry.path).pipe(res);
      });
    },
  };
}

// Sitio 100% estático: Vercel lo sirve sin backend (data/ nunca se incluye en dist/).
export default defineConfig({
  output: "static",
  vite: {
    plugins: [serveLocalCsvInDev()],
  },
});
