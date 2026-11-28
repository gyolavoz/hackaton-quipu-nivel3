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
      grupo: r.grupo_ordinal === "" ? null : Number(r.grupo_ordinal), // grupo físico registrado (OKR)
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

// ---------- Paso 1 del embudo: filtro de "números redondos" ----------
// Idea: Huánuco es un quipu de planificación (cuotas redondas: 400, 150, 40, 500).
// Los quipus de conteo registran números irregulares (39, 101, 83...).
// Una ficha pasa si tiene >= minCuerdas cuerdas con valor y, de ellas,
// al menos minPorcentaje son múltiplos de `base`. Los vacíos NO cuentan como cero: se excluyen.
export function porcentajeRedondos(ficha, base = 10) {
  const valores = ficha.cuerdas.map(c => c.valor).filter(v => v !== null);
  const redondos = valores.filter(v => v % base === 0).length;
  return { conValor: valores.length, redondos, porcentaje: valores.length ? redondos / valores.length : 0 };
}

export function filtroNumerosRedondos(fichas, { minCuerdas = 10, minPorcentaje = 0.8, base = 10 } = {}) {
  return fichas
    .map(f => ({ ficha: f, ...porcentajeRedondos(f, base) }))
    .filter(r => r.conValor >= minCuerdas && r.porcentaje >= minPorcentaje);
}

// Tabla de sensibilidad: cuántas fichas pasan con cada combinación de umbrales.
// Sirve para mostrar que la conclusión no depende de los umbrales elegidos.
export function tablaSensibilidad(fichas, { minimos = [5, 10, 15], porcentajes = [0.7, 0.8, 0.9, 1.0], base = 10 } = {}) {
  return minimos.map(minCuerdas => {
    const base_ = fichas.filter(f => porcentajeRedondos(f, base).conValor >= minCuerdas).length;
    const fila = { minCuerdas, fichasEvaluadas: base_ };
    for (const p of porcentajes)
      fila[`${Math.round(p * 100)}%`] = filtroNumerosRedondos(fichas, { minCuerdas, minPorcentaje: p, base }).length;
    return fila;
  });
}

// ---------- Paso 2: rasgos de forma por grupos (para comparar con Huánuco) ----------
// Recibe cuerdas ordenadas con { valor, grupo }. Agrupa por grupos contiguos y mide
// rasgos que tiene Huánuco. No asigna puntajes: describe, para la revisión humana.
export function agruparPorGrupo(cuerdas) {
  const grupos = [];
  for (const c of cuerdas) {
    const ult = grupos[grupos.length - 1];
    if (ult && ult.grupo === c.grupo) ult.cuerdas.push(c);
    else grupos.push({ grupo: c.grupo, cuerdas: [c] });
  }
  for (const g of grupos) {
    g.suma = g.cuerdas.reduce((t, c) => t + (c.valor ?? 0), 0);
    g.vacias = g.cuerdas.filter(c => c.valor === null).length;
  }
  return grupos;
}

export function rasgosForma(cuerdas) {
  const grupos = agruparPorGrupo(cuerdas);
  const valores = cuerdas.map(c => c.valor).filter(v => v !== null);
  // Pares de valores iguales seguidos dentro de un mismo grupo (Huánuco: 400-400, 150-150, 200-200...)
  let paresIguales = 0;
  for (const g of grupos)
    for (let i = 1; i < g.cuerdas.length; i++)
      if (g.cuerdas[i].valor !== null && g.cuerdas[i].valor === g.cuerdas[i - 1].valor) paresIguales++;
  // Grupos distintos con la misma suma (Huánuco: 800 y 800; 500 y 500)
  const sumas = grupos.filter(g => g.suma > 0 && g.vacias === 0).map(g => g.suma);
  const repetidas = [...new Set(sumas.filter((s, i) => sumas.indexOf(s) !== i))];
  // Un grupo cuya suma es igual a la de dos grupos contiguos (jerarquía de totales)
  const jerarquias = [];
  for (let i = 0; i < grupos.length; i++)
    for (let j = 0; j + 1 < grupos.length; j++) {
      if (j === i || j + 1 === i) continue;
      const a = grupos[i], b = grupos[j], c = grupos[j + 1];
      if (a.suma > 0 && a.vacias + b.vacias + c.vacias === 0 && a.suma === b.suma + c.suma)
        jerarquias.push(`G${i + 1} = G${j + 1} + G${j + 2} (${a.suma})`);
    }
  // Cierre como Huánuco: dos grupos finales de una sola cuerda con el mismo valor
  const n = grupos.length;
  const cierreParFinal = n >= 2 && grupos[n - 1].cuerdas.length === 1 && grupos[n - 2].cuerdas.length === 1 &&
    grupos[n - 1].suma > 0 && grupos[n - 1].suma === grupos[n - 2].suma;
  return {
    cuerdas: cuerdas.length, grupos: n,
    vacias: cuerdas.length - valores.length,
    pctRedondos: valores.length ? +(valores.filter(v => v % 10 === 0).length / valores.length).toFixed(3) : 0,
    paresIguales, sumasRepetidas: repetidas, jerarquias: jerarquias.slice(0, 3), cierreParFinal,
    sumasGrupos: grupos.map(g => g.vacias ? `${g.suma}*` : `${g.suma}`),
  };
}
