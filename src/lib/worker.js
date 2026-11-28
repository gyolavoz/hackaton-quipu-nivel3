import { pruebaMezclasHuanuco, benjaminiHochberg } from "./core.js";

self.onmessage = (event) => {
  const { type, fichas, opts, nMezclas, runId } = event.data || {};
  if (type !== "run" || !Array.isArray(fichas)) return;

  const total = fichas.length;
  const raw = [];
  for (let i = 0; i < total; i++) {
    const f = fichas[i];
    const r = pruebaMezclasHuanuco(f, opts, { nMezclas, seed: 1000 + i });
    raw.push({
      codigo_qu: f.codigo_qu,
      codigo_kh: f.codigo_kh,
      alias: f.alias,
      n: f.n,
      grupos: f.grupos ? f.grupos.length : 1,
      ...r,
    });
    self.postMessage({ type: "progress", runId, done: i + 1, total });
  }

  const q = benjaminiHochberg(raw.map(r => r.p));
  raw.forEach((r, i) => { r.q = q[i]; });
  raw.sort((a, b) => b.puntaje - a.puntaje || a.p - b.p);

  self.postMessage({ type: "done", runId, resultados: raw });
};
