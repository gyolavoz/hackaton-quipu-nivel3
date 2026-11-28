// core.js — lógica pura (sin dependencias). Corre igual en Node y en el navegador.
// Regla v0 inspirada en el modelo de Huánuco: dos bloques contiguos de cuerdas cuyas
// sumas son parecidas, opcionalmente con "cuerdas de cola" (como 25 y 26 en Huánuco,
// que se suman una a cada bloque).
// Regla de datos de las bases: un valor vacío (null) NO es cero.

// ---------- CSV (RFC 4180 mínimo: comillas, comas y saltos dentro de comillas) ----------
export function parseCSV(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // BOM
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  const [header, ...data] = rows.filter(r => r.length > 1);
  return data.map(r => Object.fromEntries(header.map((h, j) => [h, r[j] ?? ""])));
}

// ---------- Fichas: una secuencia por codigo_kh (no se mezclan KH distintos) ----------
export function buildFichas(rows) {
  const byKh = new Map();
  for (const r of rows) {
    const key = `${r.codigo_qu}|${r.codigo_kh}`;
    if (!byKh.has(key)) byKh.set(key, []);
    byKh.get(key).push({
      uid: r.cuerda_uid,
      posicion: r.posicion === "" ? null : Number(r.posicion),
      color: r.color || null,
      valor: r.valor === "" ? null : Number(r.valor), // vacío = no disponible
      estado_valor: r.estado_valor,
    });
  }
  const fichas = [];
  for (const [key, cuerdas] of byKh) {
    // Orden recomendado por el LEEME: posicion y luego cuerda_uid
    cuerdas.sort((a, b) => (a.posicion ?? 1e9) - (b.posicion ?? 1e9) || a.uid.localeCompare(b.uid));
    const [codigo_qu, codigo_kh] = key.split("|");
    const conValor = cuerdas.filter(c => c.valor !== null).length;
    fichas.push({ codigo_qu, codigo_kh, cuerdas, n: cuerdas.length, completitud: conValor / cuerdas.length });
  }
  return fichas;
}

// ---------- Regla v0 ----------
// Para una secuencia de valores (con nulls), busca el mejor corte en dos bloques contiguos.
// Los nulls no suman (no son cero): se cuentan aparte y el bloque reporta cuántos tiene.
// cola = número de cuerdas finales que se reparten una a cada bloque (0 o 2).
// Devuelve el desbalance relativo mínimo |A-B| / (A+B): 0 = bloques idénticos.
export function scoreDosBloques(valores, { cola = 0, minBloque = 3 } = {}) {
  const n = valores.length;
  const cuerpo = valores.slice(0, n - cola);
  const colaVals = valores.slice(n - cola);
  const tailA = cola === 2 ? (colaVals[0] ?? 0) : 0; // null en cola: no suma
  const tailB = cola === 2 ? (colaVals[1] ?? 0) : 0;
  const pref = [0];
  for (const v of cuerpo) pref.push(pref[pref.length - 1] + (v ?? 0));
  const total = pref[pref.length - 1];
  let best = { desbalance: Infinity, corte: -1, A: 0, B: 0 };
  for (let i = minBloque; i <= cuerpo.length - minBloque; i++) {
    const A = pref[i] + tailA, B = total - pref[i] + tailB;
    if (A + B === 0) continue;
    const d = Math.abs(A - B) / (A + B);
    if (d < best.desbalance) best = { desbalance: d, corte: i, A, B };
  }
  return best;
}

// ---------- Prueba de mezclas (Nivel 3) ----------
// Mezcla las cuerdas DENTRO de la ficha y aplica la misma regla.
// p = (1 + #mezclas con desbalance <= real) / (1 + nMezclas)
export function mulberry32(seed) { // PRNG con semilla: resultados reproducibles
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function pruebaMezclas(valores, opts = {}, { nMezclas = 1000, seed = 42 } = {}) {
  const real = scoreDosBloques(valores, opts);
  const rand = mulberry32(seed);
  let igualOMejor = 0;
  const nulos = [];
  for (let k = 0; k < nMezclas; k++) {
    const d = scoreDosBloques(shuffle(valores, rand), opts).desbalance;
    if (d <= real.desbalance) igualOMejor++;
    if (k < 200) nulos.push(d); // muestra para el histograma de la demo
  }
  return { ...real, p: (1 + igualOMejor) / (1 + nMezclas), nulos };
}

// Corrección por comparaciones múltiples (Benjamini-Hochberg). Devuelve q-valores.
export function benjaminiHochberg(ps) {
  const idx = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]);
  const m = ps.length, q = new Array(m);
  let min = 1;
  for (let r = m - 1; r >= 0; r--) {
    min = Math.min(min, (idx[r][0] * m) / (r + 1));
    q[idx[r][1]] = min;
  }
  return q;
}
