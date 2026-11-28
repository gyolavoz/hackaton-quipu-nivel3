import { defineConfig } from "astro/config";
import { existsSync, createReadStream, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const LOCAL_CSV_PATH = fileURLToPath(new URL("./data/quipus_hackathon.csv", import.meta.url));

function serveLocalCsvInDev() {
  return {
    name: "serve-local-csv-in-dev",
    configureServer(server) {
      server.middlewares.use("/__local_data/quipus_hackathon.csv", (req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        if (!existsSync(LOCAL_CSV_PATH)) {
          res.statusCode = 404;
          res.end("Local CSV not found at data/quipus_hackathon.csv");
          return;
        }
        const stat = statSync(LOCAL_CSV_PATH);
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-CSV-Source", "data/quipus_hackathon.csv");
        res.setHeader("X-CSV-Bytes", String(stat.size));
        if (req.method === "HEAD") {
          res.statusCode = 200;
          res.end();
          return;
        }
        createReadStream(LOCAL_CSV_PATH).pipe(res);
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
