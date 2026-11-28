# Uso del corpus

- Fuente: CSV oficial, versión 2026-11-22 (37,526 cuerdas colgantes, 587 fichas KH).
- Unidad de análisis: una ficha `codigo_kh` (no se mezclan fichas de una misma unidad QU).
- Filtros v0: 15 a 60 cuerdas, ≥ 80 % de cuerdas con valor → 148 fichas elegibles.
- Vacíos: no se imputan ni se cuentan como cero.
- Mezclas: N por ficha, con semilla fija (reproducible).
- Paso 1 (números redondos): fichas con ≥ 10 cuerdas con valor → 445; de ellas, ≥ 80 % múltiplos de 10 → 13. Umbrales configurables; tabla de sensibilidad en el README.
- TODO: qué cambió en v1 (color, macrocategorías) y qué evidencias salieron.
