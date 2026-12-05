# Hito 6 · API con PostgreSQL y MongoDB juntos (SILEN Clothing)

## 1. Distribución de datos por base
* **PostgreSQL (Prisma):** `User`, `Category`, `Prenda`, `Order`, `OrderItem`. Datos transaccionales y relacionales con integridad referencial (claves foráneas, stock, precios, roles y pedidos).
* **MongoDB (Mongoose):** `ReseñaPrenda` (`reseñaprendas`). Documentos flexibles con comentarios, calificaciones, etiquetas de ajuste/talla y alta frecuencia de lectura/escritura.

## 2. Endpoints que integran ambas bases
| Endpoint | Flujo entre bases | Códigos HTTP |
| :--- | :--- | :--- |
| `POST /api/resenas` | Valida que `prendaId` exista en PostgreSQL (`404` si no); extrae `usuarioId` del JWT (`req.user.id`); inserta el documento en MongoDB. | `201`, `400`, `401`, `404` |
| `GET /api/resenas` | Pagina y filtra en MongoDB; recolecta los `prendaId` y consulta PostgreSQL en **una sola query** con `WHERE id IN (...)` (sin N+1). | `200`, `400` |
| `GET /api/prendas/:id/resenas` | Busca la prenda en PostgreSQL (`404` si no existe), calcula conteo y promedio con `aggregate` en MongoDB y adjunta la lista de reseñas. | `200`, `404` |
| `DELETE /api/prendas/:id` | Elimina primero en PostgreSQL (`409` si tiene pedidos asociados por FK) y luego ejecuta `deleteMany` en MongoDB. | `204`, `401`, `403`, `404`, `409` |

## 3. Orden de escritura y manejo de fallos parciales (sin transacciones distribuidas)
Al no existir transacciones ACID entre PostgreSQL y MongoDB, aplicamos la regla **leer y validar primero, escribir al final**:
1. **Al crear una reseña (`POST`):** primero se lee en PostgreSQL. Si PostgreSQL falla o la prenda no existe, no se escribe nada en MongoDB. Si MongoDB falla al insertar, PostgreSQL no sufrió modificaciones, manteniendo consistencia total.
2. **Al eliminar una prenda (`DELETE`):** primero se borra en PostgreSQL porque es la base con restricciones de clave foránea (`OrderItem`). Si PostgreSQL rechaza (`409`), MongoDB queda intacto. Si PostgreSQL borra con éxito pero MongoDB falla antes del `deleteMany`, quedarían reseñas huérfanas en MongoDB (la prenda ya no existe en el catálogo); en ese caso, el listado enriquece `prenda: null` sin romper la API y un reintento o tarea de limpieza elimina los documentos cuyo `prendaId` ya no exista en PostgreSQL.