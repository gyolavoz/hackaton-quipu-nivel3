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
  if (!header) return [];
  return data.map(r => Object.fromEntries(header.map((h, j) => [h, r[j] ?? ""])));
}

function toNumOrNull(val) {
  if (val === undefined || val === null || val === "") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function parseIncidencias(raw) {
  if (!raw || raw === "[]") return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

// ---------- Fichas: una secuencia por codigo_kh (no se mezclan KH distintos) ----------
function sortCuerdas(arr) {
  arr.sort((a, b) => (a.posicion ?? 1e9) - (b.posicion ?? 1e9) || a.uid.localeCompare(b.uid));
  for (const c of arr) if (c.hijas?.length) sortCuerdas(c.hijas);
}

export function buildFichas(rows) {
  const byKh = new Map();
  for (const r of rows) {
    const codigo_qu = r.codigo_qu ?? r.quipu_id ?? "";
    const rawKh = r.codigo_kh ?? r.okr_id;
    const codigo_kh = (rawKh !== undefined && rawKh !== null && rawKh !== "" && rawKh !== "NULL")
      ? rawKh
      : (r.record_index ? `R${r.record_index}` : "");
    const uid = r.cuerda_uid ?? r.cord_id ?? "";
    const rawPos = r.posicion ?? r.recorded_order ?? "";
    const rawVal = r.valor ?? r.total_value ?? "";
    const rawColor = r.color ?? r.color_pattern ?? "";
    const rawGrupo = r.grupo_uid ?? r.okr_group_id ?? "";
    const rawParent = r.parent_cord_id || r.cuerda_padre_uid || "";
    const parent_uid = (rawParent && rawParent !== "NULL") ? rawParent : null;
    const nivel = toNumOrNull(r.nivel ?? r.okr_level) ?? 1;

    const key = `${codigo_qu}|${codigo_kh}`;
    if (!byKh.has(key)) byKh.set(key, { alias: r.alias || "", cuerdas: [] });
    const entry = byKh.get(key);
    if (!entry.alias && r.alias) entry.alias = r.alias;

    entry.cuerdas.push({
      uid,
      nivel,
      parent_uid,
      clasificacion: (r.okr_classification && r.okr_classification !== "NULL") ? r.okr_classification : (r.clasificacion || ""),
      posicion: toNumOrNull(rawPos),
      color: (rawColor && rawColor !== "NULL") ? rawColor : null,
      estado_color: r.estado_color ?? r.color_status ?? "",
      valor: toNumOrNull(rawVal), // vacío = no disponible
      estado_valor: r.estado_valor ?? r.value_status ?? "",
      grupo: (rawGrupo && rawGrupo !== "NULL") ? rawGrupo : "G0",
      grupo_ordinal: toNumOrNull(r.grupo_ordinal),
      grupo_inicio_cm: toNumOrNull(r.grupo_inicio_cm),
      group_spacing_cm: toNumOrNull(r.group_spacing_cm),
      posicion_cm: toNumOrNull(r.posicion_cm),
      longitud_cm: toNumOrNull(r.longitud_cm ?? r.cord_length_cm),
      n_nudos: toNumOrNull(r.n_nudos),
      incidencias: parseIncidencias(r.incidencias_json),
      hijas: [],
    });
  }

  const fichas = [];
  for (const [key, entry] of byKh) {
    const { cuerdas: allCuerdas, alias } = entry;
    const byUid = new Map(allCuerdas.map(c => [c.uid, c]));
    const cuerdas = [];
    let nSubsidiarias = 0;
    for (const c of allCuerdas) {
      if (c.nivel > 1 || (c.parent_uid && byUid.has(c.parent_uid))) {
        const padre = c.parent_uid ? byUid.get(c.parent_uid) : null;
        if (padre && padre !== c) {
          padre.hijas.push(c);
          nSubsidiarias += 1;
        }
      } else {
        cuerdas.push(c);
      }
    }
    // Orden recomendado por el LEEME: posicion y luego cuerda_uid
    sortCuerdas(cuerdas);
    const [codigo_qu, codigo_kh] = key.split("|");
    const conValor = cuerdas.filter(c => c.valor !== null).length;

    const grupos = [];
    for (let i = 0; i < cuerdas.length; i++) {
      const c = cuerdas[i];
      const gid = c.grupo || "G0";
      const last = grupos[grupos.length - 1];
      if (!last || last.id !== gid) {
        grupos.push({
          id: gid,
          index: grupos.length,
          inicio: i,
          fin: i,
          cuerdas: [c],
          suma: c.valor ?? 0,
          conValor: c.valor !== null ? 1 : 0,
          inicioCm: c.grupo_inicio_cm,
          spacingCm: c.group_spacing_cm,
          espacioDespuesCm: null,
        });
      } else {
        last.fin = i;
        last.cuerdas.push(c);
        last.suma += c.valor ?? 0;
        if (c.valor !== null) last.conValor += 1;
        if (last.inicioCm === null && c.grupo_inicio_cm !== null) last.inicioCm = c.grupo_inicio_cm;
        if (last.spacingCm === null && c.group_spacing_cm !== null) last.spacingCm = c.group_spacing_cm;
      }
    }

    for (let gi = 0; gi < grupos.length - 1; gi++) {
      const cur = grupos[gi];
      const nxt = grupos[gi + 1];
      if (cur.spacingCm !== null) {
        cur.espacioDespuesCm = cur.spacingCm;
      } else if (cur.inicioCm !== null && nxt.inicioCm !== null && nxt.inicioCm >= cur.inicioCm) {
        cur.espacioDespuesCm = +(nxt.inicioCm - cur.inicioCm).toFixed(1);
      }
    }

    fichas.push({
      codigo_qu,
      codigo_kh,
      alias,
      cuerdas,
      grupos,
      n: cuerdas.length,
      nSubsidiarias,
      completitud: cuerdas.length ? conValor / cuerdas.length : 0,
    });
  }
  return fichas;
}

/** Enlaza cuerdas subsidiarias (niveles 2 y 3 de Medium) sobre fichas ya cargadas sin alterar nivel 1. */
export function mergeSubsidiaries(fichas, mediumRows) {
  const lvl1ByUid = new Map();
  for (const f of fichas) {
    for (const c of f.cuerdas) {
      if (c.uid) lvl1ByUid.set(c.uid, { cord: c, ficha: f });
    }
  }

  const subByUid = new Map();
  const pending = [];
  for (const r of mediumRows) {
    const nivel = toNumOrNull(r.nivel ?? r.okr_level) ?? 1;
    const rawParent = r.parent_cord_id || r.cuerda_padre_uid || "";
    const parent_uid = (rawParent && rawParent !== "NULL") ? rawParent : null;
    if (nivel <= 1 && !parent_uid) continue;

    const uid = r.cuerda_uid ?? r.cord_id ?? "";
    if (!uid || subByUid.has(uid)) continue;
    const rawPos = r.posicion ?? r.recorded_order ?? "";
    const rawVal = r.valor ?? r.total_value ?? "";
    const rawColor = r.color ?? r.color_pattern ?? "";
    const rawGrupo = r.grupo_uid ?? r.okr_group_id ?? "";

    const sub = {
      uid,
      nivel: nivel > 1 ? nivel : 2,
      parent_uid,
      clasificacion: (r.okr_classification && r.okr_classification !== "NULL") ? r.okr_classification : (r.clasificacion || ""),
      posicion: toNumOrNull(rawPos),
      color: (rawColor && rawColor !== "NULL") ? rawColor : null,
      estado_color: r.estado_color ?? r.color_status ?? "",
      valor: toNumOrNull(rawVal),
      estado_valor: r.estado_valor ?? r.value_status ?? "",
      grupo: (rawGrupo && rawGrupo !== "NULL") ? rawGrupo : "",
      hijas: [],
    };
    subByUid.set(uid, { cord: sub, ficha: null });
    pending.push(sub);
  }

  let linked = 0;
  // Dos pasadas para asegurar enlace de nivel 2 y luego nivel 3 aunque vengan desordenadas
  for (let pass = 0; pass < 2; pass++) {
    for (const sub of pending) {
      if (!sub.parent_uid) continue;
      const meta = subByUid.get(sub.uid);
      if (meta.ficha) continue;
      const parentMeta = lvl1ByUid.get(sub.parent_uid) || subByUid.get(sub.parent_uid);
      if (!parentMeta || !parentMeta.ficha || parentMeta.cord === sub) continue;
      if (!parentMeta.cord.hijas) parentMeta.cord.hijas = [];
      if (!parentMeta.cord.hijas.some(h => h.uid === sub.uid)) {
        parentMeta.cord.hijas.push(sub);
        if (!sub.grupo) sub.grupo = parentMeta.cord.grupo;
        meta.ficha = parentMeta.ficha;
        linked += 1;
      }
    }
  }

  const countSubs = (arr) => arr.reduce((acc, c) => acc + 1 + (c.hijas?.length ? countSubs(c.hijas) : 0), 0);
  for (const f of fichas) {
    sortCuerdas(f.cuerdas);
    f.nSubsidiarias = f.cuerdas.reduce((acc, c) => acc + (c.hijas?.length ? countSubs(c.hijas) : 0), 0);
  }
  return linked;
}

/** Enlaza procedencia, museo y foto de Medium (quipus.csv) por codigo_qu. */
export function mergeQuipuMetadata(fichas, quipusRows) {
  const byQu = new Map();
  for (const r of quipusRows) {
    const id = r.quipu_id ?? r.codigo_qu ?? "";
    if (id && !byQu.has(id)) byQu.set(id, r);
  }
  const clean = (v) => (v && v !== "NULL" ? String(v).trim() : "");
  let updated = 0;
  for (const f of fichas) {
    const m = byQu.get(f.codigo_qu);
    if (!m) continue;
    const museum = clean(m.museum);
    const provenance = clean(m.provenance);
    const image_url = clean(m.image_url);
    const alias = clean(m.alias);
    if (museum) f.museum = museum;
    if (provenance) f.provenance = provenance;
    if (image_url) f.image_url = image_url;
    if (!f.alias && alias) f.alias = alias;
    if (museum || provenance || image_url) updated += 1;
  }
  return updated;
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

function splitValoresPorGrupos(valores, groupSizes, { k = 2, cola = 0, minBloque = 1 } = {}) {
  const n = valores.length;
  const effCola = k === 2 ? cola : 0;
  const bodyLen = Math.max(0, n - effCola);
  const tailA = effCola === 2 && n >= 2 ? (valores[n - 2] ?? 0) : 0;
  const tailB = effCola === 2 && n >= 2 ? (valores[n - 1] ?? 0) : 0;
  const tailVacA = effCola === 2 && n >= 2 && valores[n - 2] === null ? 1 : 0;
  const tailVacB = effCola === 2 && n >= 2 && valores[n - 1] === null ? 1 : 0;

  // Construye sumas, vacíos y posiciones de fin de cada grupo dentro del cuerpo
  const bodyGroupSums = [];
  const bodyGroupNulls = [];
  const bodyGroupEnds = [];
  let cursor = 0;
  for (const sz of groupSizes) {
    if (cursor >= bodyLen) break;
    const end = Math.min(bodyLen, cursor + sz);
    let sum = 0;
    let nulls = 0;
    for (let idx = cursor; idx < end; idx++) {
      if (valores[idx] === null) nulls++;
      else sum += valores[idx];
    }
    bodyGroupSums.push(sum);
    bodyGroupNulls.push(nulls);
    bodyGroupEnds.push(end);
    cursor = end;
  }

  if (k === 2) {
    if (bodyGroupSums.length >= 2 * minBloque && bodyGroupSums.length >= 2) {
      const pref = [0];
      const prefNulls = [0];
      for (let j = 0; j < bodyGroupSums.length; j++) {
        pref.push(pref[pref.length - 1] + bodyGroupSums[j]);
        prefNulls.push(prefNulls[prefNulls.length - 1] + bodyGroupNulls[j]);
      }
      const total = pref[pref.length - 1];
      const totalNulls = prefNulls[prefNulls.length - 1];
      let best = {
        desbalance: Infinity, corteGrupo: -1, corteCuerda: -1, cortesCuerda: [],
        A: 0, B: 0, sumas: [0, 0], vaciosA: 0, vaciosB: 0, vacios: [0, 0], k: 2, porGrupos: true,
      };
      for (let i = minBloque; i <= bodyGroupSums.length - minBloque; i++) {
        const A = pref[i] + tailA, B = total - pref[i] + tailB;
        if (A + B === 0) continue;
        const d = Math.abs(A - B) / (A + B);
        if (d < best.desbalance) {
          const cutCord = bodyGroupEnds[i - 1];
          const vA = prefNulls[i] + tailVacA;
          const vB = (totalNulls - prefNulls[i]) + tailVacB;
          best = {
            desbalance: d,
            corteGrupo: i,
            corteCuerda: cutCord,
            cortesCuerda: [cutCord],
            A, B,
            sumas: [A, B],
            vaciosA: vA,
            vaciosB: vB,
            vacios: [vA, vB],
            k: 2,
            porGrupos: true,
          };
        }
      }
      return best;
    }

    const res = scoreDosBloques(valores, { cola: effCola, minBloque: 3 });
    let vaciosA = tailVacA;
    let vaciosB = tailVacB;
    if (res.corte > 0) {
      for (let idx = 0; idx < res.corte; idx++) if (valores[idx] === null) vaciosA++;
      for (let idx = res.corte; idx < bodyLen; idx++) if (valores[idx] === null) vaciosB++;
    }
    return {
      ...res,
      corteGrupo: -1,
      corteCuerda: res.corte,
      cortesCuerda: res.corte > 0 ? [res.corte] : [],
      sumas: [res.A, res.B],
      vaciosA,
      vaciosB,
      vacios: [vaciosA, vaciosB],
      k: 2,
      porGrupos: false,
    };
  }

  // Partición óptima en K >= 3 bloques contiguos mediante Programación Dinámica
  const porGrupos = bodyGroupSums.length >= k;
  const unitSums = porGrupos ? bodyGroupSums : valores.map(v => v ?? 0);
  const unitNulls = porGrupos ? bodyGroupNulls : valores.map(v => (v === null ? 1 : 0));
  const unitEnds = porGrupos ? bodyGroupEnds : valores.map((_, idx) => idx + 1);
  const M = unitSums.length;

  if (M < k || (!porGrupos && M < k * 2)) {
    return {
      desbalance: Infinity, corteGrupo: -1, corteCuerda: -1, cortesCuerda: [],
      A: 0, B: 0, sumas: new Array(k).fill(0), vaciosA: 0, vaciosB: 0, vacios: new Array(k).fill(0), k, porGrupos,
    };
  }

  const pref = [0];
  const prefNulls = [0];
  for (let j = 0; j < M; j++) {
    pref.push(pref[pref.length - 1] + unitSums[j]);
    prefNulls.push(prefNulls[prefNulls.length - 1] + unitNulls[j]);
  }
  const total = pref[M];
  if (total === 0) {
    return {
      desbalance: Infinity, corteGrupo: -1, corteCuerda: -1, cortesCuerda: [],
      A: 0, B: 0, sumas: new Array(k).fill(0), vaciosA: 0, vaciosB: 0, vacios: new Array(k).fill(0), k, porGrupos,
    };
  }

  const target = total / k;
  const dp = Array.from({ length: k + 1 }, () => new Array(M + 1).fill(Infinity));
  const prev = Array.from({ length: k + 1 }, () => new Array(M + 1).fill(-1));

  for (let i = 1; i <= M - (k - 1); i++) {
    dp[1][i] = Math.abs(pref[i] - target);
    prev[1][i] = 0;
  }

  for (let b = 2; b <= k; b++) {
    const startI = b === k ? M : b;
    const endI = M - (k - b);
    for (let i = startI; i <= endI; i++) {
      for (let p = b - 1; p < i; p++) {
        const cost = dp[b - 1][p] + Math.abs((pref[i] - pref[p]) - target);
        if (cost < dp[b][i]) {
          dp[b][i] = cost;
          prev[b][i] = p;
        }
      }
    }
  }

  const unitCuts = [];
  let curr = M;
  for (let b = k; b >= 2; b--) {
    const p = prev[b][curr];
    unitCuts.unshift(p);
    curr = p;
  }

  const bounds = [0, ...unitCuts, M];
  const sumas = [];
  const vacios = [];
  for (let b = 0; b < k; b++) {
    sumas.push(pref[bounds[b + 1]] - pref[bounds[b]]);
    vacios.push(prefNulls[bounds[b + 1]] - prefNulls[bounds[b]]);
  }
  const cortesCuerda = unitCuts.map(u => unitEnds[u - 1]);

  return {
    desbalance: dp[k][M] / total,
    corteGrupo: porGrupos ? unitCuts[0] : -1,
    corteCuerda: cortesCuerda[0] ?? -1,
    cortesCuerda,
    A: sumas[0] ?? 0,
    B: sumas[1] ?? 0,
    sumas,
    vaciosA: vacios[0] ?? 0,
    vaciosB: vacios.slice(1).reduce((a, b) => a + b, 0),
    vacios,
    k,
    porGrupos,
  };
}

export function scoreDosBloquesPorGrupos(fichaOrGrupos, { k = 2, cola = 0, minBloque = 1 } = {}) {
  const grupos = Array.isArray(fichaOrGrupos) ? fichaOrGrupos : (fichaOrGrupos.grupos ?? []);
  const valores = Array.isArray(fichaOrGrupos)
    ? grupos.flatMap(g => g.cuerdas.map(c => c.valor))
    : fichaOrGrupos.cuerdas.map(c => c.valor);
  const groupSizes = grupos.map(g => g.cuerdas.length);
  return splitValoresPorGrupos(valores, groupSizes, { k, cola, minBloque });
}

// ---------- Patrón de color intra-grupo (códigos Ascher) ----------
function primaryColorToken(code) {
  if (!code) return null;
  const m = String(code).toUpperCase().match(/[A-Z]{1,2}/);
  return m ? m[0] : null;
}

function evaluarColorPorGrupos(colores, groupSizes) {
  const tokens = colores.map(primaryColorToken);
  const conColor = tokens.filter(Boolean).length;
  if (conColor < 2) return { scoreColor: 0, conColor };

  let cursor = 0;
  let weightedSum = 0;
  let totalColoredInGroups = 0;

  for (const sz of groupSizes) {
    const slice = tokens.slice(cursor, cursor + sz).filter(Boolean);
    cursor += sz;
    if (slice.length >= 2) {
      const counts = new Map();
      let maxFreq = 0;
      for (const tok of slice) {
        const next = (counts.get(tok) || 0) + 1;
        counts.set(tok, next);
        if (next > maxFreq) maxFreq = next;
      }
      weightedSum += maxFreq;
      totalColoredInGroups += slice.length;
    }
  }

  if (totalColoredInGroups > 0 && groupSizes.length >= 2) {
    return { scoreColor: weightedSum / totalColoredInGroups, conColor };
  }

  let adjTotal = 0;
  let adjSame = 0;
  for (let i = 0; i < tokens.length - 1; i++) {
    if (tokens[i] && tokens[i + 1]) {
      adjTotal++;
      if (tokens[i] === tokens[i + 1]) adjSame++;
    }
  }
  return { scoreColor: adjTotal ? adjSame / adjTotal : 0, conColor };
}

// ---------- Regla compuesta estilo Huánuco (6 rasgos oficiales + exploración ponderada) ----------
export const DEFAULT_HUANUCO_OPTS = {
  nBloques: 2,
  tolBloques: 0.10,
  tolCola: 0.10,
  ignorarVaciosCola: false,
  wBloques: 40,
  wPares: 25,
  wColor: 20,
  wCola: 15,
  usarColaEnBloques: true,
};

export const RASGOS_META = [
  { key: "bloques",  short: "B", label: "Bloques equilibrados", qKey: "qBloques",  pKey: "pBloques" },
  { key: "pares",    short: "P", label: "Pares en grupo",       qKey: "qPares",    pKey: "pPares" },
  { key: "color",    short: "C", label: "Color por grupo",      qKey: "qColor",    pKey: "pColor" },
  { key: "jerarquia",short: "J", label: "Jerarquía (G=G+G)",    qKey: "qJerarquia",pKey: "pJerarquia" },
  { key: "sumasRep", short: "S", label: "Sumas repetidas",      qKey: "qSumasRep", pKey: "pSumasRep" },
  { key: "cierre",   short: "F", label: "Cierre final igual",   qKey: "qCierre",   pKey: "pCierre" },
];

export function evaluarValoresEnEstructura(items, groupSizes, opts = {}) {
  const cfg = { ...DEFAULT_HUANUCO_OPTS, ...opts };
  const isObj = items.length > 0 && typeof items[0] === "object" && items[0] !== null;
  const valores = isObj ? items.map(x => x.valor) : items;
  const colores = isObj ? items.map(x => x.color ?? null) : [];

  const cola = cfg.nBloques === 2 && cfg.usarColaEnBloques ? 2 : 0;
  const bloques = splitValoresPorGrupos(valores, groupSizes, { k: cfg.nBloques, cola, minBloque: 1 });
  const scoreBloques = Number.isFinite(bloques.desbalance)
    ? Math.max(0, 1 - bloques.desbalance / Math.max(0.01, cfg.tolBloques))
    : 0;

  // Pares iguales seguidos DENTRO del mismo grupo + sumas de cada grupo completo
  const paresIndices = [];
  const allGroupSums = [];
  let cursor = 0;
  for (const sz of groupSizes) {
    const end = Math.min(valores.length, cursor + sz);
    let gSum = 0;
    for (let i = cursor; i < end; i++) {
      gSum += valores[i] ?? 0;
      if (i < end - 1 && valores[i] !== null && valores[i] > 0 && valores[i] === valores[i + 1]) {
        paresIndices.push(i);
      }
    }
    allGroupSums.push(gSum);
    cursor = end;
    if (cursor >= valores.length) break;
  }

  let conValor = 0;
  let vaciosTotal = 0;
  for (let i = 0; i < valores.length; i++) {
    if (valores[i] !== null) conValor++;
    else vaciosTotal++;
  }

  const nPares = paresIndices.length;
  const metaPares = Math.max(2, Math.floor(conValor * 0.25));
  const scorePares = Math.min(1, nPares / metaPares);

  const { scoreColor, conColor } = colores.length
    ? evaluarColorPorGrupos(colores, groupSizes)
    : { scoreColor: 0, conColor: 0 };

  // Jerarquía de totales (un grupo positivo = suma de otros dos positivos) y sumas repetidas
  const sumFreq = new Map();
  for (const s of allGroupSums) {
    if (s > 0) sumFreq.set(s, (sumFreq.get(s) || 0) + 1);
  }
  let nSumasRep = 0;
  for (const s of allGroupSums) {
    if (s > 0 && (sumFreq.get(s) || 0) >= 2) nSumasRep++;
  }

  let nJerarquia = 0;
  const nG = allGroupSums.length;
  if (nG >= 3) {
    for (let a = 0; a < nG; a++) {
      const target = allGroupSums[a];
      if (target <= 0) continue;
      let found = false;
      for (let b = 0; b < nG && !found; b++) {
        if (b === a || allGroupSums[b] <= 0 || allGroupSums[b] >= target) continue;
        for (let c = b + 1; c < nG; c++) {
          if (c === a || allGroupSums[c] <= 0) continue;
          if (allGroupSums[b] + allGroupSums[c] === target) {
            found = true;
            break;
          }
        }
      }
      if (found) nJerarquia++;
    }
  }

  // Cierre: por defecto las 2 últimas cuerdas físicas (ignorarVaciosCola = false)
  let colaVals = [];
  if (cfg.ignorarVaciosCola) {
    const nonNulls = valores.filter(v => v !== null);
    if (nonNulls.length >= 2) colaVals = nonNulls.slice(-2);
  } else if (valores.length >= 2 && valores[valores.length - 2] !== null && valores[valores.length - 1] !== null) {
    colaVals = [valores[valores.length - 2], valores[valores.length - 1]];
  }

  let desbalanceCola = Infinity;
  let scoreCola = 0;
  if (colaVals.length === 2 && colaVals[0] + colaVals[1] > 0) {
    desbalanceCola = Math.abs(colaVals[0] - colaVals[1]) / (colaVals[0] + colaVals[1]);
    scoreCola = desbalanceCola === 0
      ? 1
      : Math.max(0, 1 - desbalanceCola / Math.max(0.01, cfg.tolCola));
  }

  const rasgos = {
    bloques: Number.isFinite(bloques.desbalance) && bloques.desbalance <= cfg.tolBloques,
    pares: nPares >= 2,
    color: scoreColor >= 0.70,
    jerarquia: nJerarquia >= 1,
    sumasRep: nSumasRep >= 2,
    cierre: colaVals.length === 2 && colaVals[0] > 0 && colaVals[0] === colaVals[1],
  };
  const nPresentes = Object.values(rasgos).filter(Boolean).length;

  const wColorActive = colores.length ? cfg.wColor : 0;
  const wSum = cfg.wBloques + cfg.wPares + wColorActive + cfg.wCola;
  const puntaje = wSum > 0
    ? ((cfg.wBloques * scoreBloques + cfg.wPares * scorePares + wColorActive * scoreColor + cfg.wCola * scoreCola) / wSum) * 100
    : 0;

  return {
    puntaje,
    bloques,
    scoreBloques,
    nPares,
    paresIndices,
    scorePares,
    scoreColor,
    conColor,
    nJerarquia,
    nSumasRep,
    rasgos,
    nPresentes,
    colaVals,
    desbalanceCola,
    scoreCola,
    vaciosA: bloques.vaciosA ?? 0,
    vaciosB: bloques.vaciosB ?? 0,
    vaciosTotal,
  };
}

export function evaluarFormaHuanuco(ficha, opts = {}) {
  const items = ficha.cuerdas.map(c => ({ valor: c.valor, color: c.color }));
  const groupSizes = (ficha.grupos && ficha.grupos.length)
    ? ficha.grupos.map(g => g.cuerdas.length)
    : [items.length];
  return evaluarValoresEnEstructura(items, groupSizes, opts);
}

// ---------- Ficha de referencia oficial: Modelo de Huánuco (QU1001, 26 cuerdas nivel 1) ----------
const HUANUCO_RAW = [
  [1, 400, "W", "G1"], [2, 400, "W:KB", "G1"],
  [3, 150, "KB", "G2"], [4, 150, "KB", "G2"], [5, 200, "W", "G2"], [6, 200, "W", "G2"],
  [7, 120, "AB", "G3"], [8, 60, "AB", "G3"], [9, 120, "AB", "G3"], [10, 60, "AB", "G3"], [11, 400, "W", "G3"], [12, 40, "W", "G3"],
  [13, 240, "AB", "G4"], [14, 40, "W", "G4"], [15, 40, "W", "G4"], [16, 40, "W", "G4"], [17, 60, "W", "G4"], [18, 40, "AB", "G4"], [19, 40, "W", "G4"], [20, 40, "W", "G4"], [21, 40, "W", "G4"],
  [22, 68, "BL", "G5"], [23, 40, "GG", "G5"], [24, 40, "GG", "G5"],
  [25, 500, "W", "G6"],
  [26, 500, "W:KB", "G7"],
];

export const HUANUCO_REF = (() => {
  const cuerdas = HUANUCO_RAW.map(([posicion, valor, color, grupo]) => ({
    uid: `huanuco:cord:${posicion}`,
    nivel: 1,
    parent_uid: null,
    clasificacion: "",
    posicion,
    color,
    estado_color: "complete",
    valor,
    estado_valor: "available",
    grupo,
    grupo_ordinal: Number(grupo.slice(1)),
    posicion_cm: null,
    n_nudos: null,
    hijas: [],
  }));
  // Subsidiarias oficiales del modelo QU1001 (3.1 y 4.1)
  cuerdas[2].hijas.push({
    uid: "huanuco:cord:3.1",
    nivel: 2,
    parent_uid: "huanuco:cord:3",
    clasificacion: "",
    posicion: 1,
    color: "BL",
    estado_color: "complete",
    valor: 10,
    estado_valor: "available",
    grupo: "G2",
    hijas: [],
  });
  cuerdas[3].hijas.push({
    uid: "huanuco:cord:4.1",
    nivel: 2,
    parent_uid: "huanuco:cord:4",
    clasificacion: "",
    posicion: 1,
    color: "BL",
    estado_color: "complete",
    valor: 20,
    estado_valor: "available",
    grupo: "G2",
    hijas: [],
  });
  const HUANUCO_SPACING = { G1: 2.0, G2: 4.0, G3: 2.0, G4: 3.0, G5: 6.0, G6: 2.0, G7: null };
  const grupos = [];
  cuerdas.forEach((c, i) => {
    const last = grupos[grupos.length - 1];
    if (!last || last.id !== c.grupo) {
      const sp = HUANUCO_SPACING[c.grupo] ?? null;
      grupos.push({
        id: c.grupo, index: grupos.length, inicio: i, fin: i, cuerdas: [c],
        suma: c.valor, conValor: 1, inicioCm: null, spacingCm: sp, espacioDespuesCm: sp,
      });
    } else {
      last.fin = i;
      last.cuerdas.push(c);
      last.suma += c.valor;
      last.conValor += 1;
    }
  });
  return {
    codigo_qu: "QU1001",
    codigo_kh: "QU1001-REF",
    alias: "Huánuco (modelo 1549)",
    esReferencia: true,
    cuerdas,
    grupos,
    n: cuerdas.length,
    nSubsidiarias: 2,
    completitud: 1,
  };
})();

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

export function pruebaMezclasHuanuco(ficha, opts = {}, { nMezclas = 2000, seed = 42 } = {}) {
  const items = ficha.cuerdas.map(c => ({ valor: c.valor, color: c.color }));
  const groupSizes = (ficha.grupos && ficha.grupos.length)
    ? ficha.grupos.map(g => g.cuerdas.length)
    : [items.length];
  const real = evaluarValoresEnEstructura(items, groupSizes, opts);
  const rand = mulberry32(seed);

  let igualOMejorPuntaje = 0;
  let igualOMejorBloques = 0;
  let igualOMejorPares = 0;
  let igualOMejorColor = 0;
  let igualOMejorJerarquia = 0;
  let igualOMejorSumasRep = 0;
  let igualOMejorCierre = 0;
  const nulos = [];
  const step = Math.max(1, Math.floor(nMezclas / 300));

  for (let k = 0; k < nMezclas; k++) {
    const ev = evaluarValoresEnEstructura(shuffle(items, rand), groupSizes, opts);
    if (ev.puntaje >= real.puntaje - 1e-9) igualOMejorPuntaje++;
    if (ev.bloques.desbalance <= real.bloques.desbalance + 1e-9) igualOMejorBloques++;
    if (ev.nPares >= real.nPares) igualOMejorPares++;
    if (ev.scoreColor >= real.scoreColor - 1e-9) igualOMejorColor++;
    if (ev.nJerarquia >= real.nJerarquia) igualOMejorJerarquia++;
    if (ev.nSumasRep >= real.nSumasRep) igualOMejorSumasRep++;
    if (ev.scoreCola >= real.scoreCola - 1e-9) igualOMejorCierre++;
    if (k % step === 0 && nulos.length < 300) nulos.push(ev.puntaje);
  }

  return {
    ...real,
    p: (1 + igualOMejorPuntaje) / (1 + nMezclas),
    pBloques: (1 + igualOMejorBloques) / (1 + nMezclas),
    pPares: (1 + igualOMejorPares) / (1 + nMezclas),
    pColor: (1 + igualOMejorColor) / (1 + nMezclas),
    pJerarquia: (1 + igualOMejorJerarquia) / (1 + nMezclas),
    pSumasRep: (1 + igualOMejorSumasRep) / (1 + nMezclas),
    pCierre: (1 + igualOMejorCierre) / (1 + nMezclas),
    nulos,
    nMezclas,
  };
}

// Corrección por comparaciones múltiples (Benjamini-Hochberg). Devuelve q-valores.
export function benjaminiHochberg(ps) {
  if (!ps.length) return [];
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

// Grupo de control: compara los 6 rasgos entre fichas redondas vs. fichas evaluables NO redondas
export function evaluarGrupoControl(fichas, { minCuerdas = 10, minPorcentaje = 0.8, base = 10 } = {}, opts = {}) {
  const redondas = [];
  const control = [];
  for (const f of fichas) {
    const pct = porcentajeRedondos(f, base);
    if (pct.conValor < minCuerdas) continue;
    const ev = evaluarFormaHuanuco(f, opts);
    if (pct.porcentaje >= minPorcentaje) redondas.push(ev);
    else control.push(ev);
  }

  const summarize = (arr) => {
    const n = arr.length;
    const tasas = {};
    for (const m of RASGOS_META) {
      const cnt = arr.filter(ev => ev.rasgos[m.key]).length;
      tasas[m.key] = n ? cnt / n : 0;
    }
    const mediaPresentes = n ? arr.reduce((a, ev) => a + ev.nPresentes, 0) / n : 0;
    const mediaPuntaje = n ? arr.reduce((a, ev) => a + ev.puntaje, 0) / n : 0;
    return { n, tasas, mediaPresentes, mediaPuntaje };
  };

  return {
    redondas: summarize(redondas),
    control: summarize(control),
  };
}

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

// Grupo de control: compara los 6 rasgos entre fichas redondas vs. fichas evaluables NO redondas
