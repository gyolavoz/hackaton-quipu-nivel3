# Uso del corpus

- **Fuente:** CSV oficial, versión 2026-11-22 (`37,526` cuerdas colgantes de nivel 1, `587` fichas KH). No se redistribuye ni se empaqueta en `dist/` (bases §8).
- **Unidad de análisis:** una ficha `(codigo_qu, codigo_kh)` (no se mezclan fichas de una misma unidad QU). Orden: `posicion`, desempate `cuerda_uid`.
- **Vacíos y casos no evaluables:** un campo vacío (`null`) **no** se imputa ni se cuenta como cero. En el Paso 1 (`minCuerdas = 10`), **445** fichas son evaluables y **142** se reportan como no evaluables (`< 10` cuerdas con valor). Además, cada ficha reporta `vacíos A / B` para indicar bloques incompletos.
- **Línea base v0:** 15 a 60 cuerdas, ≥ 80 % de cuerdas con valor → **148** fichas elegibles; 20,000 mezclas con semilla fija (Mulberry32) y Benjamini-Hochberg.
- **Embudo v1 (en vivo):**
  1. **Paso 1 (números redondos):** `>= 10` cuerdas con valor (`445`) y `>= 80 %` múltiplos de 10 → **13** fichas (`2.9 %`). Tabla de sensibilidad configurable.
  2. **Paso 2 (inspección visual):** agrupación por `grupo_uid`, colores Ascher reales y nudos decimales incas, contrastado frente a la ficha oficial de referencia `QU1001` (`26` cuerdas de nivel 1, `96.2 %` múltiplos de 10).
  3. **Paso 3 (regla por grupos y color):** combina desbalance A/B por límites de `grupo_uid`, pares iguales adyacentes, coherencia cromática intra-grupo (sin asignar significados fijos a cada color) y similitud de las dos cuerdas finales.
  4. **Paso 4 y 5 (Nivel 3 + Nivel 2):** prueba de permutaciones manteniendo juntos valor y color de cada cuerda y conservando los tamaños de grupo, corrección Benjamini-Hochberg (`q < 0.05`), ranking Top 5 y comparación explícita #5 vs #6.
- **Criterio etnohistórico (Murra, 1983):** las diferencias regionales en la mit'a impiden asumir sumas universales fijas (como `2,000`); por ello todas las comparaciones usan proporciones relativas y se validan contra permutaciones internas del orden.

### Detalle del embudo del paso 1

| Paso | Criterio | Fichas | Por qué |
|---|---|---|---|
| Inicio | Fichas del corpus (`codigo_kh`) | 587 | Unidad de análisis: una ficha, sin mezclar fichas de una misma unidad QU. |
| a | Al menos 1 cuerda con valor registrado | 565 | Sin ningún valor no hay nada que evaluar. Los vacíos no se cuentan como cero. |
| b | Al menos 10 cuerdas con valor | **445** | Con pocas cuerdas, que todas sean redondas puede ocurrir por azar. Las fichas que no llegan **no se descartan por no parecerse a Huánuco**, sino por falta de datos. |
| c | ≥ 80 % de sus valores son múltiplos de 10 | **13** | Rasgo de quipu de planificación (cuotas redondas). Huánuco: 96 % (25 de 26; la excepción es el 68, fuera de la suma). |

Los umbrales de b y c son una decisión del equipo, no de una fuente; por eso se muestra la tabla de sensibilidad. Al citar el resultado: "13 de 445 fichas evaluables" o "13 de 587 fichas del corpus".


### Publicación
- Paso 2: se publican en la demo las cuerdas (posición, grupo, color, valor) solo de las 13 fichas que pasan el paso 1, tras consultarlo con la organización. Huánuco se dibuja solo con cuerdas de nivel 1, como el corpus.
