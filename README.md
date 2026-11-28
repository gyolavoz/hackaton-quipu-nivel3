# Quipu · Nivel 3 & Nivel 2 — ¿Regularidad o coincidencia aritmética?

**Hackatón Global del Quipu 2026**
* **Pregunta principal (Nivel 3):** ¿Cómo demostrar que las correspondencias identificadas responden a una regularidad verificable y no a una coincidencia?
* **Pregunta secundaria (Nivel 2):** ¿Cuáles son los cinco quipus arqueológicos del corpus que mejor representan el género del modelo etnohistórico y qué evidencias sustentan su selección?

---

## Cómo funciona la solución

Aplicación web 100 % estática e interactiva que procesa en tiempo real el CSV oficial del corpus en el navegador (sin backend, sin caja negra de ML y sin redistribuir datos protegidos):

1. **Referencia etnohistórica (`QU1001`):** Integra las 26 cuerdas de nivel 1 y 7 grupos del modelo de Huánuco (`2,000` estatal vs. `1,880` local, con cuerdas 25 y 26 como cola y `96.2 %` múltiplos de 10) para validar la regla ante el jurado.
2. **Paso 1 — Filtro de números redondos:** Separa fichas con `>= 10` cuerdas con valor donde `>= 80 %` son múltiplos exactos de 10 (típico de planificación, no de conteos irregulares). Este criterio es independiente del orden de las cuerdas, por lo que no sesga la prueba estadística posterior.
3. **Paso 2 — Visor arqueológico en D3.js:** Dibuja las cuerdas colgantes agrupadas por `grupo_uid`, con colores Ascher reales, nudos decimales posicionales (simples, en ocho y largos), zoom 8× y conteo explícito de campos vacíos.
4. **Paso 3 — Regla compuesta por grupos y color (0–100):** Combina 4 rasgos con pesos configurables en vivo:
   * **Bloques contiguos por grupos (`2`, `3` o `4`):** Respeta siempre las fronteras reales de `grupo_uid` y encuentra el corte óptimo por programación dinámica exacta en $O(K \cdot G^2)$ minimizando el desbalance relativo $\frac{1}{T}\sum_{j=1}^K |S_j - T/K|$.
   * **Pares iguales seguidos:** Cuerdas adyacentes con el mismo valor positivo.
   * **Coherencia cromática intra-grupo:** Repetición de códigos Ascher dentro de cada grupo, sin asumir una equivalencia fija entre color y tipo de servicio.
   * **Cola final:** Similitud entre las dos últimas cuerdas con valor.
5. **Paso 4 — Validación contra el azar (Web Worker):** Permuta las cuerdas dentro de cada ficha $N$ veces (`500`–`10,000`, con semilla fija Mulberry32), **manteniendo unidos valor y color de cada cuerda y conservando los tamaños de grupo**, y ajusta los $p$-valores del corpus arqueológico con **Benjamini-Hochberg** (`q < 0.05`).
6. **Paso 5 — Top 5 finalistas y comparativa `#5 vs #6`:** Presenta las 5 mejores candidatas con diagrama compacto, vacíos por bloque, significancia estadística (`p`, `q`) y la comparación explícita de qué evidencia separó al puesto #5 del #6.

---

## Algoritmo (determinista y explicable, en [src/lib/core.js](src/lib/core.js))

No usamos Machine Learning de caja negra. El algoritmo combina el modelo etnohistórico de Huánuco (`QU1001`) con optimización exacta y validación no paramétrica en 4 etapas:

1. **Preprocesamiento y filtro de números redondos:** Agrupa las cuerdas por `(codigo_qu, codigo_kh)`, las ordena por `posicion` (`cuerda_uid` como desempate) y reconstruye los grupos físicos (`grupo_uid`). Excluye los campos vacíos (`null` $\ne 0$) y filtra las fichas con $\ge 10$ valores donde $\ge 80\,\%$ son múltiplos de $10$. Al ser invariante al orden, no sesga las permutaciones.
2. **Partición óptima en $K$ bloques ($O(K \cdot G^2)$):** Sobre las $G$ fronteras de grupos contiguos (para $K \in \{2, 3, 4\}$), usa sumas prefijas y **Programación Dinámica exacta** para minimizar el desbalance relativo generalizado respecto al reparto ideal $T / K$:
   $$d_K = \frac{1}{T} \sum_{j=1}^{K} \left| S_j - \frac{T}{K} \right| \qquad \left(\text{para } K=2,\; d_2 = \frac{|A - B|}{A + B}\right)$$
3. **Puntaje multicriterio ponderado ($0$ a $100$):** Combina cuatro sub-puntajes normalizados en $[0, 1]$:
   $$\text{Puntaje} = 100 \cdot \frac{w_B S_{\text{bloques}} + w_P S_{\text{pares}} + w_{\text{col}} S_{\text{color}} + w_C S_{\text{cola}}}{w_B + w_P + w_{\text{col}} + w_C}$$
   * $S_{\text{bloques}} = \max(0,\, 1 - d_K / \text{tol}_{\text{bloques}})$
   * $S_{\text{pares}}$: proporción de pares positivos adyacentes iguales ($v_i = v_{i+1} > 0$).
   * $S_{\text{color}}$: promedio ponderado de la proporción del código Ascher dominante dentro de cada grupo ($\ge 2$ cuerdas con color).
   * $S_{\text{cola}}$: similitud relativa de las dos últimas cuerdas con valor frente a $\text{tol}_{\text{cola}}$.
4. **Modelo nulo por permutaciones y Benjamini-Hochberg:** Ejecuta $N$ barajados **Fisher-Yates** con semilla reproducible (**Mulberry32**) dentro de cada ficha, **manteniendo unidos `(valor, color)` de cada cuerda y conservando los tamaños de grupo**. Recalcula el mismo puntaje compuesto en cada mezcla para obtener $p = \frac{1 + \#\{\text{puntaje}_{\text{azar}} \ge \text{puntaje}_{\text{real}}\}}{1 + N}$ y ajusta los $p$-valores del corpus arqueológico con **Benjamini-Hochberg (FDR)** ($q < 0.05$).

---

## Cómo reproducir

Requisitos: **Node.js `>= 20.3.0`** y `npm >= 9.6.5`.

1. Descarga el CSV oficial del corpus desde los recursos de la hackatón y colócalo en `data/quipus_hackathon.csv` (la carpeta `data/` está en `.gitignore` y nunca se sube al repositorio ni a `dist/`, ver bases §8).
2. Instala dependencias y ejecuta el panel en local:
   ```bash
   npm install
   npm run dev
   ```
   En desarrollo (`npm run dev`), la app carga automáticamente `data/quipus_hackathon.csv`. Para producción estática (`npm run build`), genera `dist/` sin incluir ningún CSV y permite cargar o arrastrar el archivo directamente en el navegador.
3. **Scripts CLI auxiliares (línea base `v0`):**
   * `npm run redondos` — Ejecuta el filtro de números redondos y genera la tabla de sensibilidad.
   * `npm run v0` — Evalúa la regla básica de dos bloques con y sin cola (`20,000` mezclas).

Stack: Astro 5 (`output: "static"`) · D3.js · Web Worker · JavaScript puro ([src/lib/core.js](src/lib/core.js)).

---

## Resultados y uso del corpus

El detalle metodológico completo está documentado en [USO_DEL_CORPUS.md](USO_DEL_CORPUS.md).

* **Línea base `v0` (solo dos bloques contiguos):** Sobre `148` fichas elegibles (`15`–`60` cuerdas, `>= 80 %` completitud, `20,000` mezclas, `q < 0.05`), **58** fichas parecían calzar con cola de 2 cuerdas (< 2 % desbalance), pero **0** sobrevivieron a las mezclas (y sin cola, **63** parecían calzar y solo **1** sobrevivió). Esto demuestra que la simple igualdad de dos sumas es coincidencia aritmética.
* **Embudo `v1` (números redondos + grupos + color):** De **587** fichas (`37,526` cuerdas de nivel 1), **445** resultan evaluables y **142** se reportan como no evaluables (`< 10` cuerdas con valor). **13** fichas (`2.9 %`) pasan el filtro de múltiplos de 10 (rango de `4` a `30` en la matriz de sensibilidad), y se evalúan con transparencia frente a las mezclas sin forzar significancia cuando `q >= 0.05`.

---

## Supuestos, límites y cautela etnohistórica

* **Un campo vacío no es cero:** Los valores `null` se excluyen del cálculo de múltiplos y no suman; cada ficha reporta explícitamente cuántos vacíos tiene cada bloque.
* **Unidades independientes:** Cada análisis opera sobre `(codigo_qu, codigo_kh)` sin mezclar fichas distintas; orden físico por `posicion` y desempate por `cuerda_uid`.
* **Cautela de Murra (1983) y las bases:** La articulación de la mit'a entre el Tawantinsuyu y los grupos étnicos variaba regionalmente. Por eso evaluamos proporciones relativas y habilitamos particiones en `2`, `3` o `4` bloques en lugar de buscar sumas fijas de `2,000`. Una coincidencia estructural es evidencia de compatibilidad formal, no una traducción del quipu ni prueba de que registrara los mismos servicios.

---

## Declaración de uso de IA (§9)

* **Herramienta utilizada:** Asistente de programación con IA (Antigravity / Gemini) durante el desarrollo en la hackatón.
* **Módulos asistidos:** Motor de cálculo en [src/lib/core.js](src/lib/core.js), ejecución paralela en [src/lib/worker.js](src/lib/worker.js), visualizaciones en D3.js ([src/lib/charts.js](src/lib/charts.js)) e interfaz del panel estadístico ([src/pages/index.astro](src/pages/index.astro), [src/layouts/Base.astro](src/layouts/Base.astro)).
* **Verificación del equipo:** Se validaron manualmente y mediante scripts en Node los conteos del corpus (`37,526` cuerdas, `587` fichas, `445` evaluables, `142` no evaluables, `13` redondas), los valores y colores oficiales de `QU1001`, el cálculo paso a paso sobre fichas concretas (ej. `QU0449 / KH0464`), la exclusión de cualquier CSV en `dist/` y la corrección de Benjamini-Hochberg.

---

## Datos y licencia

* **Datos:** Open Khipu Repository 2.1.0 (`doi:10.5281/zenodo.18025748`), selección de Alejo Rojas y exportación de Anthony Cueva, usados únicamente dentro de la hackatón según la sección 8 de las bases.
* **Código:** Licencia MIT (ver [LICENSE](LICENSE)).

## Equipo
* Yoshio Cántaro Calderón
* 121-rrg (GitHub)
