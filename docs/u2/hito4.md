# Hito 4 · CRUD, filtros, orden, paginación e índices

**Grupo:** 5  **Emprendimiento:** SILEN Clothing  **Colección (hito 3):** `resenas_prendas`

## 1. Endpoints

| Verbo | Ruta | Protegida | Respuestas |
|---|---|---|---|
| GET | `/api/resenas-prendas` | No | 200 · 400 |
| GET | `/api/resenas-prendas/:id` | No | 200 · 400 · 404 |
| POST | `/api/resenas-prendas` | No | 201 · 400 |
| PATCH | `/api/resenas-prendas/:id` | No | 200 · 400 · 404 |
| DELETE | `/api/resenas-prendas/:id` | No | 200 · 400 · 404 |

## 2. Parámetros de la lista

| Parámetro | Ejemplo | Filtro de MongoDB que arma el servicio |
|---|---|---|
| (igualdad) | `?prendaId=1` | `{ prendaId: 1 }` |
| (rango) | `?ratingMin=4&ratingMax=5` | `{ rating: { $gte: 4, $lte: 5 } }` |
| (texto) | `?comment=calidad` | `{ comment: { $regex: "calidad", $options: "i" } }` |
| `sort` | `?sort=-createdAt` | campos permitidos: `createdAt`, `rating`, `prendaId` |
| `page`, `limit` | `?page=2&limit=10` | `skip((page-1)*limit).limit(limit)`; máximo de `limit`: `50` |

Campos que se pueden cambiar con `PATCH` (lista blanca): `prendaId`, `userId`, `rating`, `comment`, `channel`, `tags`, `details`, `photos`.

## 3. Índice

Consulta más frecuente del workload (hito 2): Consulta de reseñas por `prendaId`, ordenadas por fecha de creación descendente.

```js
// src/models/reseñaPrenda.model.js
resenaPrendaSchema.index({ prendaId: 1, createdAt: -1 });
```

## 4. explain

Pegue la consulta y el `winningPlan` (o una captura de Compass → Explain Plan):

```js
db.resenas_prendas.find({ prendaId: 1 }).sort({ createdAt: -1 }).explain("executionStats")
```

**winningPlan:**

```js
{
  stage: 'FETCH',
  inputStage: {
    stage: 'IXSCAN',
    indexName: 'prendaId_1_createdAt_-1'
  }
}
```

- Etapa ganadora: `IXSCAN`
- `totalDocsExamined`: 0  ·  `nReturned`: 0

La consulta no encontró documentos porque la colección estaba vacía al realizar esta prueba. Sin embargo, MongoDB sí utilizó el índice que creamos para realizar la búsqueda.