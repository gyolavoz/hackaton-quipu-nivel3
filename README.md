# Quipu · Nivel 3 — ¿regularidad o coincidencia?

**Hackatón Global del Quipu 2026** · Pregunta principal: **Nivel 3** · Secundaria: **Nivel 2**

## Qué hace
1. Formaliza una regla a partir del modelo de Huánuco (QU10001): dos bloques contiguos con sumas parecidas, con dos cuerdas de cola (25 y 26) repartidas una a cada bloque. La regla reproduce 2,000 / 1,880 (`npm run huanuco`).
2. Aplica la regla a las fichas del corpus (filtros en `USO_DEL_CORPUS.md`).
3. Prueba de mezclas: reordena las cuerdas dentro de cada ficha N veces, aplica la misma regla y calcula p = (1 + #mezclas ≥ real) / (1 + N). Corrige por comparaciones múltiples con Benjamini-Hochberg.

## Cómo reproducir
1. Descarga los datos oficiales del sitio del evento y colócalos en `data/` (no se versionan, ver bases §8):
   `data/quipus_hackathon.csv`, `data/huanuco-QU10001.csv`
2. `npm install`
3. `npm run huanuco` (prueba de cordura) · `npm run analizar` (genera `public/resultados.json`)
4. `npm run dev` para verlo en local · `npm run build` genera el sitio estático en `dist/` (Vercel: preset Astro).

Stack: Astro (sitio estático, sin backend) + JavaScript sin dependencias para el análisis (`src/lib/core.js`).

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
