# Quipu · Nivel 3 & Nivel 2 — ¿Regularidad o coincidencia aritmética?

**Hackatón Global del Quipu 2026**
* **Pregunta principal (Nivel 3):** ¿Cómo demostrar que las correspondencias identificadas responden a una regularidad verificable y no a una coincidencia?
* **Pregunta secundaria (Nivel 2):** ¿Cuáles son los cinco quipus arqueológicos del corpus que mejor representan el género del modelo etnohistórico y qué evidencias sustentan su selección?

**Demo (Vercel):** https://hackaton-quipu-nivel3.vercel.app
* `/` resumen: línea base v0 y embudo del paso 1.
* `/fichas` paso 2: cada candidata dibujada frente a Huánuco.
* `/dashboard` laboratorio en vivo: perfil de 6 rasgos, mezclas y top 5 (carga el CSV oficial en el navegador).

---

## Regla oficial congelada (28 nov 2026, 10:08 UTC-5)

Para evitar sesgos por elección de pesos (*p-hacking*) y unificar la inspección visual con la validación estadística, fijamos una **regla oficial por perfil de 6 rasgos** independiente de pesos arbitrarios:

1. **Prueba de cordura previa (`QU1001`):** Cualquier regla debe reconocer al propio modelo de Huánuco (`26` cuerdas de nivel 1, `2,000` estatal vs. `1,880` local con reparto de las 2 cuerdas finales). Con la regla congelada, **`QU1001` cumple `5/6` rasgos** (`Bloques`, `Pares`, `Color`, `Sumas rep.`, `Cierre`) y **`91.4 pts`**. El rasgo que no cumple es la **jerarquía**: ningún grupo físico de Huánuco es la suma de otros dos (sus subtotales, como 2,000 = 1,500 + 500, son conceptuales). La jerarquía queda como rasgo exploratorio.
   * **Sobre 2,000 / 1,880 vs. 2,000 / 2,028:** el modelo de Huánuco suma **2,000 / 1,880**. La regla automática no puede saber qué cuerdas quedan fuera de la suma en un quipu sin documento, así que incluye también el grupo 68 + 40 + 40 (148) y calcula 2,000 / 2,028. En ambos casos reconoce los dos bloques equilibrados (6.0 % y 0.7 % de desbalance, tolerancia 10 %).
2. **Paso 1 — Filtro estructural de números redondos (invariante al orden):** Fichas con `>= 10` cuerdas con valor donde `>= 80 %` son múltiplos exactos de `10`.
3. **Paso 2 — Perfil oficial de 6 rasgos de Huánuco (respetando `grupo_uid`):**
   * **B — Bloques equilibrados:** partición óptima en $K \in \{2, 3, 4\}$ bloques contiguos por grupos (por defecto $K = 2$ con reparto de las últimas 2 cuerdas a A y B) con desbalance relativo `≤ 10 %`.
   * **P — Pares iguales dentro del grupo:** `≥ 2` pares adyacentes positivos iguales dentro del mismo `grupo_uid`.
   * **C — Coherencia de color por grupo:** proporción ponderada del código Ascher dominante intra-grupo `≥ 70 %`, sin asumir equivalencia fija color–servicio.
   * **J — Jerarquía de totales (`G = G + G`):** al menos 1 grupo positivo cuya suma iguala la suma de otros dos grupos positivos.
   * **S — Sumas repetidas:** al menos 2 grupos positivos con exactamente la misma suma.
   * **F — Cierre físico:** últimas 2 cuerdas físicas iguales y positivas (`null` no se salta).
4. **Paso 3 — Validación por rasgo (Web Worker, Nivel 3):** Se permutan las cuerdas dentro de cada ficha $N = 2000$ veces (semilla fija Mulberry32, **manteniendo unidos `(valor, color)` y los tamaños de `grupo_uid`**). Se calcula un valor `p` empírico para **cada rasgo por separado** y se ajusta con **Benjamini-Hochberg (`q < 0.05`)** únicamente sobre las fichas del corpus arqueológico.
5. **Paso 4 — Ranking oficial Top 5 y grupo de control (Nivel 2):** Las candidatas se ordenan por **cantidad de rasgos significativos (`nSig`, `q < 0.05`)** → rasgos presentes (`nPresentes`) → puntaje exploratorio. Además contrastamos las candidatas redondas contra el **grupo de control** (las `432` fichas evaluables no redondas).

*(Los sliders de pesos en la barra lateral quedan visibles en el dashboard como herramienta de exploración en vivo, sin alterar el criterio oficial).*

---

## Algoritmo (determinista y explicable, en [src/lib/core.js](src/lib/core.js))

No usamos Machine Learning de caja negra. El algoritmo combina el modelo etnohistórico de Huánuco (`QU1001`) con optimización exacta y validación no paramétrica:

1. **Agrupación y vacíos:** Agrupa por `(codigo_qu, codigo_kh)`, ordena por `posicion` (`cuerda_uid` como desempate) y construye `grupo_uid`. Un campo vacío (`null`) nunca se imputa como cero.
2. **Partición óptima en K bloques** ($O(K \cdot G^2)$): Sobre las `G` fronteras de grupos contiguos (para $K \in \{2, 3, 4\}$), usa sumas prefijas y **Programación Dinámica exacta** para minimizar:

   $$d_K = \frac{1}{T} \sum_{j=1}^{K} \left| S_j - \frac{T}{K} \right| \qquad \left(\text{para } K = 2,\; d_2 = \frac{|A - B|}{A + B}\right)$$

3. **Permutaciones y Benjamini-Hochberg:** En cada una de las $N$ mezclas **Fisher-Yates**, recalcula los 6 rasgos y obtiene el valor $p_r$ para cada rasgo $r \in \{B, P, C, J, S, F\}$, corrigiendo por comparaciones múltiples con Benjamini-Hochberg ($q_r < 0.05$):

   $$p_r = \frac{1 + \left|\{\text{mezclas} \ge \text{real}_r\}\right|}{1 + N}$$

---

## Resultados (`data/quipus_hackathon.csv`)

### Línea base v0 (solo dos bloques contiguos)
En 148 fichas elegibles (15–60 cuerdas, ≥ 80 % completitud), con 20,000 mezclas y corrección Benjamini-Hochberg (`q < 0.05`):
* Con 2 cuerdas de cola: **58** parecen calzar (< 2 % desbalance), **0** sobreviven a las mezclas.
* Sin cola: **63** parecen calzar, **1** (`KH0134`) sobrevive en solitario.

**Conclusión:** Que dos bloques sumen parecido, por sí solo, es coincidencia aritmética.

### Paso 1 del embudo: filtro de números redondos
Huánuco es un quipu de planificación: 96 % de sus valores son múltiplos de 10 (25 de 26 cuerdas de nivel 1; la excepción es el 68 del tambo, fuera de la suma). Variable usada: solo `valor`. El embudo (`npm run redondos`, `public/redondos.json`):

| Paso | Criterio | Fichas | Por qué |
|---|---|---|---|
| Inicio | Fichas del corpus (`codigo_kh`) | 587 | Unidad de análisis: una ficha, sin mezclar fichas de una misma unidad QU. |
| a | Al menos 1 cuerda con valor registrado | 565 | Sin ningún valor no hay nada que evaluar. Los vacíos no se cuentan como cero. |
| b | Al menos 10 cuerdas con valor | **445** | Con pocas cuerdas, que todas sean redondas puede ocurrir por azar. Las fichas que no llegan **no se descartan por no parecerse a Huánuco**, sino por falta de datos. |
| c | ≥ 80 % de sus valores son múltiplos de 10 | **13** | Rasgo de quipu de planificación (cuotas redondas). Huánuco: 96 % (25 de 26; la excepción es el 68, fuera de la suma). |

Los umbrales de b y c son una decisión del equipo, no de una fuente; por eso se muestra la tabla de sensibilidad. Al citar el resultado: "13 de 445 fichas evaluables" o "13 de 587 fichas del corpus".

Fichas que pasan con cada combinación de umbrales:

| Mín. cuerdas con valor | Evaluadas | 70 % | 80 % | 90 % | 100 % |
|---|---|---|---|---|---|
| 5 | 519 | 30 | 18 | 12 | 9 |
| 10 | 445 | 23 | **13** | 9 | 6 |
| 15 | 383 | 19 | 11 | 7 | 4 |

Con cualquier combinación, los quipus de números redondos son entre el 1 % y el 6 % del corpus. Este rasgo no depende del orden de las cuerdas, así que **no se valida con mezclas**: se valida comparando contra el resto del corpus.

### Paso 2 del embudo: revisión visual frente a Huánuco
Página `/fichas` de la demo: las 13 fichas dibujadas debajo de Huánuco y **ordenadas según la regla oficial** (`npm run fichas` → `public/fichas.json`, mismo cálculo y semillas que el dashboard, 20,000 mezclas). Cada ficha muestra dos lecturas:
- **Estadística:** los 6 rasgos de la regla oficial (presente, significativo y q) frente a Huánuco.
- **Revisión visual:** si ese orden se parece al de Huánuco por las razones correctas, con una conclusión corta.

Las notas están en `notas/revision-paso2.json`, con un comentario del equipo por ficha. Parecido visual: **alto** KH0172; **medio** KH0465, KH0189, KH0387, KH0402; **bajo** el resto. Publicar las cuerdas de estas 13 fichas fue consultado con la organización (sábado 28); no se publica el resto del corpus.

**Por qué importan las dos lecturas:** la prueba de mezclas detecta orden intencional, pero no dice si es el orden de Huánuco. Ejemplos:
- **KH0449** (#1 oficial) tiene pares y color significativos, pero sus valores solo usan dígitos 1 y 0 y no muestran dos bloques: es orden real de otro tipo de registro.
- **KH0172** (#4 oficial) coincide en ambas lecturas (sumas repetidas; G1 = 1,000 = 500 + 500; grupos en parejas como registros paralelos) y es la candidata más defendible ante un arqueólogo.

### Pasos 3 y 4: perfil de 6 rasgos, prueba de mezclas y top 5
Verificado con **2,000 y 20,000 mezclas**: el top 5 es idéntico en ambos casos.

| # | Ficha | Rasgos significativos (q < 0.05) | Rasgos presentes |
|---|---|---|---|
| 1 | `QU0434 / KH0449` | Pares, Color | 5/6 |
| 2 | `QU0269 / KH0277` | Color | 4/6 |
| 3 | `QU0450 / KH0465` | Pares | 4/6 |
| 4 | `QU0168 / KH0172` | Sumas repetidas | 4/6 |
| 5 | `QU0113 / KH0116` | Pares | 2/6 |

* **Quinto lugar disputado:** `KH0116`, `KH0115` (Color) y `KH0189` (Pares) tienen 1 rasgo significativo y 2 presentes; solo los separa el puntaje exploratorio con pesos. El top 4 es firme.
* **Grupo de control (13 redondas vs. 432 no redondas):** las redondas presentan en promedio **2.54/6** rasgos frente a **2.24/6** en el control, con más sumas repetidas (46.2 % vs. 31.5 %), pares en grupo (61.5 % vs. 53.2 %) y color por grupo (53.8 % vs. 44.4 %). Los dos bloques equilibrados aparecen en ~53 % de ambos grupos: por sí solos no distinguen nada. **Estas diferencias van en la dirección esperada, pero no son estadísticamente significativas con 13 fichas:** una diferencia así aparece en el 26 % de muestras al azar de 13 fichas entre las 445 evaluables (por rasgo: sumas repetidas p = 0.21, pares p = 0.39, color p = 0.34).
* **Conclusión honesta (Nivel 3):** ninguna ficha arqueológica reproduce de forma simultáneamente significativa la firma completa de Huánuco. El método sí distingue qué rasgos parciales no son azar **frente a las permutaciones** (por ejemplo, pares y color en `KH0449`, sumas repetidas en `KH0172`). Frente al grupo de control, las candidatas no se diferencian de forma significativa.

---

## Cómo reproducir

Requisitos: **Node.js `>= 20`** y `npm`.

1. Descarga los datos oficiales del sitio del evento y colócalos en `data/` (`data/` está en `.gitignore` y nunca entra al repo ni a `dist/`, ver bases §8): `data/quipus_hackathon.csv` y `data/huanuco-QU10001.csv`. De forma opcional para enriquecer el visualizador en `/dashboard` (ramas subsidiarias, procedencia, museo y fotos reales sin alterar las estadísticas de nivel 1), puedes incluir también `data/medium_cords.csv` y `data/medium_quipus.csv` (de Open Quipu *Medium*).
2. `npm install`
3. **Dashboard en vivo:** `npm run dev` (en local carga automáticamente los CSV presentes en `data/`; en producción puedes arrastrar o seleccionar uno o los tres CSV juntos desde **Cargar CSV**). En `/dashboard` también puedes exportar la tabla auditada a Excel (`.xlsx`).
4. **Scripts de línea de comandos:**
   - `npm run huanuco`: prueba de cordura de la regla v0 sobre Huánuco.
   - `npm run v0`: regla básica de dos bloques, con y sin cola.
   - `npm run redondos`: paso 1 del embudo y tabla de sensibilidad.
   - `npm run fichas`: datos del paso 2 (`public/fichas.json`).
5. `npm run build` genera el sitio estático en `dist/` (sin CSVs).

Stack: Astro 5 (`output: "static"`) · D3.js · Web Worker · JavaScript puro ([src/lib/core.js](src/lib/core.js), [src/lib/charts.js](src/lib/charts.js), [src/lib/xlsx.js](src/lib/xlsx.js)).

---

## Supuestos, límites y cautela etnohistórica
* **Vacíos ≠ 0:** los valores `null` no suman ni se imputan, y se reportan explícitamente por bloque (`vacíos A / B`) y por estado (`Ø` sin nudos vs. `?` nudo cero o no válido).
* **No se mezclan fichas KH:** unidad de análisis = `(codigo_qu, codigo_kh)`, ordenadas por `posicion` y `cuerda_uid`.
* **Cautela de Murra (1983) y las bases:** la articulación de la mit'a variaba regionalmente en el Tawantinsuyu; por ello usamos proporciones relativas (`2`, `3` o `4` bloques) en vez de cifras fijas de `2,000`. Una coincidencia estructural es compatibilidad formal, no una traducción del quipu ni prueba de que registrara los mismos servicios.
* **Umbrales y tolerancias** (10 cuerdas, 80 %, 10 % de desbalance, 70 % de color) son decisiones del equipo, fijadas antes de la corrida final; el paso 1 muestra su sensibilidad.
* **Cuerdas que suman a otras:** las sumas repetidas o jerarquías pueden reflejar convenciones contables comunes en los quipus, no exclusivas de Huánuco.

---

## Declaración de uso de IA (§9)
* **Claude (Anthropic), en conversación con Yoshio:** regla v0 y prueba de mezclas, filtro de números redondos (paso 1), página `/fichas` y `rasgosForma` (paso 2), borrador de las notas de revisión (`notas/revision-paso2.json`), integración de la rama del dashboard en `/dashboard`, verificación independiente de resultados (20,000 mezclas y prueba del grupo de control) y documentación.
* **Antigravity / Gemini (Ronald):** motor del perfil de 6 rasgos en [src/lib/core.js](src/lib/core.js), Web Worker ([src/lib/worker.js](src/lib/worker.js)), visualizaciones D3.js ([src/lib/charts.js](src/lib/charts.js)), exportador `.xlsx` ([src/lib/xlsx.js](src/lib/xlsx.js)), panel interactivo ([src/pages/dashboard.astro](src/pages/dashboard.astro), [src/layouts/Dashboard.astro](src/layouts/Dashboard.astro)) con soporte para ramas *Medium*, modal de fotos y rediseño editorial responsivo de [src/layouts/Base.astro](src/layouts/Base.astro), [src/pages/index.astro](src/pages/index.astro) y [src/pages/fichas.astro](src/pages/fichas.astro).
* **Verificación del equipo:** conteos del corpus (`37,526` cuerdas, `587` fichas, `445` evaluables, `142` no evaluables, `13` redondas), prueba de cordura en `QU1001` (`5/6` rasgos; modelo 2,000 / 1,880, regla automática 2,000 / 2,028), grupo de control (`n = 432`), ranking de 6 rasgos con Benjamini-Hochberg y ausencia de CSVs en `dist/`.

## Datos y licencia
* **Datos:** Open Khipu Repository 2.1.0 (`doi:10.5281/zenodo.18025748`), selección de Alejo Rojas y exportación de Anthony Cueva (uso bajo bases §8).
* **Código:** MIT ([LICENSE](LICENSE)).

## Equipo
* Yoshio Cántaro Calderón
* 121-rrg (GitHub)
