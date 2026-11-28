# Quipu · Nivel 3 & Nivel 2 — ¿Regularidad o coincidencia aritmética?

**Hackatón Global del Quipu 2026**
* **Pregunta principal (Nivel 3):** ¿Cómo demostrar que las correspondencias identificadas responden a una regularidad verificable y no a una coincidencia?
* **Pregunta secundaria (Nivel 2):** ¿Cuáles son los cinco quipus arqueológicos del corpus que mejor representan el género del modelo etnohistórico y qué evidencias sustentan su selección?

---

## Regla oficial congelada (28 nov 2026, 10:08 UTC-5)

Para evitar sesgos por elección de pesos (*p-hacking*) y unificar la inspección visual con la validación estadística, fijamos una **regla oficial por perfil de 6 rasgos** independiente de pesos arbitrarios:

1. **Prueba de cordura previa (`QU1001`):** Cualquier regla debe reconocer al propio modelo de Huánuco (`26` cuerdas de nivel 1, `2,000` estatal vs. `1,880` local con reparto de las 2 cuerdas finales). Con la regla congelada, **`QU1001` cumple `5/6` rasgos** (`Bloques`, `Pares`, `Color`, `Sumas rep.`, `Cierre`) y **`91.4 pts`**.
2. **Paso 1 — Filtro estructural de números redondos (invariante al orden):** Fichas con `>= 10` cuerdas con valor donde `>= 80 %` son múltiplos exactos de `10`.
3. **Paso 2 — Perfil oficial de 6 rasgos de Huánuco (respetando `grupo_uid`):**
   * **B — Bloques equilibrados:** partición óptima en $K \in \{2, 3, 4\}$ bloques contiguos por grupos (por defecto $K=2$ con reparto de las últimas 2 cuerdas a A y B) con desbalance relativo $\le 10\,\%$.
   * **P — Pares iguales dentro del grupo:** $\ge 2$ pares adyacentes positivos iguales dentro del mismo `grupo_uid`.
   * **C — Coherencia de color por grupo:** proporción ponderada del código Ascher dominante intra-grupo $\ge 70\,\%$, sin asumir equivalencia fija color–servicio.
   * **J — Jerarquía de totales (`G = G + G`):** al menos 1 grupo positivo cuya suma iguala la suma de otros dos grupos positivos.
   * **S — Sumas repetidas:** al menos 2 grupos positivos con exactamente la misma suma.
   * **F — Cierre físico:** últimas 2 cuerdas físicas iguales y positivas (`null` no se salta).
4. **Paso 3 — Validación por rasgo (Web Worker, Nivel 3):** Se permutan las cuerdas dentro de cada ficha $N = 2,000$ veces (semilla fija Mulberry32, **manteniendo unidos `(valor, color)` y los tamaños de `grupo_uid`**). Se calcula un $p$-valor empírico para **cada rasgo por separado** y se ajusta con **Benjamini-Hochberg (`q < 0.05`)** únicamente sobre las fichas del corpus arqueológico.
5. **Paso 4 — Ranking oficial Top 5 y grupo de control (Nivel 2):** Las candidatas se ordenan por **cantidad de rasgos significativos (`nSig`, `q < 0.05`)** → rasgos presentes (`nPresentes`) → puntaje exploratorio. Además contrastamos las candidatas redondas contra el **grupo de control** (las `432` fichas evaluables no redondas).

*(Los sliders de pesos en la barra lateral quedan visibles en el dashboard como herramienta de exploración en vivo, sin alterar el criterio oficial).*

---

## Algoritmo (determinista y explicable, en [src/lib/core.js](src/lib/core.js))

No usamos Machine Learning de caja negra. El algoritmo combina el modelo etnohistórico de Huánuco (`QU1001`) con optimización exacta y validación no paramétrica:

1. **Agrupación y vacíos:** Agrupa por `(codigo_qu, codigo_kh)`, ordena por `posicion` (`cuerda_uid` como desempate) y construye `grupo_uid`. Un campo vacío (`null`) nunca se imputa como cero.
2. **Partición óptima en $K$ bloques ($O(K \cdot G^2)$):** Sobre las $G$ fronteras de grupos contiguos (para $K \in \{2, 3, 4\}$), usa sumas prefijas y **Programación Dinámica exacta** para minimizar:
   $$d_K = \frac{1}{T} \sum_{j=1}^{K} \left| S_j - \frac{T}{K} \right| \qquad \left(\text{para } K=2,\; d_2 = \frac{|A - B|}{A + B}\right)$$
3. **Permutaciones y Benjamini-Hochberg:** En cada una de las $N$ mezclas **Fisher-Yates**, recalcula los 6 rasgos y obtiene $p_r = \frac{1 + \#\{\text{mezclas} \ge \text{real}_r\}}{1 + N}$ para cada rasgo $r \in \{B, P, C, J, S, F\}$, corrigiendo por comparaciones múltiples con Benjamini-Hochberg ($q_r < 0.05$).

---

## Resultados observados (`data/quipus_hackathon.csv`, 2,000 mezclas)

El detalle de filtrado está en [USO_DEL_CORPUS.md](USO_DEL_CORPUS.md).

* **Cobertura del corpus:** `587` fichas (`37,526` cuerdas de nivel 1) → **`445` evaluables** (`142` reportadas como no evaluables por tener `< 10` valores) → **`13` redondas** (`2.9 %`).
* **Grupo de control (`13` redondas vs. `432` no redondas):**
  * Las redondas presentan en promedio **`2.54/6`** rasgos vs. **`2.24/6`** en el control.
  * Destacan diferencias en **sumas repetidas** (`46.2 %` vs. `31.5 %`), **pares intra-grupo** (`61.5 %` vs. `53.2 %`) y **color por grupo** (`53.8 %` vs. `44.4 %`), mientras que el balance de dos bloques aparece en ~`53 %` de ambos grupos — confirmando que dos bloques equilibrados por sí solos no bastan.
* **Top 5 oficial (`nSig` / `nPresentes`):**
  1. **`QU0434 / KH0449`** — **`2/6` sig.** (`Pares`, `Color`), `5/6` presentes (`60.7 pts`).
  2. **`QU0269 / KH0277`** — **`1/6` sig.** (`Color`), `4/6` presentes (`61.5 pts`).
  3. **`QU0450 / KH0465`** — **`1/6` sig.** (`Pares`), `4/6` presentes (`52.9 pts`).
  4. **`QU0168 / KH0172`** — **`1/6` sig.** (`Sumas rep.`), `4/6` presentes (`34.8 pts`).
  5. **`QU0113 / KH0116`** — **`1/6` sig.** (`Pares`), `2/6` presentes (`45.0 pts`).
  *(Frontera `#5 vs #6`: `QU0112 / KH0115` queda #6 con `1/6` sig. (`Color`), `2/6` presentes y `40.0 pts`).*
* **Conclusión honesta (Nivel 3):** Ninguna ficha arqueológica reproduce de forma simultáneamente significativa la firma completa de Huánuco; sin embargo, el método distingue qué rasgos parciales (sumas repetidas en `KH0172`, pares y color en `KH0449`) superan el azar frente al grupo de control y frente a las permutaciones.

---

## Cómo reproducir

Requisitos: **Node.js `>= 20.3.0`** y `npm >= 9.6.5`.

1. Descarga el CSV oficial del corpus y colócalo en `data/quipus_hackathon.csv` (`data/` está en `.gitignore` y nunca entra al repo ni a `dist/`, ver bases §8).
2. Instala dependencias y levanta el panel en local:
   ```bash
   npm install
   npm run dev
   ```
   Para build estático (`dist/` sin CSVs): `npm run build` (permite cargar o arrastrar cualquier CSV en el navegador).
3. Scripts CLI auxiliares de línea base: `npm run redondos`, `npm run v0`.

Stack: Astro 5 (`output: "static"`) · D3.js · Web Worker · JavaScript puro ([src/lib/core.js](src/lib/core.js)).

---

## Supuestos, límites y cautela etnohistórica

* **Vacíos $\ne 0$:** los valores `null` no suman y se reportan explícitamente por bloque (`vacíos A / B`).
* **Cautela de Murra (1983) y las bases:** la articulación de la mit'a variaba regionalmente en el Tawantinsuyu; por ello usamos proporciones relativas (`2`, `3` o `4` bloques) en vez de cifras fijas de `2,000`. Una coincidencia estructural es compatibilidad formal, no una traducción del quipu ni prueba de que registrara los mismos servicios.

---

## Declaración de uso de IA (§9)

* **Herramienta utilizada:** Asistente de programación con IA (Antigravity / Gemini) durante la hackatón.
* **Módulos asistidos:** Motor en [src/lib/core.js](src/lib/core.js), Web Worker en [src/lib/worker.js](src/lib/worker.js), visualizaciones D3.js en [src/lib/charts.js](src/lib/charts.js) y panel interactivo en [src/pages/index.astro](src/pages/index.astro) / [src/layouts/Base.astro](src/layouts/Base.astro).
* **Verificación del equipo:** Validados mediante scripts Node y cálculo manual los conteos del corpus (`37,526` cuerdas, `587` fichas, `445` evaluables, `142` no evaluables, `13` redondas), la prueba de cordura en `QU1001` (`5/6` rasgos, `2,000/2,028`), el grupo de control (`n = 432`), el ranking de 6 rasgos con Benjamini-Hochberg y la ausencia total de CSVs en `dist/`.

## Datos y licencia
* **Datos:** Open Khipu Repository 2.1.0 (`doi:10.5281/zenodo.18025748`), selección de Alejo Rojas y exportación de Anthony Cueva (uso bajo bases §8).
* **Código:** MIT ([LICENSE](LICENSE)).

## Equipo
* Yoshio Cántaro Calderón
* 121-rrg (GitHub)
