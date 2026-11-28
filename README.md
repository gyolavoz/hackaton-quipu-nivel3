# Quipu · Nivel 3 — ¿regularidad o coincidencia?

**Hackatón Global del Quipu 2026** · Pregunta principal: **Nivel 3** · Secundaria: **Nivel 2**

**Demo (Vercel):** https://hackaton-quipu-nivel3.vercel.app

## Qué hace
1. Formaliza una regla a partir del modelo de Huánuco (QU10001): dos bloques contiguos con sumas parecidas, con dos cuerdas de cola (25 y 26) repartidas una a cada bloque. La regla reproduce 2,000 / 1,880 (`npm run huanuco`).
2. Aplica la regla a las fichas del corpus (filtros en `USO_DEL_CORPUS.md`).
3. Prueba de mezclas: reordena las cuerdas dentro de cada ficha N veces, aplica la misma regla y calcula p = (1 + #mezclas ≥ real) / (1 + N). Corrige por comparaciones múltiples con Benjamini-Hochberg.

## Cómo reproducir
1. Descarga los datos oficiales del sitio del evento y colócalos en `data/` (no se versionan, ver bases §8):
   `data/quipus_hackathon.csv`, `data/huanuco-QU10001.csv`
2. `npm install`
3. `npm run huanuco` (prueba de cordura) · `npm run v0` (regla básica, ver abajo) · `npm run redondos` (paso 1 del embudo)
4. `npm run dev` para verlo en local · `npm run build` genera el sitio estático en `dist/` (Vercel: preset Astro).

Stack: Astro (sitio estático, sin backend) + JavaScript sin dependencias para el análisis (`src/lib/core.js`).

## Resultados

### v0: regla básica de dos bloques (viernes 27)
Regla: ¿se puede partir la ficha en dos bloques de cuerdas contiguas cuyas sumas difieran menos de 2 %? Fichas de 15 a 60 cuerdas con ≥ 80 % de valores: **148**. Prueba de mezclas: 20,000 mezclas por ficha, corrección Benjamini-Hochberg (q < 0.05).

| Variante | Parecen calzar | Sobreviven a las mezclas | Archivo |
|---|---|---|---|
| Con 2 cuerdas de cola (reproduce Huánuco: 2,000 / 1,880) | 58 | **0** | `public/resultados-v0-con-cola.json` |
| Sin cola | 63 | **1** (KH0134, por revisar a mano) | `public/resultados-v0-sin-cola.json` |

**Conclusión:** que dos bloques sumen parecido, por sí solo, es coincidencia aritmética. Por eso la firma debe ser más estricta.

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

## Supuestos y límites
- Un valor vacío no es cero: no suma. TODO: reportar cuántos vacíos hay en cada bloque.
- No se unen fichas KH distintas. Orden: `posicion`, luego `cuerda_uid`.
- Murra (1983) advierte que sumar cifras de mit'a es engañoso; por eso la regla se valida contra el orden.
- TODO: resultados, candidatos, qué no se pudo comprobar.

## Declaración de uso de IA
TODO: herramientas, en qué partes y qué se verificó a mano.

## Datos y licencia
Datos: Open Khipu Repository 2.1.0 (doi:10.5281/zenodo.18025748), selección de Alejo Rojas, exportación de Anthony Cueva. Uso según bases §8.
Código: MIT (ver `LICENSE`).

## Equipo
- Yoshio Cántaro Calderón
- 121-rrg (GitHub)
