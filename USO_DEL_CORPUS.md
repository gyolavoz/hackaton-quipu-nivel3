# Uso del corpus

- **Fuente:** CSV oficial, versión 2026-11-22 (`37,526` cuerdas colgantes de nivel 1, `587` fichas KH). No se redistribuye ni se empaqueta en `dist/` (bases §8).
- **Unidad de análisis:** una ficha `(codigo_qu, codigo_kh)` (no se mezclan fichas de una misma unidad QU). Orden: `posicion`, desempate `cuerda_uid`.
- **Vacíos y casos no evaluables:** un campo vacío (`null`) **no** se imputa ni se cuenta como cero. En el Paso 1 (`minCuerdas = 10`), **445** fichas son evaluables y **142** se reportan como no evaluables (`< 10` cuerdas con valor). Además, cada ficha reporta `vacíos` por bloque para señalar bloques incompletos.
- **Línea base v0:** `15` a `60` cuerdas, `>= 80 %` de cuerdas con valor → **148** fichas elegibles; `20,000` mezclas con semilla fija (Mulberry32) y Benjamini-Hochberg (`58` parecen calzar con cola, `0` sobreviven).
- **Regla oficial congelada (v1 — 28 nov 2026, 10:08 UTC-5):**
  1. **Prueba de cordura (`QU1001`):** `26` cuerdas de nivel 1, `96.2 %` múltiplos de 10; pasa **`5/6`** rasgos oficiales (`Bloques` con reparto de cola `2,000/2,028`, `Pares`, `Color`, `Sumas rep.`, `Cierre`) y `91.4 pts`.
  2. **Paso 1 (números redondos):** `>= 10` cuerdas con valor (`445`) y `>= 80 %` múltiplos de 10 → **13** candidatas (`2.9 %`). Las restantes **`432`** fichas evaluables conforman el **grupo de control**.
  3. **Paso 2 y 3 (perfil de 6 rasgos por grupos y color):**
     - **Bloques:** corte óptimo sobre fronteras de `grupo_uid` ($K \in \{2,3,4\}$ por PD $O(K \cdot G^2)$, defecto $K=2$ con reparto de últimas 2 cuerdas).
     - **Pares en grupo:** pares positivos iguales adyacentes **dentro del mismo `grupo_uid`**.
     - **Color por grupo:** coherencia intra-grupo sobre códigos Ascher (sin asignar significado fijo color–servicio).
     - **Jerarquía (`G = G + G`):** al menos 1 grupo positivo cuya suma iguala la suma de otros dos.
     - **Sumas repetidas:** al menos 2 grupos positivos con la misma suma.
     - **Cierre físico:** últimas 2 cuerdas físicas iguales y positivas (`null` no se salta).
  4. **Paso 4 y 5 (Nivel 3 + Nivel 2):** `2,000` permutaciones manteniendo unidos `(valor, color)` y tamaños de grupo; corrección Benjamini-Hochberg independiente por cada rasgo (`q < 0.05`) sobre las `13` candidatas; ranking oficial por `nSig` → `nPresentes` → puntaje exploratorio, y comparativa `#5 vs #6` (`KH0116` vs `KH0115`).
- **Criterio etnohistórico (Murra, 1983):** las diferencias regionales en la mit'a impiden asumir sumas universales fijas (como `2,000`); por ello todas las comparaciones usan proporciones relativas y se validan contra permutaciones internas del orden y el grupo de control no redondo.
