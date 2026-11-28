import * as d3 from "d3";

const ASCHER_MAP = {
  W:  { hex: "#EFE9D8", name: "Blanco / Crudo" },
  LC: { hex: "#DDD3BD", name: "Crema claro" },
  LK: { hex: "#A89F8D", name: "Caqui claro" },
  MG: { hex: "#8B8E85", name: "Gris medio" },
  AB: { hex: "#C89F70", name: "Marrón claro-medio" },
  LB: { hex: "#B98C5E", name: "Marrón claro" },
  YB: { hex: "#D4AE5E", name: "Marrón amarillento" },
  CB: { hex: "#9E6B43", name: "Canela" },
  MB: { hex: "#7C5438", name: "Marrón medio" },
  HB: { hex: "#684735", name: "Marrón oscuro-medio" },
  KB: { hex: "#574131", name: "Marrón oliva" },
  DB: { hex: "#432B1D", name: "Marrón oscuro" },
  BB: { hex: "#282320", name: "Negro / Café muy oscuro" },
  RD: { hex: "#A32A29", name: "Rojo" },
  FR: { hex: "#BC4838", name: "Rojo vivo" },
  RB: { hex: "#8B3E34", name: "Rojo amarronado" },
  RM: { hex: "#9E5C4D", name: "Rojo terroso" },
  PK: { hex: "#CC8C88", name: "Rosado" },
  PR: { hex: "#6E4968", name: "Púrpura" },
  PB: { hex: "#6A4E5A", name: "Púrpura amarronado" },
  B:  { hex: "#385673", name: "Azul" },
  BL: { hex: "#385673", name: "Azul" },
  BG: { hex: "#4E746F", name: "Azul verdoso" },
  GG: { hex: "#587450", name: "Verde" },
  G:  { hex: "#6E7F6B", name: "Gris verdoso" },
};

export function ascherColor(code) {
  if (!code) return { hex: "#9A8F80", secondary: null, variegated: false, label: "Sin registro" };
  const tokens = code.toUpperCase().match(/[A-Z]{1,2}/g) || [];
  const primary = ASCHER_MAP[tokens[0]] || { hex: "#8C7D6B", name: tokens[0] || code };
  const secondary = tokens[1] ? (ASCHER_MAP[tokens[1]]?.hex ?? null) : null;
  const variegated = code.includes(":") || code.includes("-") || tokens.length > 1;
  return {
    hex: primary.hex,
    secondary,
    variegated,
    label: `${code} (${primary.name})`,
  };
}

export function renderSensibilidadD3(container, tabla, activeMin, activePct) {
  const el = typeof container === "string" ? document.querySelector(container) : container;
  if (!el) return;
  el.innerHTML = "";
  if (!tabla || !tabla.length) return;

  const pctCols = ["70%", "80%", "90%", "100%"];
  const margin = { top: 28, right: 12, bottom: 12, left: 108 };
  const cellW = 66;
  const cellH = 38;
  const width = margin.left + pctCols.length * cellW + margin.right;
  const height = margin.top + tabla.length * cellH + margin.bottom;

  const allVals = tabla.flatMap(r => pctCols.map(c => r[c] ?? 0));
  const maxVal = Math.max(1, d3.max(allVals) || 1);
  const color = d3.scaleLinear()
    .domain([0, maxVal * 0.45, maxVal])
    .range(["#FAF6EC", "#E2B66D", "#9E2A2B"]);

  const svg = d3.select(el)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidYMid meet")
    .attr("class", "d3-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  pctCols.forEach((col, ci) => {
    g.append("text")
      .attr("x", ci * cellW + cellW / 2)
      .attr("y", -10)
      .attr("text-anchor", "middle")
      .attr("class", "d3-axis-label")
      .text(`≥ ${col}`);
  });

  const activePctStr = `${Math.round(activePct * 100)}%`;

  tabla.forEach((row, ri) => {
    g.append("text")
      .attr("x", -10)
      .attr("y", ri * cellH + cellH / 2 + 4)
      .attr("text-anchor", "end")
      .attr("class", "d3-axis-label")
      .text(`≥ ${row.minCuerdas} (${row.fichasEvaluadas})`);

    pctCols.forEach((col, ci) => {
      const val = row[col] ?? 0;
      const isActive = row.minCuerdas === activeMin && col === activePctStr;
      const fill = color(val);

      g.append("rect")
        .attr("x", ci * cellW + 3)
        .attr("y", ri * cellH + 3)
        .attr("width", cellW - 6)
        .attr("height", cellH - 6)
        .attr("rx", 5)
        .attr("fill", fill)
        .attr("stroke", isActive ? "#1C1917" : "#E5DEC9")
        .attr("stroke-width", isActive ? 2.5 : 1);

      g.append("text")
        .attr("x", ci * cellW + cellW / 2)
        .attr("y", ri * cellH + cellH / 2 + 5)
        .attr("text-anchor", "middle")
        .attr("font-size", "12.5px")
        .attr("font-weight", isActive ? "700" : "600")
        .attr("font-family", "var(--mono)")
        .attr("fill", val > maxVal * 0.65 ? "#FFFDF9" : "#1C1917")
        .text(val);
    });
  });
}

function cordPointAt(cx, drift, mainY, len, t) {
  const mt = 1 - t;
  const p1x = cx + drift * 0.35;
  const p1y = mainY + len * 0.55;
  const p2x = cx + drift;
  const p2y = mainY + len;
  return {
    x: mt * mt * cx + 2 * mt * t * p1x + t * t * p2x,
    y: mt * mt * mainY + 2 * mt * t * p1y + t * t * p2y,
  };
}

function decomposeDecimal(val) {
  const n = Math.abs(Math.round(val));
  if (!n) return { thousands: 0, hundreds: 0, tens: 0, units: 0, summary: "0 (sin nudos)" };
  const thousands = Math.floor(n / 1000);
  const hundreds = Math.floor((n % 1000) / 100);
  const tens = Math.floor((n % 100) / 10);
  const units = n % 10;
  const parts = [];
  if (thousands) parts.push(`${thousands}M`);
  if (hundreds) parts.push(`${hundreds}C`);
  if (tens) parts.push(`${tens}D`);
  if (units) parts.push(`${units}U (${units === 1 ? "nudo en 8" : `nudo largo ×${units}`})`);
  return { thousands, hundreds, tens, units, summary: parts.join(" · ") };
}

function drawIncaKnots(gCord, cx, drift, mainY, len, val, fillHex, outlineHex, strokeW, compact) {
  const dec = decomposeDecimal(val);
  if (compact) {
    const tiers = [dec.thousands, dec.hundreds, dec.tens, dec.units].filter(d => d > 0).length;
    for (let k = 1; k <= tiers; k++) {
      const pt = cordPointAt(cx, drift, mainY, len, k / (tiers + 1));
      gCord.append("ellipse")
        .attr("cx", pt.x).attr("cy", pt.y)
        .attr("rx", strokeW * 0.95).attr("ry", strokeW * 0.72)
        .attr("fill", fillHex).attr("stroke", outlineHex).attr("stroke-width", 0.7);
    }
    return dec;
  }

  const hasThousands = dec.thousands > 0;
  const tiers = hasThousands
    ? [
        { count: dec.thousands, t: 0.16, kind: "simple" },
        { count: dec.hundreds,  t: 0.38, kind: "simple" },
        { count: dec.tens,      t: 0.60, kind: "simple" },
        { count: dec.units,     t: 0.82, kind: "unit" },
      ]
    : [
        { count: dec.hundreds,  t: 0.22, kind: "simple" },
        { count: dec.tens,      t: 0.50, kind: "simple" },
        { count: dec.units,     t: 0.78, kind: "unit" },
      ];

  const knotR = Math.max(2.1, strokeW * 0.85);
  const lightHighlight = d3.color(fillHex)?.brighter(0.65)?.formatHex() || "#FFF8EC";

  for (const tier of tiers) {
    if (!tier.count) continue;

    if (tier.kind === "simple") {
      // Nudo simple (vueltas apiladas para decenas, centenas, millares)
      const count = Math.min(9, tier.count);
      const span = Math.min(0.16, (count - 1) * 0.022);
      for (let m = 0; m < count; m++) {
        const tm = count === 1 ? tier.t : tier.t - span / 2 + (m / (count - 1)) * span;
        const pt = cordPointAt(cx, drift, mainY, len, Math.max(0.1, Math.min(0.92, tm)));
        const kg = gCord.append("g").attr("transform", `translate(${pt.x.toFixed(2)},${pt.y.toFixed(2)}) rotate(-16)`);
        kg.append("ellipse")
          .attr("rx", knotR * 1.15).attr("ry", knotR * 0.62)
          .attr("fill", fillHex)
          .attr("stroke", outlineHex)
          .attr("stroke-width", 0.8);
        kg.append("line")
          .attr("x1", -knotR * 0.7).attr("x2", knotR * 0.7)
          .attr("y1", -knotR * 0.15).attr("y2", knotR * 0.18)
          .attr("stroke", lightHighlight)
          .attr("stroke-width", 0.65)
          .attr("opacity", 0.7);
      }
    } else if (tier.count === 1) {
      // Nudo en ocho (unidad = 1)
      const pt = cordPointAt(cx, drift, mainY, len, tier.t);
      const r = knotR * 1.2;
      const fg = gCord.append("g").attr("transform", `translate(${pt.x.toFixed(2)},${pt.y.toFixed(2)})`);
      const pathD = `M 0 ${-r * 1.15} C ${r * 1.4} ${-r * 1.15}, ${r * 1.4} ${-r * 0.05}, 0 0 C ${-r * 1.4} ${r * 0.05}, ${-r * 1.4} ${r * 1.15}, 0 ${r * 1.15} C ${r * 1.4} ${r * 1.15}, ${r * 1.4} ${r * 0.05}, 0 0 C ${-r * 1.4} ${-r * 0.05}, ${-r * 1.4} ${-r * 1.15}, 0 ${-r * 1.15} Z`;
      fg.append("path")
        .attr("d", pathD)
        .attr("fill", fillHex)
        .attr("stroke", outlineHex)
        .attr("stroke-width", 1.1);
    } else {
      // Nudo largo con vueltas diagonales (unidades 2..9)
      const turns = Math.min(9, tier.count);
      const pt = cordPointAt(cx, drift, mainY, len, tier.t);
      const barrelH = Math.min(len * 0.24, Math.max(8, turns * 2.1));
      const barrelW = knotR * 1.9;
      const lg = gCord.append("g").attr("transform", `translate(${pt.x.toFixed(2)},${pt.y.toFixed(2)})`);
      lg.append("rect")
        .attr("x", -barrelW / 2).attr("y", -barrelH / 2)
        .attr("width", barrelW).attr("height", barrelH)
        .attr("rx", barrelW * 0.42)
        .attr("fill", fillHex)
        .attr("stroke", outlineHex)
        .attr("stroke-width", 0.9);
      for (let tIdx = 0; tIdx < turns; tIdx++) {
        const y0 = -barrelH / 2 + ((tIdx + 0.6) / (turns + 0.2)) * barrelH;
        lg.append("line")
          .attr("x1", -barrelW * 0.44).attr("x2", barrelW * 0.44)
          .attr("y1", y0 - 0.9).attr("y2", y0 + 0.9)
          .attr("stroke", outlineHex)
          .attr("stroke-width", 0.75)
          .attr("opacity", 0.85);
      }
    }
  }
  return dec;
}

function fmtEstadoValor(e) {
  if (e === "suma_de_valores_registrados") return "Valor registrado";
  if (e === "sin_nudos_registrados") return "Sin nudos registrados";
  if (e === "valor_de_nudo_cero_o_no_valido") return "Nudo cero / no válido";
  return e || "";
}

function fmtEstadoColor(e) {
  if (e === "un_codigo" || e === "complete") return "1 código";
  if (e === "varios_codigos") return "Varios códigos";
  if (e === "sin_codigo_completo") return "Código incompleto";
  if (e === "sin_registro_color") return "Sin registro";
  return e || "";
}

function drawSubsidiaries(gSubLayer, parentCord, parentPosLabel, px, drift, mainY, parentLen, cordStep, ficha, tooltipEl, depth = 1) {
  const hijas = parentCord.hijas || [];
  if (!hijas.length) return;

  hijas.forEach((sub, si) => {
    const t = Math.min(0.74, 0.24 + si * 0.14);
    const att = cordPointAt(px, drift, mainY, parentLen, t);
    const baseDx = Math.max(6, Math.min(13, cordStep * 0.44)) / depth;
    const stepDx = Math.max(4.5, Math.min(8, cordStep * 0.26)) / depth;
    const dx = baseDx + si * stepDx;
    const subLen = Math.max(16, Math.min(44, parentLen * (depth === 1 ? 0.46 : 0.62)));
    const sx = att.x + dx;
    const sy0 = att.y;
    const sy1 = att.y + subLen;

    const subCol = ascherColor(sub.color);
    const outlineHex = d3.color(subCol.hex)?.darker(1.25)?.formatHex() || "#2A1E16";
    const subW = depth === 1 ? 1.75 : 1.35;
    const branchPath = `M ${att.x.toFixed(2)} ${sy0.toFixed(2)} L ${sx.toFixed(2)} ${sy0.toFixed(2)} L ${sx.toFixed(2)} ${sy1.toFixed(2)}`;

    const sg = gSubLayer.append("g").attr("class", "sub-cord-node");
    if (sub.valor == null) {
      sg.append("path")
        .attr("d", branchPath)
        .attr("fill", "none")
        .attr("stroke", "#B8AE9D")
        .attr("stroke-width", subW * 0.85)
        .attr("stroke-dasharray", "2.5 2.5");
    } else {
      sg.append("path")
        .attr("d", branchPath)
        .attr("fill", "none")
        .attr("stroke", outlineHex)
        .attr("stroke-width", subW + 0.9)
        .attr("stroke-linecap", "round")
        .attr("stroke-linejoin", "round");
      sg.append("path")
        .attr("d", branchPath)
        .attr("fill", "none")
        .attr("stroke", subCol.hex)
        .attr("stroke-width", subW)
        .attr("stroke-linecap", "round")
        .attr("stroke-linejoin", "round");
    }

    sg.append("circle")
      .attr("cx", att.x).attr("cy", sy0)
      .attr("r", subW * 1.05)
      .attr("fill", subCol.hex)
      .attr("stroke", outlineHex)
      .attr("stroke-width", 0.75);

    sg.append("circle")
      .attr("cx", sx).attr("cy", sy1)
      .attr("r", subW * 0.72)
      .attr("fill", sub.valor == null ? "#FFFDF9" : outlineHex)
      .attr("stroke", outlineHex)
      .attr("stroke-width", sub.valor == null ? 0.9 : 0);

    sg.append("text")
      .attr("x", sx)
      .attr("y", sy1 + 9)
      .attr("text-anchor", "middle")
      .attr("font-family", "var(--mono)")
      .attr("font-size", "7.8px")
      .attr("font-weight", "600")
      .attr("fill", sub.valor == null ? "#8A7F70" : "#244363")
      .text(sub.valor != null ? sub.valor : "Ø");

    if (tooltipEl) {
      sg.append("rect")
        .attr("x", sx - 5)
        .attr("y", sy0 - 3)
        .attr("width", 10)
        .attr("height", subLen + 14)
        .attr("fill", "transparent")
        .style("cursor", "crosshair")
        .on("mouseenter", (event) => {
          const lvl = sub.nivel ?? depth + 1;
          const clasif = sub.clasificacion ? ` · ${sub.clasificacion}` : "";
          const estVal = fmtEstadoValor(sub.estado_valor);
          const estCol = fmtEstadoColor(sub.estado_color);
          tooltipEl.style.opacity = "1";
          tooltipEl.innerHTML = `
            <div class="tt-head">${ficha.codigo_kh} · Rama #${sub.posicion ?? si + 1} (de #${parentPosLabel}, nivel ${lvl}${clasif})</div>
            <div><strong>Valor:</strong> ${sub.valor != null ? sub.valor : "Vacío (no suma)"}${estVal ? ` · ${estVal}` : ""}</div>
            <div><strong>Color:</strong> <span class="swatch" style="background:${subCol.hex}"></span> ${subCol.label}${estCol ? ` · ${estCol}` : ""}</div>
            <div><strong>Grupo padre:</strong> ${sub.grupo || parentCord.grupo}</div>
          `;
          moveTooltip(event, tooltipEl);
        })
        .on("mousemove", (event) => moveTooltip(event, tooltipEl))
        .on("mouseleave", () => { tooltipEl.style.opacity = "0"; });
    }

    if (sub.hijas?.length) {
      drawSubsidiaries(gSubLayer, sub, `${parentPosLabel}.${sub.posicion ?? si + 1}`, sx, 0, sy0, subLen, cordStep, ficha, tooltipEl, depth + 1);
    }
  });
}

export function renderQuipuD3(container, ficha, evalResult, { compact = false, tooltipEl = null, onZoomChange = null, lengthMode = "valor", showSubs = true } = {}) {
  const el = typeof container === "string" ? document.querySelector(container) : container;
  if (!el) return null;
  el.innerHTML = "";
  if (!ficha || !ficha.cuerdas?.length) return null;

  const n = ficha.cuerdas.length;
  const grupos = ficha.grupos || [{ index: 0, inicio: 0, fin: n - 1, cuerdas: ficha.cuerdas, suma: 0, espacioDespuesCm: null }];

  // Distribución horizontal incorporando espacios en cm entre grupos (acotados para no aplastar cuerdas)
  const rawCordU = new Array(n);
  const rawGroupU = [];
  let cursorU = 0;
  grupos.forEach((grp, gi) => {
    const gStartU = cursorU;
    for (let idx = grp.inicio; idx <= grp.fin; idx++) {
      rawCordU[idx] = cursorU + 0.5;
      cursorU += 1;
    }
    const gEndU = cursorU;
    let gapU = 0;
    if (gi < grupos.length - 1) {
      const sp = grp.espacioDespuesCm;
      gapU = (sp !== null && sp > 0)
        ? Math.min(2.6, 0.45 + 0.62 * Math.sqrt(sp))
        : (compact ? 0.14 : 0.28);
      cursorU += gapU;
    }
    rawGroupU.push({ grp, gStartU, gEndU, gapU, sp: grp.espacioDespuesCm });
  });
  const totalUnits = Math.max(1, cursorU);

  const minStep = compact ? 4.2 : (n > 65 ? 8.5 : n > 45 ? 11.5 : 15);
  const margin = compact
    ? { top: 20, right: 10, bottom: 12, left: 10 }
    : { top: 66, right: 18, bottom: 38, left: 18 };

  const baseW = compact ? 340 : Math.max(680, margin.left + margin.right + totalUnits * minStep);
  const innerW = baseW - margin.left - margin.right;
  const unitPx = innerW / totalUnits;
  const cordStep = unitPx;
  const xScale = (i) => margin.left + rawCordU[i] * unitPx;

  const cordMaxLen = compact ? 62 : 140;
  const height = margin.top + cordMaxLen + margin.bottom;

  const nonNullVals = ficha.cuerdas.map(c => c.valor).filter(v => v !== null && v > 0);
  const maxVal = Math.max(10, d3.max(nonNullVals) || 10);
  const lenScale = d3.scaleSqrt().domain([0, maxVal]).range([compact ? 14 : 24, cordMaxLen]);

  const validLens = ficha.cuerdas.map(c => c.longitud_cm).filter(v => v != null && v > 0);
  const useCmLen = lengthMode === "cm" && validLens.length > 0;
  const cmLenScale = useCmLen
    ? d3.scaleLinear().domain([0, Math.max(10, d3.max(validLens))]).range([compact ? 12 : 20, cordMaxLen])
    : null;

  const svg = d3.select(el)
    .append("svg")
    .attr("viewBox", `0 0 ${baseW} ${height}`)
    .attr("preserveAspectRatio", "xMidYMid meet")
    .attr("class", `d3-svg quipu-svg${compact ? "" : " interactive-quipu"}`);

  const defs = svg.append("defs");
  const shadow = defs.append("filter").attr("id", "quipu-shadow").attr("x", "-20%").attr("y", "-10%").attr("width", "140%").attr("height", "130%");
  shadow.append("feDropShadow").attr("dx", "0.6").attr("dy", "1.2").attr("stdDeviation", "1.1").attr("flood-color", "#2A1E16").attr("flood-opacity", "0.22");

  const mainGrad = defs.append("linearGradient").attr("id", "quipu-main-grad").attr("x1", "0%").attr("y1", "0%").attr("x2", "0%").attr("y2", "100%");
  mainGrad.append("stop").attr("offset", "0%").attr("stop-color", "#7C5E44");
  mainGrad.append("stop").attr("offset", "55%").attr("stop-color", "#4A3423");
  mainGrad.append("stop").attr("offset", "100%").attr("stop-color", "#322216");

  const viewport = svg.append("g").attr("class", "quipu-viewport");
  const mainY = margin.top;

  // Bandas de grupos contiguos (grupo_uid) y etiquetas de espaciado en cm
  const groupBounds = rawGroupU.map(({ grp, gStartU, gEndU, gapU, sp }) => ({
    grp,
    gx0: margin.left + gStartU * unitPx,
    gx1: margin.left + gEndU * unitPx,
    gapPx: gapU * unitPx,
    sp,
  }));

  groupBounds.forEach(({ grp, gx0, gx1, gapPx, sp }, gi) => {
    const gw = Math.max(2, gx1 - gx0);

    if (gi % 2 === 0) {
      viewport.append("rect")
        .attr("x", gx0)
        .attr("y", mainY - (compact ? 12 : 20))
        .attr("width", gw)
        .attr("height", cordMaxLen + (compact ? 20 : 28))
        .attr("rx", 4)
        .attr("fill", "#EFE9DA")
        .attr("opacity", 0.55);
    }

    if (!compact && gw >= 14 && (grupos.length <= 24 || gw >= 18)) {
      const gFont = gw >= 34 ? "9.5px" : gw >= 22 ? "7.4px" : "5.8px";
      viewport.append("line")
        .attr("x1", gx0 + 2).attr("x2", gx1 - 2)
        .attr("y1", mainY - 23).attr("y2", mainY - 23)
        .attr("stroke", "#A89B87").attr("stroke-width", 1.1);

      viewport.append("text")
        .attr("x", (gx0 + gx1) / 2)
        .attr("y", mainY - 30)
        .attr("text-anchor", "middle")
        .attr("font-size", gFont)
        .attr("font-family", "var(--mono)")
        .attr("fill", "#6B6257")
        .text(`G${gi + 1}${gw >= 44 ? `·${grp.suma}` : ""}`);
    }

    if (!compact && gi < groupBounds.length - 1 && sp !== null && sp > 0 && gapPx >= 9) {
      const nextGx0 = groupBounds[gi + 1].gx0;
      const midGap = (gx1 + nextGx0) / 2;
      const by = mainY + 18;
      viewport.append("line")
        .attr("x1", gx1 + 1.5).attr("x2", nextGx0 - 1.5)
        .attr("y1", by).attr("y2", by)
        .attr("stroke", "#A89B87").attr("stroke-width", 0.85);
      [gx1 + 1.5, nextGx0 - 1.5].forEach(tx => {
        viewport.append("line")
          .attr("x1", tx).attr("x2", tx)
          .attr("y1", by - 2.5).attr("y2", by + 2.5)
          .attr("stroke", "#A89B87").attr("stroke-width", 0.85);
      });
      if (gapPx >= 11) {
        const spNum = Number.isInteger(sp) ? sp : sp.toFixed(1);
        const spTxt = gapPx >= 26 ? `${spNum} cm` : gapPx >= 17 ? `${spNum}cm` : `${spNum}`;
        const spFont = gapPx >= 26 ? "8.5px" : gapPx >= 17 ? "6.2px" : "5.2px";
        viewport.append("text")
          .attr("x", midGap)
          .attr("y", by + 9.5)
          .attr("text-anchor", "middle")
          .attr("font-size", spFont)
          .attr("font-family", "var(--mono)")
          .attr("fill", "#7A6F62")
          .text(spTxt);
      }
    }
  });

  const boundaryX = (cordIdx) => {
    const gMatch = groupBounds.findIndex(gb => gb.grp.fin + 1 === cordIdx);
    if (gMatch >= 0 && gMatch < groupBounds.length - 1) {
      return (groupBounds[gMatch].gx1 + groupBounds[gMatch + 1].gx0) / 2;
    }
    if (cordIdx <= 0) return margin.left;
    if (cordIdx >= n) return baseW - margin.right;
    return (xScale(cordIdx - 1) + xScale(cordIdx)) / 2;
  };

  // Líneas de corte entre K bloques (2, 3 o 4)
  const rawCortes = evalResult?.bloques?.cortesCuerda;
  const cortes = Array.isArray(rawCortes) && rawCortes.length
    ? rawCortes.filter(idx => idx > 0 && idx < n)
    : ((evalResult?.bloques?.corteCuerda ?? -1) > 0 && evalResult.bloques.corteCuerda < n ? [evalResult.bloques.corteCuerda] : []);
  const sumas = evalResult?.bloques?.sumas || (evalResult?.bloques ? [evalResult.bloques.A, evalResult.bloques.B] : []);

  cortes.forEach((cutIdx) => {
    const cutX = boundaryX(cutIdx);
    viewport.append("line")
      .attr("x1", cutX).attr("x2", cutX)
      .attr("y1", mainY - (compact ? 14 : 40))
      .attr("y2", mainY + cordMaxLen + (compact ? 6 : 20))
      .attr("stroke", "#9E2A2B")
      .attr("stroke-width", compact ? 1.5 : 2)
      .attr("stroke-dasharray", "5 4");
  });

  if (!compact && cortes.length && sumas.length === cortes.length + 1) {
    const blockNames = ["A", "B", "C", "D"];
    const blockColors = ["#2D4A68", "#8A621A", "#587450", "#6E4968"];
    const spans = [0, ...cortes, n];
    for (let bi = 0; bi < sumas.length; bi++) {
      const bx0 = boundaryX(spans[bi]);
      const bx1 = boundaryX(spans[bi + 1]);
      const bMid = (bx0 + bx1) / 2;
      viewport.append("text")
        .attr("x", bMid)
        .attr("y", 14)
        .attr("text-anchor", "middle")
        .attr("font-size", sumas.length > 2 ? "10px" : "11px")
        .attr("font-weight", "700")
        .attr("fill", blockColors[bi] || "#1C1917")
        .text(`${blockNames[bi]}: ${sumas[bi].toLocaleString("es-PE")}`);
    }
  }

  // Arcos dorados para pares iguales seguidos
  const pares = evalResult?.paresIndices || [];
  pares.forEach((idx) => {
    const x1 = xScale(idx);
    const x2 = xScale(idx + 1);
    const xm = (x1 + x2) / 2;
    const arcH = Math.min(13, Math.max(6, cordStep * 0.55));
    viewport.append("path")
      .attr("d", `M ${x1} ${mainY + 5} Q ${xm} ${mainY + 5 + arcH} ${x2} ${mainY + 5}`)
      .attr("fill", "none")
      .attr("stroke", "#C48F2A")
      .attr("stroke-width", compact ? 1.3 : 2)
      .attr("opacity", 0.9);
  });

  // Cuerda principal horizontal trenzada
  const mainX0 = margin.left - 8;
  const mainX1 = baseW - margin.right + 8;
  const mainW = compact ? 3.5 : 5.4;
  const mainG = viewport.append("g").attr("filter", compact ? null : "url(#quipu-shadow)");
  mainG.append("line")
    .attr("x1", mainX0).attr("x2", mainX1)
    .attr("y1", mainY).attr("y2", mainY)
    .attr("stroke", "url(#quipu-main-grad)")
    .attr("stroke-width", mainW)
    .attr("stroke-linecap", "round");
  mainG.append("line")
    .attr("x1", mainX0 + 3).attr("x2", mainX1 - 3)
    .attr("y1", mainY).attr("y2", mainY)
    .attr("stroke", "#A68767")
    .attr("stroke-width", mainW * 0.42)
    .attr("stroke-dasharray", "2.5 4.5")
    .attr("opacity", 0.65);
  // Nudos terminales de la cuerda principal
  [mainX0, mainX1].forEach(ex => {
    mainG.append("ellipse")
      .attr("cx", ex).attr("cy", mainY)
      .attr("rx", mainW * 0.72).attr("ry", mainW * 0.88)
      .attr("fill", "#4A3423").attr("stroke", "#241810").attr("stroke-width", 0.9);
  });

  // Cuerdas colgantes
  const cordsG = viewport.append("g").attr("filter", compact ? null : "url(#quipu-shadow)");
  const cordMeta = [];
  ficha.cuerdas.forEach((c, i) => {
    const cx = xScale(i);
    const col = ascherColor(c.color);
    const isNull = c.valor === null;
    const len = useCmLen
      ? (c.longitud_cm != null && c.longitud_cm > 0 ? cmLenScale(c.longitud_cm) : (compact ? 16 : 26))
      : (isNull ? (compact ? 16 : 26) : lenScale(c.valor));
    const strokeW = compact ? Math.max(1.4, Math.min(2.8, cordStep * 0.42)) : Math.max(2.1, Math.min(4.4, cordStep * 0.36));
    const drift = Math.sin(i * 1.7 + 0.4) * (compact ? 0.9 : 2.1);
    cordMeta.push({ c, i, cx, drift, len });
    const p1 = { x: cx + drift * 0.35, y: mainY + len * 0.55 };
    const p2 = { x: cx + drift, y: mainY + len };
    const pathD = `M ${cx} ${mainY} Q ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;

    const gCord = cordsG.append("g").attr("class", "cord-node");
    if (!compact) {
      const numFont = cordStep >= 15 ? "7.5px" : cordStep >= 11 ? "6px" : "4.9px";
      gCord.append("text")
        .attr("x", cx)
        .attr("y", mainY - 10)
        .attr("text-anchor", "middle")
        .attr("font-family", "var(--mono)")
        .attr("font-size", numFont)
        .attr("fill", "#8A7F70")
        .text(c.posicion ?? i + 1);
    }
    const outlineHex = d3.color(col.hex)?.darker(1.25)?.formatHex() || "#2A1E16";
    const plyLight = col.variegated && col.secondary
      ? col.secondary
      : (d3.color(col.hex)?.brighter(0.45)?.formatHex() || "#EAE2D0");

    if (isNull) {
      gCord.append("path")
        .attr("d", pathD)
        .attr("fill", "none")
        .attr("stroke", "#B8AE9D")
        .attr("stroke-width", Math.max(1.2, strokeW * 0.68))
        .attr("stroke-dasharray", "3 3");
      gCord.append("circle")
        .attr("cx", p2.x).attr("cy", p2.y)
        .attr("r", compact ? 1.8 : 2.8)
        .attr("fill", "#FFFDF9")
        .attr("stroke", c.estado_valor === "valor_de_nudo_cero_o_no_valido" ? "#9E2A2B" : "#9A8F80")
        .attr("stroke-width", 1.2);
      if (!compact) {
        const esInv = c.estado_valor === "valor_de_nudo_cero_o_no_valido";
        gCord.append("text")
          .attr("x", p2.x)
          .attr("y", p2.y + 12)
          .attr("text-anchor", "middle")
          .attr("font-family", "var(--mono)")
          .attr("font-size", "9px")
          .attr("font-weight", esInv ? "700" : "500")
          .attr("fill", esInv ? "#9E2A2B" : "#8A7F70")
          .text(esInv ? "?" : "Ø");
      }
    } else {
      // Contorno sutil para dar volumen cilíndrico
      gCord.append("path")
        .attr("d", pathD)
        .attr("fill", "none")
        .attr("stroke", outlineHex)
        .attr("stroke-width", strokeW + 1.1)
        .attr("stroke-linecap", "round");

      // Cuerpo principal de fibra Ascher
      gCord.append("path")
        .attr("d", pathD)
        .attr("fill", "none")
        .attr("stroke", col.hex)
        .attr("stroke-width", strokeW)
        .attr("stroke-linecap", "round");

      // Hebra trenzada helicoidal (2-ply twist)
      gCord.append("path")
        .attr("d", pathD)
        .attr("fill", "none")
        .attr("stroke", plyLight)
        .attr("stroke-width", Math.max(0.9, strokeW * 0.44))
        .attr("stroke-dasharray", col.variegated ? "3.5 3.5" : "2 4.5")
        .attr("opacity", col.variegated ? 0.92 : 0.45);

      // Lazado (half-hitch) abrazando la cuerda principal
      const collarW = strokeW * 0.95;
      gCord.append("rect")
        .attr("x", cx - collarW).attr("y", mainY - mainW * 0.62)
        .attr("width", collarW * 2).attr("height", mainW * 1.24)
        .attr("rx", collarW * 0.55)
        .attr("fill", col.hex)
        .attr("stroke", outlineHex)
        .attr("stroke-width", 0.9);

      // Nudos decimales incas auténticos
      const decInfo = drawIncaKnots(gCord, cx, drift, mainY, len, c.valor, col.hex, outlineHex, strokeW, compact);

      // Remate inferior de la cuerda
      gCord.append("circle")
        .attr("cx", p2.x).attr("cy", p2.y)
        .attr("r", strokeW * 0.42)
        .attr("fill", outlineHex);

      if (!compact) {
        const rotate = n > 30 || cordStep < 14;
        const valFont = cordStep >= 15 ? "10px" : cordStep >= 11 ? "8px" : "6.8px";
        const txt = gCord.append("text")
          .attr("x", p2.x)
          .attr("y", p2.y + 12)
          .attr("text-anchor", rotate ? "end" : "middle")
          .attr("font-size", valFont)
          .attr("font-family", "var(--mono)")
          .attr("fill", "#2B2623")
          .text(c.valor);
        if (rotate) {
          txt.attr("transform", `rotate(-50, ${p2.x}, ${p2.y + 10})`);
        }
      }

      if (!compact && tooltipEl) {
        gCord.append("rect")
          .attr("x", cx - Math.max(5, cordStep / 2))
          .attr("y", mainY - 6)
          .attr("width", Math.max(10, cordStep))
          .attr("height", len + 26)
          .attr("fill", "transparent")
          .style("cursor", "crosshair")
          .on("mouseenter", (event) => {
            const estVal = fmtEstadoValor(c.estado_valor);
            const estCol = fmtEstadoColor(c.estado_color);
            const posCmTxt = c.posicion_cm != null ? ` (${c.posicion_cm} cm)` : "";
            const longTxt = `<div><strong>Longitud:</strong> ${c.longitud_cm != null ? `${c.longitud_cm} cm` : "—"}</div>`;
            const subTxt = c.hijas?.length ? `<div><strong>Subsidiarias:</strong> ${c.hijas.length} (${c.hijas.map(h => h.valor ?? "Ø").join(", ")})</div>` : "";
            const incTxt = c.incidencias?.length ? `<div style="color:#9e2a2b"><strong>⚠ Incidencia:</strong> ${c.incidencias.join(", ")}</div>` : "";
            tooltipEl.style.opacity = "1";
            tooltipEl.innerHTML = `
              <div class="tt-head">${ficha.codigo_kh} · Pos. ${c.posicion ?? i + 1}${posCmTxt}</div>
              <div><strong>Valor:</strong> ${c.valor}${estVal ? ` · ${estVal}` : ""}</div>
              <div><strong>Nudos incas:</strong> ${decInfo.summary}</div>
              ${longTxt}
              <div><strong>Color:</strong> <span class="swatch" style="background:${col.hex}"></span> ${col.label}${estCol ? ` · ${estCol}` : ""}</div>
              <div><strong>Grupo:</strong> ${c.grupo}${c.n_nudos != null ? ` · <strong>Reg. nudos:</strong> ${c.n_nudos}` : ""}</div>
              ${subTxt}
              ${incTxt}
            `;
            moveTooltip(event, tooltipEl);
          })
          .on("mousemove", (event) => moveTooltip(event, tooltipEl))
          .on("mouseleave", () => { tooltipEl.style.opacity = "0"; });
      }
    }

    if (isNull && !compact && tooltipEl) {
      gCord.append("rect")
        .attr("x", cx - Math.max(5, cordStep / 2))
        .attr("y", mainY - 6)
        .attr("width", Math.max(10, cordStep))
        .attr("height", len + 20)
        .attr("fill", "transparent")
        .style("cursor", "crosshair")
        .on("mouseenter", (event) => {
          const estVal = fmtEstadoValor(c.estado_valor);
          const estCol = fmtEstadoColor(c.estado_color);
          const posCmTxt = c.posicion_cm != null ? ` (${c.posicion_cm} cm)` : "";
          const longTxt = `<div><strong>Longitud:</strong> ${c.longitud_cm != null ? `${c.longitud_cm} cm` : "—"}</div>`;
          const subTxt = c.hijas?.length ? `<div><strong>Subsidiarias:</strong> ${c.hijas.length} (${c.hijas.map(h => h.valor ?? "Ø").join(", ")})</div>` : "";
          const incTxt = c.incidencias?.length ? `<div style="color:#9e2a2b"><strong>⚠ Incidencia:</strong> ${c.incidencias.join(", ")}</div>` : "";
          tooltipEl.style.opacity = "1";
          tooltipEl.innerHTML = `
            <div class="tt-head">${ficha.codigo_kh} · Pos. ${c.posicion ?? i + 1}${posCmTxt}</div>
            <div><strong>Valor:</strong> Vacío (no suma)${estVal ? ` · ${estVal}` : ""}</div>
            ${longTxt}
            <div><strong>Color:</strong> <span class="swatch" style="background:${col.hex}"></span> ${col.label}${estCol ? ` · ${estCol}` : ""}</div>
            <div><strong>Grupo:</strong> ${c.grupo}</div>
            ${subTxt}
            ${incTxt}
          `;
          moveTooltip(event, tooltipEl);
        })
        .on("mousemove", (event) => moveTooltip(event, tooltipEl))
        .on("mouseleave", () => { tooltipEl.style.opacity = "0"; });
    }
  });

  if (compact) return null;

  if (showSubs) {
    const subsG = viewport.append("g").attr("class", "subs-layer");
    cordMeta.forEach(({ c, i, cx, drift, len }) => {
      if (c.hijas?.length) {
        drawSubsidiaries(subsG, c, c.posicion ?? i + 1, cx, drift, mainY, len, cordStep, ficha, tooltipEl, 1);
      }
    });
  }

  const zoom = d3.zoom()
    .scaleExtent([0.75, 8])
    .on("zoom", (event) => {
      viewport.attr("transform", event.transform);
      if (onZoomChange) onZoomChange(event.transform.k);
    });

  svg.call(zoom).on("dblclick.zoom", null);
  svg.on("dblclick", () => {
    svg.transition().duration(200).call(zoom.transform, d3.zoomIdentity);
  });

  if (onZoomChange) onZoomChange(1);

  return {
    zoomIn: () => svg.transition().duration(180).call(zoom.scaleBy, 1.45),
    zoomOut: () => svg.transition().duration(180).call(zoom.scaleBy, 1 / 1.45),
    reset: () => svg.transition().duration(200).call(zoom.transform, d3.zoomIdentity),
  };
}

function moveTooltip(event, tooltipEl) {
  const x = Math.min(window.innerWidth - 260, event.clientX + 14);
  const y = Math.max(12, event.clientY - 12);
  tooltipEl.style.left = `${x}px`;
  tooltipEl.style.top = `${y}px`;
}

export function renderHistogramaD3(container, resultado) {
  const el = typeof container === "string" ? document.querySelector(container) : container;
  if (!el) return;
  el.innerHTML = "";
  if (!resultado || !resultado.nulos?.length) return;

  const margin = { top: 24, right: 18, bottom: 34, left: 38 };
  const width = 480;
  const height = 195;
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const x = d3.scaleLinear().domain([0, 100]).range([0, innerW]);
  const bins = d3.bin().domain([0, 100]).thresholds(24)(resultado.nulos);
  const maxCount = Math.max(1, d3.max(bins, d => d.length) || 1);
  const y = d3.scaleLinear().domain([0, maxCount]).nice().range([innerH, 0]);

  const svg = d3.select(el)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidYMid meet")
    .attr("class", "d3-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  g.append("g")
    .call(d3.axisLeft(y).ticks(5).tickSize(-innerW).tickFormat(""))
    .call(s => s.select(".domain").remove())
    .call(s => s.selectAll("line").attr("stroke", "#EAE2D0").attr("stroke-dasharray", "3 3"));

  g.append("g")
    .attr("transform", `translate(0,${innerH})`)
    .call(d3.axisBottom(x).ticks(8))
    .call(s => s.selectAll("text").attr("font-family", "var(--mono)").attr("font-size", "10.5px"));

  g.append("g")
    .call(d3.axisLeft(y).ticks(5))
    .call(s => s.selectAll("text").attr("font-family", "var(--mono)").attr("font-size", "10.5px"));

  const realScore = resultado.puntaje;

  g.selectAll("rect.bar")
    .data(bins)
    .join("rect")
    .attr("class", "bar")
    .attr("x", d => x(d.x0) + 1)
    .attr("y", d => y(d.length))
    .attr("width", d => Math.max(1, x(d.x1) - x(d.x0) - 2))
    .attr("height", d => innerH - y(d.length))
    .attr("rx", 2)
    .attr("fill", d => (d.x0 + d.x1) / 2 >= realScore ? "#9E2A2B" : "#C9BCA4")
    .attr("opacity", 0.9);

  const rx = x(Math.min(100, Math.max(0, realScore)));
  g.append("line")
    .attr("x1", rx).attr("x2", rx)
    .attr("y1", -6).attr("y2", innerH)
    .attr("stroke", "#9E2A2B")
    .attr("stroke-width", 2.5)
    .attr("stroke-dasharray", "5 3");

  g.append("text")
    .attr("x", rx > innerW * 0.65 ? rx - 6 : rx + 6)
    .attr("y", 8)
    .attr("text-anchor", rx > innerW * 0.65 ? "end" : "start")
    .attr("font-size", "11px")
    .attr("font-weight", "700")
    .attr("font-family", "var(--mono)")
    .attr("fill", "#9E2A2B")
    .text(`Real: ${realScore.toFixed(1)} (p=${resultado.p.toFixed(4)})`);

  svg.append("text")
    .attr("x", margin.left + innerW / 2)
    .attr("y", height - 4)
    .attr("text-anchor", "middle")
    .attr("font-size", "10.5px")
    .attr("fill", "#6B6257")
    .text("Puntaje en mezclas aleatorias (0–100)");
}

export function renderScatterD3(container, items, workerRes, selectedKh, { onSelect, tooltipEl = null } = {}) {
  const el = typeof container === "string" ? document.querySelector(container) : container;
  if (!el) return;
  el.innerHTML = "";
  if (!items || !items.length) return;

  const margin = { top: 18, right: 24, bottom: 34, left: 42 };
  const width = 460;
  const height = 195;
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const pts = items.map(item => {
    const f = item.ficha;
    const ev = item.eval;
    const w = workerRes?.get(f.codigo_kh);
    const desb = Number.isFinite(ev.bloques.desbalance) ? Math.min(60, ev.bloques.desbalance * 100) : 60;
    return {
      kh: f.codigo_kh,
      qu: f.codigo_qu,
      alias: f.alias,
      n: f.n,
      desb,
      puntaje: ev.puntaje,
      p: w ? w.p : null,
      q: w ? w.q : null,
    };
  });

  const maxX = Math.max(15, Math.ceil((d3.max(pts, d => d.desb) || 20) / 5) * 5);
  const x = d3.scaleLinear().domain([-2, maxX + 3]).range([0, innerW]);
  const y = d3.scaleLinear().domain([-6, 106]).range([innerH, 0]);
  const rScale = d3.scaleSqrt().domain([10, Math.max(20, d3.max(pts, d => d.n) || 60)]).range([4.5, 10.5]);

  const svg = d3.select(el)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidYMid meet")
    .attr("class", "d3-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  g.append("g")
    .call(d3.axisLeft(y).tickValues([0, 25, 50, 75, 100]).tickSize(-innerW).tickFormat(""))
    .call(s => s.select(".domain").remove())
    .call(s => s.selectAll("line").attr("stroke", "#EAE2D0").attr("stroke-dasharray", "3 3"));

  g.append("g")
    .attr("transform", `translate(0,${innerH})`)
    .call(d3.axisBottom(x).ticks(6).tickFormat(d => d >= 0 ? `${d}%` : ""))
    .call(s => s.selectAll("text").attr("font-family", "var(--mono)").attr("font-size", "10.5px"));

  g.append("g")
    .call(d3.axisLeft(y).tickValues([0, 25, 50, 75, 100]))
    .call(s => s.selectAll("text").attr("font-family", "var(--mono)").attr("font-size", "10.5px"));

  g.selectAll("circle.dot-pt")
    .data(pts)
    .join("circle")
    .attr("class", "dot-pt")
    .attr("cx", d => x(d.desb))
    .attr("cy", d => y(d.puntaje))
    .attr("r", d => rScale(d.n))
    .attr("fill", d => {
      if (d.q !== null && d.q < 0.05) return "#9E2A2B";
      if (d.p !== null && d.p < 0.1) return "#2D4A68";
      return "#B39B6D";
    })
    .attr("fill-opacity", 0.85)
    .attr("stroke", d => d.kh === selectedKh ? "#1C1917" : "#FFFDF9")
    .attr("stroke-width", d => d.kh === selectedKh ? 2.6 : 1.2)
    .style("cursor", "pointer")
    .on("click", (_, d) => { if (onSelect) onSelect(d.kh); })
    .on("mouseenter", (event, d) => {
      if (!tooltipEl) return;
      tooltipEl.style.opacity = "1";
      tooltipEl.innerHTML = `
        <div class="tt-head">${d.qu} / ${d.kh}${d.alias ? ` · ${d.alias}` : ""}</div>
        <div><strong>Puntaje:</strong> ${d.puntaje.toFixed(1)} / 100</div>
        <div><strong>Desbalance A/B:</strong> ${d.desb.toFixed(1)}% · <strong>n:</strong> ${d.n}</div>
        <div><strong>p / q:</strong> ${d.p !== null ? `${d.p.toFixed(4)} / ${d.q.toFixed(4)}` : "calculando…"}</div>
      `;
      moveTooltip(event, tooltipEl);
    })
    .on("mousemove", (event) => { if (tooltipEl) moveTooltip(event, tooltipEl); })
    .on("mouseleave", () => { if (tooltipEl) tooltipEl.style.opacity = "0"; });

  svg.append("text")
    .attr("x", margin.left + innerW / 2)
    .attr("y", height - 4)
    .attr("text-anchor", "middle")
    .attr("font-size", "10.5px")
    .attr("fill", "#6B6257")
    .text("Desbalance entre Bloques A y B (%) — menor es más equilibrado");

  svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -(margin.top + innerH / 2))
    .attr("y", 13)
    .attr("text-anchor", "middle")
    .attr("font-size", "10.5px")
    .attr("fill", "#6B6257")
    .text("Puntaje Huánuco");
}

export function renderControlD3(container, controlStats, { tooltipEl = null } = {}) {
  const el = typeof container === "string" ? document.querySelector(container) : container;
  if (!el) return;
  el.innerHTML = "";
  if (!controlStats || !controlStats.redondas || !controlStats.control) return;

  const traits = [
    { key: "bloques",   label: "Bloques" },
    { key: "pares",     label: "Pares grp." },
    { key: "color",     label: "Color grp." },
    { key: "jerarquia", label: "Jerarquía" },
    { key: "sumasRep",  label: "Sumas rep." },
    { key: "cierre",    label: "Cierre" },
  ];

  const data = traits.map(t => ({
    label: t.label,
    red: (controlStats.redondas.tasas[t.key] || 0) * 100,
    ctl: (controlStats.control.tasas[t.key] || 0) * 100,
  }));

  const margin = { top: 24, right: 16, bottom: 32, left: 36 };
  const width = 460;
  const height = 195;
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const x0 = d3.scaleBand().domain(data.map(d => d.label)).range([0, innerW]).paddingInner(0.24);
  const x1 = d3.scaleBand().domain(["red", "ctl"]).range([0, x0.bandwidth()]).padding(0.08);
  const y = d3.scaleLinear().domain([0, 100]).range([innerH, 0]);

  const svg = d3.select(el)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidYMid meet")
    .attr("class", "d3-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  g.append("g")
    .call(d3.axisLeft(y).tickValues([0, 25, 50, 75, 100]).tickSize(-innerW).tickFormat(""))
    .call(s => s.select(".domain").remove())
    .call(s => s.selectAll("line").attr("stroke", "#EAE2D0").attr("stroke-dasharray", "3 3"));

  g.append("g")
    .attr("transform", `translate(0,${innerH})`)
    .call(d3.axisBottom(x0))
    .call(s => s.selectAll("text").attr("font-family", "var(--mono)").attr("font-size", "9.5px"));

  g.append("g")
    .call(d3.axisLeft(y).tickValues([0, 25, 50, 75, 100]).tickFormat(d => `${d}%`))
    .call(s => s.selectAll("text").attr("font-family", "var(--mono)").attr("font-size", "9.5px"));

  const grp = g.selectAll("g.tgrp")
    .data(data)
    .join("g")
    .attr("transform", d => `translate(${x0(d.label)},0)`);

  [
    { key: "red", color: "#9E2A2B", name: `Redondas (n=${controlStats.redondas.n})` },
    { key: "ctl", color: "#BFB399", name: `Control no red. (n=${controlStats.control.n})` },
  ].forEach(series => {
    grp.append("rect")
      .attr("x", x1(series.key))
      .attr("y", d => y(d[series.key]))
      .attr("width", x1.bandwidth())
      .attr("height", d => innerH - y(d[series.key]))
      .attr("rx", 2)
      .attr("fill", series.color)
      .on("mouseenter", (event, d) => {
        if (!tooltipEl) return;
        tooltipEl.style.opacity = "1";
        tooltipEl.innerHTML = `
          <div class="tt-head">${d.label} · ${series.name}</div>
          <div><strong>Frecuencia:</strong> ${d[series.key].toFixed(1)}%</div>
        `;
        moveTooltip(event, tooltipEl);
      })
      .on("mousemove", (event) => { if (tooltipEl) moveTooltip(event, tooltipEl); })
      .on("mouseleave", () => { if (tooltipEl) tooltipEl.style.opacity = "0"; });
  });

  // Leyenda superior
  const leg = svg.append("g").attr("transform", `translate(${margin.left}, 11)`);
  leg.append("rect").attr("x", 0).attr("y", -8).attr("width", 9).attr("height", 9).attr("rx", 2).attr("fill", "#9E2A2B");
  leg.append("text").attr("x", 13).attr("y", 0).attr("font-size", "10px").attr("font-family", "var(--mono)").attr("fill", "#1C1917")
    .text(`Redondas (n=${controlStats.redondas.n}, ${controlStats.redondas.mediaPresentes.toFixed(1)}/6)`);
  leg.append("rect").attr("x", 215).attr("y", -8).attr("width", 9).attr("height", 9).attr("rx", 2).attr("fill", "#BFB399");
  leg.append("text").attr("x", 228).attr("y", 0).attr("font-size", "10px").attr("font-family", "var(--mono)").attr("fill", "#6B6257")
    .text(`Control no red. (n=${controlStats.control.n}, ${controlStats.control.mediaPresentes.toFixed(1)}/6)`);
}

export function renderRasgosQD3(container, workerItem, rasgosMeta, { tooltipEl = null } = {}) {
  const el = typeof container === "string" ? document.querySelector(container) : container;
  if (!el) return;
  el.innerHTML = "";
  if (!workerItem || !rasgosMeta?.length) return;

  const isRef = Boolean(workerItem.esReferencia);
  const rows = rasgosMeta.map(m => {
    const presente = Boolean(workerItem.rasgos?.[m.key]);
    const pVal = workerItem[m.pKey] ?? 1;
    const qVal = workerItem[m.qKey] ?? null;
    const stat = isRef || qVal === null ? pVal : qVal;
    const score = -Math.log10(Math.max(1e-6, stat));
    const sig = presente && stat < 0.05;
    return {
      key: m.key,
      label: m.label,
      presente,
      pVal,
      qVal,
      stat,
      score,
      sig,
    };
  });

  const cutoff = -Math.log10(0.05);
  const maxScore = Math.max(2.3, cutoff + 0.5, d3.max(rows, d => d.score) || 2.3);
  const margin = { top: 20, right: 86, bottom: 32, left: 108 };
  const width = 480;
  const height = 195;
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const x = d3.scaleLinear().domain([0, maxScore * 1.08]).range([0, innerW]);
  const y = d3.scaleBand().domain(rows.map(d => d.label)).range([0, innerH]).padding(0.28);

  const svg = d3.select(el)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidYMid meet")
    .attr("class", "d3-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  g.append("g")
    .call(d3.axisBottom(x).ticks(5).tickSize(innerH).tickFormat(""))
    .call(s => s.select(".domain").remove())
    .call(s => s.selectAll("line").attr("stroke", "#EAE2D0").attr("stroke-dasharray", "3 3"));

  g.append("g")
    .attr("transform", `translate(0,${innerH})`)
    .call(d3.axisBottom(x).ticks(5))
    .call(s => s.selectAll("text").attr("font-family", "var(--mono)").attr("font-size", "10px"));

  g.append("g")
    .call(d3.axisLeft(y))
    .call(s => s.selectAll("text").attr("font-family", "var(--mono)").attr("font-size", "10.5px").attr("fill", "#1C1917"));

  // Zona de significancia (< 0.05) a la derecha del umbral
  const cutX = x(cutoff);
  g.append("rect")
    .attr("x", cutX).attr("y", 0)
    .attr("width", Math.max(0, innerW - cutX)).attr("height", innerH)
    .attr("fill", "#2C6E49").attr("opacity", 0.06);

  g.selectAll("rect.rbar")
    .data(rows)
    .join("rect")
    .attr("class", "rbar")
    .attr("x", 0)
    .attr("y", d => y(d.label))
    .attr("width", d => Math.max(2, x(d.score)))
    .attr("height", y.bandwidth())
    .attr("rx", 3)
    .attr("fill", d => d.sig ? "#2C6E49" : (d.presente ? "#C48F2A" : "#CFC7B8"))
    .on("mouseenter", (event, d) => {
      if (!tooltipEl) return;
      tooltipEl.style.opacity = "1";
      tooltipEl.innerHTML = `
        <div class="tt-head">${d.label}</div>
        <div><strong>Estado:</strong> ${d.sig ? "Significativo (< 0.05)" : d.presente ? "Presente (no sig.)" : "Ausente en la ficha"}</div>
        <div><strong>p:</strong> ${d.pVal.toFixed(4)}${d.qVal !== null ? ` · <strong>q (BH):</strong> ${d.qVal.toFixed(4)}` : ""}</div>
      `;
      moveTooltip(event, tooltipEl);
    })
    .on("mousemove", (event) => { if (tooltipEl) moveTooltip(event, tooltipEl); })
    .on("mouseleave", () => { if (tooltipEl) tooltipEl.style.opacity = "0"; });

  g.selectAll("text.rval")
    .data(rows)
    .join("text")
    .attr("class", "rval")
    .attr("x", d => x(d.score) + 5)
    .attr("y", d => y(d.label) + y.bandwidth() / 2 + 3.5)
    .attr("font-family", "var(--mono)")
    .attr("font-size", "9.5px")
    .attr("font-weight", d => d.sig ? "700" : "500")
    .attr("fill", d => d.sig ? "#2C6E49" : "#6B6257")
    .text(d => `${isRef ? "p" : "q"}=${d.stat.toFixed(3)}${d.sig ? " ✓" : ""}`);

  g.append("line")
    .attr("x1", cutX).attr("x2", cutX)
    .attr("y1", -6).attr("y2", innerH)
    .attr("stroke", "#9E2A2B")
    .attr("stroke-width", 2)
    .attr("stroke-dasharray", "5 3");

  g.append("text")
    .attr("x", cutX)
    .attr("y", -9)
    .attr("text-anchor", "middle")
    .attr("font-family", "var(--mono)")
    .attr("font-size", "9.5px")
    .attr("font-weight", "700")
    .attr("fill", "#9E2A2B")
    .text(isRef ? "p = 0.05" : "q = 0.05");

  svg.append("text")
    .attr("x", margin.left + innerW / 2)
    .attr("y", height - 4)
    .attr("text-anchor", "middle")
    .attr("font-size", "10px")
    .attr("fill", "#6B6257")
    .text(`Evidencia estadística −log10(${isRef ? "p" : "q"}) · mayor = menos azar`);
}
