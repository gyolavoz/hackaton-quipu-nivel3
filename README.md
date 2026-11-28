# Quipu · Nivel 3 & Nivel 2 — ¿Forma de Huánuco o coincidencia?

**Hackatón Global del Quipu 2026** · Pregunta principal: **Nivel 3** · Secundaria: **Nivel 2**

**Demo (Vercel):** https://hackaton-quipu-nivel3.vercel.app

## Qué hace
1. **Referencia etnohistórica verificable (`QU1001`):** Formaliza el modelo de Huánuco (26 cuerdas de nivel 1, 7 grupos, 2,000 estatal vs. 1,880 local con cuerdas 25 y 26 como cola, 96.2 % múltiplos de 10).
2. **Filtro estructural de números redondos (Paso 1):** Separa las fichas del corpus con mayoría de múltiplos exactos (típicas de planificación, no de conteo irregular) sin depender del orden de las cuerdas.
3. **Inspección visual y nudos incas en D3.js (Paso 2):** Renderiza las cuerdas agrupadas por `grupo_uid`, con colores Ascher, nudos decimales posicionales (simples, en ocho y largos), zoom interactivo 8× y reporte de vacíos por bloque.
4. **Regla compuesta por grupos y color (Paso 3):** Evalúa en vivo 4 rasgos combinables con pesos ajustables:
   - Balance de dos bloques contiguos por grupos (`|A - B| / (A + B)`).
   - Pares de valores iguales adyacentes.
   - Coherencia cromática intra-grupo (códigos Ascher, sin suponer correspondencia fija color–servicio).
   - Similitud de las dos cuerdas finales.
5. **Prueba de mezclas y Benjamini-Hochberg (Paso 4 — Nivel 3):** Permuta las cuerdas dentro de cada ficha (manteniendo pegados valor y color de cada cuerda y conservando los tamaños de grupo), calcula `p` empírico y ajusta por comparaciones múltiples con Benjamini-Hochberg (`q < 0.05`).
6. **Top 5 para el arqueólogo (Paso 5 — Nivel 2):** Presenta las 5 mejores candidatas con diagrama compacto, vacíos por bloque, resultado de significancia y comparativa explícita **#5 vs #6**.

## Cómo reproducir
1. Descarga los datos oficiales del sitio del evento y colócalos en `data/` (no se versionan, ver bases §8):
   `data/quipus_hackathon.csv` (y opcionalmente `data/huanuco-QU10001.csv`).
2. `npm install`
3. **Dashboard interactivo en vivo:** `npm run dev` (carga `data/quipus_hackathon.csv` automáticamente en local sin incluirlo en `dist/`, y permite cargar/arrastrar cualquier CSV en producción estática `npm run build`).
4. **Scripts CLI de línea base (`v0` y paso 1):**
   - `npm run redondos` (paso 1 del embudo)
   - `npm run v0` (regla básica de dos bloques con y sin cola)
   - `npm run huanuco` (prueba de cordura sobre `data/huanuco-QU10001.csv`)

Stack: Astro 5 (sitio 100 % estático) + D3.js + Web Worker + JavaScript puro (`src/lib/core.js`).

## Resultados clave

### Línea base v0 (solo dos bloques contiguos)
En 148 fichas elegibles (15–60 cuerdas, ≥ 80 % completitud), con 20,000 mezclas y corrección Benjamini-Hochberg (`q < 0.05`):
* Con 2 cuerdas de cola: **58** parecen calzar (< 2 % desbalance), **0** sobreviven a las mezclas.
* Sin cola: **63** parecen calzar, **1** (`KH0134`) sobrevive en solitario.

**Conclusión:** Que dos bloques sumen parecido, por sí solo, es coincidencia aritmética.

### Embudo v1 (números redondos + estructura por grupos y color)
* **Paso 1 (≥ 10 cuerdas con valor, ≥ 80 % múltiplos de 10):** de **587** fichas totales, **445** son evaluables (`142` quedan fuera por tener < 10 valores) y **13** pasan el filtro (**2.9 %**).
* **Sensibilidad:** con distintos umbrales (5–15 cuerdas mínimas y 70 %–100 %), las candidatas oscilan entre **4 y 30** fichas (1 %–6 % del corpus).
* **Validación contra el azar:** las 13 candidatas se evalúan en vivo contra miles de permutaciones y corrección Benjamini-Hochberg sin forzar coincidencias cuando `q ≥ 0.05`.

### Paso 1 del embudo: filtro de números redondos
Huánuco es un quipu de planificación: 96 % de sus valores son múltiplos de 10 (25 de 26 cuerdas de nivel 1; la excepción es el 68 del tambo, fuera de la suma). Variable usada: solo `valor`. El embudo (`npm run redondos`, `public/redondos.json`):

| Paso | Criterio | Fichas | Por qué |
|---|---|---|---|
| Inicio | Fichas del corpus (`codigo_kh`) | 587 | Unidad de análisis: una ficha, sin mezclar fichas de una misma unidad QU. |
| a | Al menos 1 cuerda con valor registrado | 565 | Sin ningún valor no hay nada que evaluar. Los vacíos no se cuentan como cero. |
| b | Al menos 10 cuerdas con valor | **445** | Con pocas cuerdas, que todas sean redondas puede ocurrir por azar. Las fichas que no llegan **no se descartan por no parecerse a Huánuco**, sino por falta de datos. |
| c | ≥ 80 % de sus valores son múltiplos de 10 | **13** | Rasgo de quipu de planificación (cuotas redondas). Huánuco: 96 % (25 de 26; la excepción es el 68, fuera de la suma). |

Los umbrales de b y c son una decisión del equipo, no de una fuente; por eso se muestra la tabla de sensibilidad. Al citar el resultado: "13 de 445 fichas evaluables" o "13 de 587 fichas del corpus".

Los umbrales son una decisión del equipo, así que se muestra la sensibilidad (fichas que pasan con cada combinación):

| Mín. cuerdas con valor | Evaluadas | 70 % | 80 % | 90 % | 100 % |
|---|---|---|---|---|---|
| 5 | 519 | 30 | 18 | 12 | 9 |
| 10 | 445 | 23 | **13** | 9 | 6 |
| 15 | 383 | 19 | 11 | 7 | 4 |

Con cualquier combinación, los quipus de números redondos son entre el 1 % y el 6 % del corpus. Este rasgo no depende del orden de las cuerdas, así que **no se valida con mezclas**: se valida comparando contra el resto del corpus.

### Paso 2 del embudo: revisión visual frente a Huánuco
Página `/fichas` de la demo: cada una de las 13 fichas dibujada debajo de Huánuco (`npm run fichas` → `public/fichas.json`), con una tabla de rasgos de forma calculados por código (`rasgosForma` en `core.js`: grupos, pares de valores iguales seguidos, grupos con la misma suma, un grupo igual a la suma de dos grupos seguidos, cierre con dos cuerdas sueltas iguales) y una nota de revisión.

- Las notas (`notas/revision-paso2.json`) son un **borrador redactado con asistencia de IA** y validado o corregido por el equipo.
- Publicar las cuerdas de estas 13 fichas fue consultado con la organización (sábado 28). No se publica el resto del corpus.
- Borrador de clasificación: parecido **alto**: KH0172; **medio**: KH0402, KH0465, KH0387, KH0189; **bajo**: las otras 8.

## Supuestos y límites (Murra 1983 y bases)
* **Vacíos no son ceros:** los campos vacíos (`null`) se excluyen del conteo de múltiplos y no suman. Cada ficha reporta explícitamente `vacíos A / B` para indicar si un bloque está incompleto.
* **No se mezclan fichas KH:** unidad de análisis = `(codigo_qu, codigo_kh)`, ordenadas por `posicion` y `cuerda_uid`.
* **Cautela etnohistórica (Murra, 1983):** la articulación mit'a entre el Estado y los grupos étnicos no era uniforme en todo el Tawantinsuyu; por ello usamos proporciones relativas y validamos contra el orden interno en lugar de buscar sumas fijas de `2,000` o asumir que un color significa siempre el mismo servicio.

## Declaración de uso de IA (§9)
* **Claude (Anthropic), en conversación con Yoshio:** regla v0 y prueba de mezclas, filtro de números redondos (paso 1), página `/fichas` y `rasgosForma` (paso 2), borrador de las notas de revisión (`notas/revision-paso2.json`), integración de la rama del dashboard en `/dashboard` y documentación. Los resultados se verificaron corriendo los scripts sobre el CSV oficial.
* **Herramienta utilizada:** Asistente de programación con IA (Antigravity / Gemini) durante el desarrollo de la aplicación web en la hackatón.
* **Partes asistidas:** Refactorización del motor en [src/lib/core.js](src/lib/core.js) (agrupación por `grupo_uid`, métrica de coherencia de color y referencia `QU1001`), ejecución en segundo plano ([src/lib/worker.js](src/lib/worker.js)), visualizaciones interactivas con D3.js ([src/lib/charts.js](src/lib/charts.js)) y diseño del panel estadístico ([src/pages/index.astro](src/pages/index.astro), [src/layouts/Base.astro](src/layouts/Base.astro)).
* **Verificación realizada por el equipo:** Se comprobaron manualmente y mediante scripts en Node los conteos exactos del corpus (`37,526` cuerdas, `587` fichas, `445` evaluables, `13` redondas), los valores y colores oficiales de `QU1001` (`2,000 / 1,880`), la exclusión de `data/` en el build (`0` CSVs en `dist/`) y la coherencia estadística de la prueba de permutaciones con Benjamini-Hochberg.

## Datos y licencia
Datos: Open Khipu Repository 2.1.0 (`doi:10.5281/zenodo.18025748`), selección de Alejo Rojas, exportación de Anthony Cueva. Uso según bases §8.
Código: MIT (ver `LICENSE`).

## Equipo
- Yoshio Cántaro Calderón
- 121-rrg (GitHub)
