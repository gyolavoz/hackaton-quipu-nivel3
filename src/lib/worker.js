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
      esReferencia: Boolean(f.esReferencia),
      n: f.n,
      grupos: f.grupos ? f.grupos.length : 1,
      ...r,
    });
    self.postMessage({ type: "progress", runId, done: i + 1, total });
  }

  // Benjamini-Hochberg solo sobre las fichas del corpus arqueológico (excluye la referencia QU1001)
  const corpusIdx = [];
  const corpusPs = [];
  raw.forEach((r, i) => {
    if (!r.esReferencia) {
      corpusIdx.push(i);
      corpusPs.push(r.p);
    } else {
      r.q = null;
    }
  });
  const qCorpus = benjaminiHochberg(corpusPs);
  corpusIdx.forEach((origI, j) => { raw[origI].q = qCorpus[j]; });

  raw.sort((a, b) => b.puntaje - a.puntaje || a.p - b.p);
  self.postMessage({ type: "done", runId, resultados: raw });
};
