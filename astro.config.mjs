import { defineConfig } from "astro/config";
// Sitio 100% estático: Vercel lo sirve sin backend.
export default defineConfig({ output: "static" });
