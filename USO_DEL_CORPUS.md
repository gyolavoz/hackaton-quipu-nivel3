# Uso del corpus

- Fuente: CSV oficial, versión 2026-11-22 (37,526 cuerdas colgantes, 587 fichas KH).
- Unidad de análisis: una ficha `codigo_kh` (no se mezclan fichas de una misma unidad QU).
- Filtros v0: 15 a 60 cuerdas, ≥ 80 % de cuerdas con valor → 148 fichas elegibles.
- Vacíos: no se imputan ni se cuentan como cero.
- Mezclas: N por ficha, con semilla fija (reproducible).
- Paso 1 (números redondos), variable `valor`:

| Paso | Criterio | Fichas | Por qué |
|---|---|---|---|
| Inicio | Fichas del corpus (`codigo_kh`) | 587 | Unidad de análisis: una ficha, sin mezclar fichas de una misma unidad QU. |
| a | Al menos 1 cuerda con valor registrado | 565 | Sin ningún valor no hay nada que evaluar. Los vacíos no se cuentan como cero. |
| b | Al menos 10 cuerdas con valor | **445** | Con pocas cuerdas, que todas sean redondas puede ocurrir por azar. Las fichas que no llegan **no se descartan por no parecerse a Huánuco**, sino por falta de datos. |
| c | ≥ 80 % de sus valores son múltiplos de 10 | **13** | Rasgo de quipu de planificación (cuotas redondas). Huánuco: 96 % (25 de 26; la excepción es el 68, fuera de la suma). |

Los umbrales de b y c son una decisión del equipo, no de una fuente; por eso se muestra la tabla de sensibilidad. Al citar el resultado: "13 de 445 fichas evaluables" o "13 de 587 fichas del corpus".

- Paso 2: se publican en la demo las cuerdas (posición, grupo, color, valor) solo de las 13 fichas que pasan el paso 1, tras consultarlo con la organización. Huánuco se dibuja solo con cuerdas de nivel 1, como el corpus.
- TODO: qué cambió en v1 (color, macrocategorías) y qué evidencias salieron.
