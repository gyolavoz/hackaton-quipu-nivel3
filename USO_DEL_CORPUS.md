# Uso del corpus

- **Fuente:** CSV oficial, versión 2026-11-22 (`37,526` cuerdas colgantes de nivel 1, `587` fichas KH). No se redistribuye ni se empaqueta en `dist/` (bases §8).
- **Unidad de análisis:** una ficha `(codigo_qu, codigo_kh)` (no se mezclan fichas de una misma unidad QU). Orden: `posicion`, desempate `cuerda_uid`.
- **Vacíos y casos no evaluables:** un campo vacío (`null`) **no** se imputa ni se cuenta como cero. En el Paso 1 (`minCuerdas = 10`), **445** fichas son evaluables y **142** se reportan como no evaluables (`< 10` cuerdas con valor). Además, cada ficha reporta `vacíos` por bloque para señalar bloques incompletos.
- **Línea base v0:** `15` a `60` cuerdas, `>= 80 %` de cuerdas con valor → **148** fichas elegibles; `20,000` mezclas con semilla fija (Mulberry32) y Benjamini-Hochberg (`58` parecen calzar con cola, `0` sobreviven).
- **Regla oficial congelada (v1 — 28 nov 2026, 10:08 UTC-5):**
  1. **Prueba de cordura (`QU1001`):** `26` cuerdas de nivel 1, `96.2 %` múltiplos de 10; pasa **`5/6`** rasgos oficiales (`Bloques` con reparto de cola: el modelo suma `2,000/1,880`; la regla automática incluye el grupo fuera de la suma y calcula `2,000/2,028`; `Pares`, `Color`, `Sumas rep.`, `Cierre`) y `91.4 pts`.
  2. **Paso 1 (números redondos):** `>= 10` cuerdas con valor (`445`) y `>= 80 %` múltiplos de 10 → **13** candidatas (`2.9 %`). Las restantes **`432`** fichas evaluables conforman el **grupo de control**.
  3. **Paso 2 y 3 (perfil de 6 rasgos por grupos y color):**
     - **Bloques:** corte óptimo sobre fronteras de `grupo_uid` ($K \in \{2,3,4\}$ por PD $O(K \cdot G^2)$, defecto $K=2$ con reparto de últimas 2 cuerdas).
     - **Pares en grupo:** pares positivos iguales adyacentes **dentro del mismo `grupo_uid`**.
     - **Color por grupo:** coherencia intra-grupo sobre códigos Ascher (sin asignar significado fijo color–servicio).
     - **Jerarquía (`G = G + G`):** al menos 1 grupo positivo cuya suma iguala la suma de otros dos.
     - **Sumas repetidas:** al menos 2 grupos positivos con la misma suma.
     - **Cierre físico:** últimas 2 cuerdas físicas iguales y positivas (`null` no se salta).
  4. **Paso 4 y 5 (Nivel 3 + Nivel 2):** `2,000` permutaciones (verificado también con `20,000`: mismo top 5) manteniendo unidos `(valor, color)` y tamaños de grupo; corrección Benjamini-Hochberg independiente por cada rasgo (`q < 0.05`) sobre las `13` candidatas; ranking oficial por `nSig` → `nPresentes` → puntaje exploratorio, y comparativa `#5 vs #6` (`KH0116` vs `KH0115`).
- **Criterio etnohistórico (Murra, 1983):** las diferencias regionales en la mit'a impiden asumir sumas universales fijas (como `2,000`); por ello todas las comparaciones usan proporciones relativas y se validan contra permutaciones internas del orden. El grupo de control no redondo se reporta como comparación descriptiva: las diferencias van en la dirección esperada pero no son significativas con 13 fichas.

### Detalle del embudo del paso 1

| Paso | Criterio | Fichas | Por qué |
|---|---|---|---|
| Inicio | Fichas del corpus (`codigo_kh`) | 587 | Unidad de análisis: una ficha, sin mezclar fichas de una misma unidad QU. |
| a | Al menos 1 cuerda con valor registrado | 565 | Sin ningún valor no hay nada que evaluar. Los vacíos no se cuentan como cero. |
| b | Al menos 10 cuerdas con valor | **445** | Con pocas cuerdas, que todas sean redondas puede ocurrir por azar. Las fichas que no llegan **no se descartan por no parecerse a Huánuco**, sino por falta de datos. |
| c | ≥ 80 % de sus valores son múltiplos de 10 | **13** | Rasgo de quipu de planificación (cuotas redondas). Huánuco: 96 % (25 de 26; la excepción es el 68, fuera de la suma). |

Los umbrales de b y c son una decisión del equipo, no de una fuente; por eso se muestra la tabla de sensibilidad. Al citar el resultado: "13 de 445 fichas evaluables" o "13 de 587 fichas del corpus".


### Publicación y enriquecimiento visual opcional
- Paso 2: se publican en la demo las cuerdas (posición, grupo, color, valor) solo de las 13 fichas que pasan el paso 1, tras consultarlo con la organización. Huánuco se dibuja solo con cuerdas de nivel 1, como el corpus.
- Open Quipu *Medium* (opcional en `/dashboard`): `medium_cords.csv` y `medium_quipus.csv` pueden cargarse localmente o en el navegador junto al CSV oficial únicamente para dibujar ramas subsidiarias (niveles 2 y 3) y mostrar procedencia, museo y fotos de referencia en un visor flotante, sin alterar en ningún caso las estadísticas ni el ranking calculados sobre nivel 1.
