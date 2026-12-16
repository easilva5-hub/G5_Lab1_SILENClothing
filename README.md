# Laboratorio 3 · Autenticación, relaciones y transacciones con Prisma 7 + PostgreSQL

**Desarrollo Web Avanzado (A0R04) · ESPE · Unidad: API REST, seguridad y persistencia**

Evolución de los Laboratorios 1 y 2: la API MVC de **SILEN Clothing** conserva su catálogo de prendas en PostgreSQL con Prisma ORM y agrega autenticación JWT, autorización por roles, perfiles de cliente, pedidos con descuento seguro de stock, cancelación y consultas administrativas. **La entrega se ejecuta en local; el despliegue en Railway queda fuera del alcance de esta versión.**

| Dato | Valor |
|---|---|
| Grupo | G5 |
| Emprendimiento | SILEN Clothing |
| Integrantes | DANIEL ISAI CHIRIBOGA ZURITA; PEDRO ISAAC MAISINCHO PAUCAR; ERICK ALEJANDRO SILVA CULQUI |
| NRC | 36878 |
| Fecha | 28/10/2026 |
| Repositorio | https://github.com/easilva5-hub/G5_Lab1_SILENClothing |

## 1. Cómo ejecutar

**Requisitos:** Node.js 20 o superior, PostgreSQL (instalación local o Docker), npm y Postman.

```bash
npm install
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
npm run dev
```

## 2. Tecnologías y configuración

| Tecnología | Uso |
|---|---|
| Node.js + Express | Servidor HTTP y rutas REST |
| PostgreSQL | Base de datos relacional |
| Prisma ORM 7.10.1 | Modelos, migraciones, transacciones y consultas |
| `@prisma/client` y `@prisma/adapter-pg` 7.10.1 | Cliente Prisma y conexión PostgreSQL |
| `pg` 8.x | Driver de PostgreSQL |
| `bcryptjs` | Hash y verificación de contraseñas |
| `jsonwebtoken` | Generación y verificación de JWT |
| Postman | Pruebas de endpoints y variables de tokens |

- `prisma.config.ts`: configuración de la URL y el seed.
- `prisma/schema.prisma`: modelos, enums, relaciones y mapeos.
- `src/db/prisma.js`: instancia central de Prisma Client con `PrismaPg`.
- `.env.example`: plantilla sin datos sensibles.

## 3. Estructura del proyecto en capas

```text
SILENClothing_Lab3/
├── src/
│   ├── app.js
│   ├── server.js
│   ├── routes/             # auth, prendas, orders y admin
│   ├── controllers/        # recibe req y construye res
│   ├── services/           # reglas de negocio y consultas Prisma
│   ├── middlewares/       # JWT, roles, errores y logging
│   ├── db/prisma.js        # instancia única del ORM
│   └── utils/httpError.js
├── prisma/
│   ├── schema.prisma
│   ├── migrations/         # init y relaciones
│   └── seed.js
├── postman/
│   └── G5_Lab3_SILENClothing.postman_collection.json
├── evidencias/             # crear y adjuntar capturas locales
├── prisma.config.ts
├── docker-compose.yml
├── MODELO_ER.md
├── .env.example
└── README.md
```

## 4. Modelo de datos y relaciones reales

Ver [`MODELO_ER.md`](MODELO_ER.md) para el diagrama y las justificaciones completas.

| Relación | Cardinalidad | Política `onDelete` y motivo |
|---|---|---|
| `User` → `Customer` | 1:1; `Customer.userId @unique` | `Cascade`: al eliminar un usuario, se elimina su perfil |
| `Customer` → `Order` | 1:N | `Restrict`: evita eliminar un cliente con pedidos registrados |
| `Order` → `OrderItem` | 1:N | `Cascade`: las líneas dependen del pedido |
| `Prenda` → `OrderItem` | 1:N; junto a Order forma N:M explícita | `Restrict`: protege la referencia histórica a prendas vendidas |
| `Categoria` → `Prenda` | 1:N opcional | `SetNull`: eliminar una categoría no elimina inventario |

La relación N:M **Order ↔ Prenda** utiliza `OrderItem` como tabla intermedia y almacena `quantity` y `unitPrice`, para preservar el precio de venta de cada línea. Se incluyen:

- Enums `Role` (`USER`, `ADMIN`) y `OrderStatus` (`PENDING`, `DELIVERED`, `CANCELLED`).
- `Decimal(10,2)` para `Prenda.precio`, `Order.total` y `OrderItem.unitPrice`.
- `DateTime` para creación y actualización.
- Clave primaria compuesta `@@id([orderId, prendaId])` e índice `@@index([status, createdAt])`.
- Nombres SQL en `snake_case` mediante `@map` y `@@map`.

## 5. Autenticación JWT y autorización

| Operación | Descripción |
|---|---|
| `POST /api/auth/register` | Valida los datos, aplica `bcrypt.hash(..., 10)` y crea `User` + perfil `Customer` mediante escritura anidada 1:1; asigna `USER` |
| `POST /api/auth/login` | Verifica la contraseña con `bcrypt.compare` y firma JWT con el `id` y `role` |
| `GET /api/auth/me` | Obtiene datos del usuario autenticado sin devolver la contraseña |
| `authenticateToken` | Comprueba el JWT antes de acceder a endpoints privados |
| `requireRole("ADMIN")` | Restringe operaciones de escritura del catálogo y módulo administrativo |

Las credenciales incorrectas responden **401** con un mensaje genérico; la ausencia de token responde **401**; token inválido o rol sin permisos responde **403**. Los datos del usuario se proyectan con `select` para no devolver contraseñas.

Usuarios de desarrollo cargados por el seed:

| Rol | Correo | Contraseña de prueba |
|---|---|---|
| ADMIN | `admin@silen.com` | `Admin123*` |
| USER | `cliente@silen.com` | `Cliente123*` |

Estas credenciales son únicamente para el entorno de prueba local.

## 6. Endpoints y permisos

| Método | Endpoint | Función | Acceso | Éxito y errores principales |
|---|---|---|---|---|
| POST | `/api/auth/register` | Registrar usuario y perfil | Público | 201; 400, 409 |
| POST | `/api/auth/login` | Obtener JWT | Público | 200; 400, 401 |
| GET | `/api/auth/me` | Perfil del token | Autenticado | 200; 401, 403 |
| GET | `/api/prendas` | Listar prendas | Público | 200 |
| GET | `/api/prendas/:id` | Consultar prenda | Público | 200; 400, 404 |
| POST | `/api/prendas` | Crear prenda | ADMIN | 201; 400, 401, 403, 409 |
| POST | `/api/prendas/lote` | Crear lote de prendas atómicamente | ADMIN | 201; 400, 409 |
| PUT | `/api/prendas/:id` | Actualizar prenda | ADMIN | 200; 400, 404, 409 |
| DELETE | `/api/prendas/:id` | Eliminar prenda | ADMIN | 204; 404, 409 |
| POST | `/api/orders` | Crear pedido y descontar stock | Autenticado con perfil de cliente | 201; 400, 403, 404, 409 |
| GET | `/api/orders` | Listar pedidos del cliente | Autenticado con perfil de cliente | 200; 403 |
| PATCH | `/api/orders/:id/cancel` | Cancelar pedido pendiente y reponer stock | Propietario del pedido | 200; 403, 404, 409 |
| GET | `/api/admin/orders` | Consultar pedidos con filtros y paginación | ADMIN | 200; 400, 401, 403 |
| PATCH | `/api/admin/orders/:id/status` | Marcar pedido como entregado | ADMIN | 200; 400, 404, 409 |
| GET | `/api/admin/reports/top-products` | Productos más vendidos | ADMIN | 200; 400 |

*Nota:* las tablas resumen los códigos más relevantes; la autenticación puede añadir `401` o `403` a cualquier endpoint protegido.

## 7. Pedido con transacción y recurso limitado

El **recurso limitado es el stock de cada prenda**. `POST /api/orders` recibe:

```json
{
  "items": [
    { "prendaId": 1, "quantity": 2 },
    { "prendaId": 2, "quantity": 1 }
  ]
}
```

En `src/services/order.service.js`, `prisma.$transaction(async tx => { ... })` consulta el precio de cada prenda y ejecuta una actualización condicional (`tx.prenda.updateMany`) con `stock: { gte: quantity }` y `stock: { decrement: quantity }`.

- **COMMIT:** si todas las prendas existen y tienen unidades disponibles, se descuenta cada stock y se crea `Order` con los `OrderItem`.
- **ROLLBACK:** si cualquier línea no tiene stock, se lanza `HttpError(409, ...)`. La transacción se revierte: **no queda un pedido parcial ni descuentos permanentes de líneas anteriores**.
- **Cancelación:** `PATCH /api/orders/:id/cancel` comprueba existencia (`404`), propiedad (`403`) y estado pendiente (`409` si no corresponde). Cambia a `CANCELLED` y repone el stock en una misma transacción.

El CRUD de prendas mantiene también la operación de lote `POST /api/prendas/lote` del Lab 2, que es atómica y revierte todo el lote cuando una creación falla.

## 8. Administración y consultas avanzadas

El módulo `src/services/admin.service.js` es exclusivo de `ADMIN` e implementa:

- **Filtros:** `GET /api/admin/orders?status=PENDING&from=2026-10-01&to=2026-10-31`.
- **Paginación:** `page` y `limit` con `skip`/`take`; `count` calcula el total.
- **Relaciones:** `include` carga cliente e ítems; `select` restringe los datos visibles.
- **Orden:** `orderBy` por fecha descendente.
- **Reporte:** `GET /api/admin/reports/top-products?limit=5` utiliza `groupBy` para sumar cantidades, excluyendo pedidos cancelados.

## 9. Validaciones y errores HTTP

| Situación | Respuesta |
|---|---|
| Datos ausentes o inválidos | 400 Bad Request |
| Login incorrecto o token ausente | 401 Unauthorized |
| Token inválido, rol insuficiente o pedido ajeno | 403 Forbidden |
| Recurso inexistente | 404 Not Found |
| Correo/nombre duplicado (`P2002`), stock insuficiente o estado no permitido | 409 Conflict |
| Clave foránea restringida (`P2003`) | 409 Conflict |
| Registro inexistente en operación Prisma (`P2025`) | 404 Not Found |
| Texto demasiado largo o rango inválido (`P2000`, `P2020`) | 400 Bad Request |

**Validaciones de prendas:** `nombre` de 3 a 80 caracteres; `precio` positivo; `stock` entero no negativo; `talla` hasta 10 caracteres y `categoria` hasta 40, ambas opcionales. **Validaciones de pedidos:** `items` no vacío, identificadores y cantidades enteros positivos y sin prendas repetidas en el mismo pedido.

## 10. Colección de Postman y evidencias locales

Importar `postman/G5_Lab3_SILENClothing.postman_collection.json`. La colección está organizada en **4 carpetas y 25 peticiones** que cubren autenticación, roles, CRUD, pedidos, rollback, cancelación y reportes. Configurar la variable `baseUrl = http://localhost:30XX`.

Ejecutar primero los logins de ADMIN y USER. Los scripts de la colección guardan los tokens en las variables `adminToken` y `userToken`; las peticiones privadas usan `Bearer {{adminToken}}` o `Bearer {{userToken}}`, según el rol.


## 11. Qué se adaptó del kit del Lab 3

| Archivo | Adaptación para SILEN Clothing |
|---|---|
| `prisma/schema.prisma` | Modelos de `User`, `Customer`, `Order`, `OrderItem`, `Prenda` y `Categoria`; enums, FK y mapeos |
| `prisma/migrations/` | Migración de relaciones e índices sobre el esquema anterior |
| `prisma/seed.js` | Datos de desarrollo, usuarios ADMIN/USER y prendas de ejemplo |
| `src/middlewares/auth.js` | `authenticateToken` y `requireRole` |
| `src/routes/auth.routes.js` y `src/controllers/auth.controller.js` | Endpoints de registro, login y perfil |
| `src/services/auth.service.js` | bcrypt, JWT y creación anidada de cliente |
| `src/services/order.service.js` | Pedidos con stock condicional, rollback y cancelación |
| `src/services/admin.service.js` | Filtros, paginación, count, include/select y groupBy |
| `src/routes/prenda.routes.js` | Lecturas públicas y escrituras restringidas a ADMIN |
| `src/middlewares/errorHandler.js` | Traducción de errores Prisma y HTTP, incluyendo 409 |
| `postman/G5_Lab3_SILENClothing.postman_collection.json` | 25 solicitudes agrupadas en 4 carpetas y uso de tokens |
| `MODELO_ER.md` | Cardinalidades, `onDelete` y decisiones de modelado |

## 12. Aporte de cada integrante (Lab 3)

**Distribución propuesta de responsabilidades.** Esta tabla reparte el trabajo para organizar la exposición y revisión; antes de entregarla como registro de aportes realizados, el grupo debe confirmar y ajustar lo que efectivamente hizo cada integrante.

| Integrante | Qué hizo (archivos / pasos) |
|---|---|
| DANIEL ISAI CHIRIBOGA ZURITA |Implementación de autenticación y seguridad. Desarrollo de auth.routes.js, auth.controller.js, auth.service.js y auth.js. Registro, login, JWT, bcrypt y protección de rutas mediante roles USER y ADMIN.|
| ERICK ALEJANDRO SILVA CULQUI |Diseño y configuración de PostgreSQL y Prisma. Modificación de schema.prisma, seed.js, migraciones y MODELO_ER.md. Implementación de relaciones 1:1, 1:N y N:M, claves foráneas, restricciones e índices.|
| PEDRO ISAAC MAISINCHO PAUCAR |Implementación del sistema de pedidos y administración. Desarrollo de order.service.js, admin.service.js y sus rutas y controladores. Transacciones, control de stock, rollback, cancelaciones, filtros, paginación y pruebas con Postman.|





## 13. Declaración de uso de IA

- **Herramienta utilizada:**.
- **Para qué se utilizó:** apoyo para comprender la arquitectura por capas con Express y Prisma, adaptar el kit del Lab 3 al emprendimiento SILEN Clothing, preparar código de autenticación y autorización, diseñar las relaciones, plantear las operaciones de pedidos con transacciones, construir consultas administrativas, organizar pruebas de Postman y redactar documentación.
- **Qué corresponde verificar al equipo:** revisar el código, configurar PostgreSQL, aplicar las migraciones, ejecutar seed y endpoints, validar los códigos HTTP, comprobar la reversión de stock, ejecutar la colección de Postman y generar las evidencias. No se declara aquí que todas esas pruebas ya estén aprobadas.

---

## Taller · Tarjeta B · Categorías y búsqueda avanzada · Daniel Isai Chiriboga Zurita

### Contrato REST (tarjeta B)

| Método | Ruta | Rol | Body / Query | Éxito | Errores |
|---|---|---|---|---|---|
| POST | `/api/categories` | ADMIN | `{ "name": "Streetwear" }` | 201 `{id,name}` | 400 nombre vacío / largo, 401 sin token, 403 USER, 409 duplicado |
| GET | `/api/categories` | Público | — | 200 `[{id,name,_count:{products:n}}]` | — |
| PUT | `/api/products/:id/categories` | ADMIN | `{ "categoryIds": [1,2] }` | 200 prenda con `categories` | 400 lista inválida, 401 sin token, 403 USER, 404 prenda o categoría inexistente |
| GET | `/api/products/search` | Público | `q`, `category`, `min`, `max`, `sort`, `page`, `limit` | 200 `{page,limit,total,pages,data}` | 400 filtros / orden / paginación inválidos |
| GET | `/api/categories/:id/products` | Público (reto opcional) | `page`, `limit` | 200 `{category,page,limit,total,pages,data}` | 400 paginación / id inválido, 404 categoría inexistente |

**Búsqueda:** `q` contiene sin distinguir mayúsculas (`contains` + `mode: "insensitive"`), `category` busca por el nombre mediante `categorias: { some: { nombre: ... } }`, `min`/`max` filtran el precio Decimal inclusivo. `sort`: `price_asc`, `price_desc` o `name` (predeterminado). `page` empieza en 1 y `limit` vale 10 por defecto (máximo 100). El catálogo se pagina con `skip/take` y calcula `total` con `count`.

**Modelo:** no se introduce una nueva tabla `Product`: `Product` de la tarjeta corresponde a `Prenda` de SILEN Clothing. Se conserva el modelo `Categoria` existente (tabla `categorias`, atributo `nombre`) y su enlace antiguo `categoriaId` 1:N con `onDelete: SetNull`. La nueva relación `Categoria.prendasEtiquetadas` ↔ `Prenda.categorias` es **N:M implícita**, con `@relation("PrendaCategorias")` en ambos lados. Prisma administra automáticamente la tabla de unión y sus enlaces; **no se declara un `onDelete` explícito en la N:M implícita**. El borrado de una categoría elimina sus asociaciones de la unión, pero no borra prendas. El contrato HTTP usa `name` aunque la columna y el atributo Prisma se llamen `nombre`.

**Capas:** `src/routes/category.routes.js`, `product.routes.js` → `src/controllers/category.controller.js` → `src/services/category.service.js` → Prisma/PostgreSQL. Los errores del servicio se expresan mediante `HttpError`; duplicados Prisma `P2002` llegan a `errorHandler` como HTTP 409. Las rutas ADMIN usan `authenticateToken` y `requireRole("ADMIN")`.






## Taller - Tarjeta C: Estados e historial de pedidos

Se implementó el control de estados de los pedidos y un historial para registrar los cambios realizados.

### Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| PATCH | /api/admin/orders/:id/status | Permite al administrador cambiar el estado de un pedido. |
| GET | /api/orders/:id/history | Permite consultar el historial del pedido al propietario o administrador. |
| PATCH | /api/orders/:id/cancel | Permite al cliente cancelar un pedido pendiente o confirmado. |

### Estados permitidos

- PENDING → CONFIRMED
- PENDING → CANCELLED
- CONFIRMED → DELIVERED
- CONFIRMED → CANCELLED

Los pedidos DELIVERED y CANCELLED no permiten nuevos cambios de estado.

### Validaciones

- 400: Estado inválido.
- 403: Usuario sin permisos.
- 404: Pedido no encontrado.
- 409: Cambio de estado no permitido.

Los cambios se registran en OrderStatusHistory con el estado anterior, el nuevo estado, el usuario responsable, la fecha y una nota opcional.

La actualización del estado y el registro del historial se realizan dentro de una transacción.


---

## Taller U2 · Tarjeta C · Ranking · Pedro Isaac Maisincho

Ranking de prendas mejor calificadas que une las dos bases: las calificaciones viven en MongoDB (colección `resenas_prendas`, modelo `ResenaPrenda`) y los datos de la prenda en PostgreSQL (modelo Prisma `Prenda`). También se expone el listado paginado de las reseñas del usuario autenticado.

### Contrato REST (tarjeta C)

| Método | Ruta | Rol | Body / Query | Respuestas |
|---|---|---|---|---|
| GET | `/api/prendas/ranking` (alias `/api/products/ranking`) | Público | `minReviews` (entero ≥ 1, por defecto 1), `limit` (entero 1–50, por defecto 5), `category` (nombre, opcional) | 200 `{ minReviews, category, data: [{ position, prenda, average, total }] }` · 400 `minReviews` / `limit` no enteros positivos, `limit > 50` o `category` inválida |
| GET | `/api/users/me/reviews` | Autenticado (USER / ADMIN) | `page` (entero ≥ 1, por defecto 1), `limit` (entero 1–50, por defecto 10) | 200 `{ data: [reseña + prenda], total, page, limit, pages }` · 400 `page` / `limit` inválidos · 401 sin token (token inválido o expirado: 403, comportamiento existente de `authenticateToken`) |

**Ranking:** `ranking.repository.js` ejecuta un `aggregate` con `$group` por `prendaId` (`average: { $avg: "$rating" }`, `total: { $sum: 1 }`), `$match: { total: { $gte: minReviews } }` y `$sort: { average: -1, total: -1, _id: 1 }`; `_id: 1` deja un desempate determinista entre prendas con el mismo promedio y total. `average` se redondea a 1 decimal. `category` se compara sin distinguir mayúsculas contra la categoría de texto de la prenda, su `categoriaRelacion` (1:N) y sus `categorias` (N:M de la Tarjeta B).

**Mis reseñas:** el `userId` sale exclusivamente del JWT (`req.user.id`), nunca del body ni del query. Se ordenan de la más reciente a la más antigua (`createdAt: -1`) y se excluyen los campos embebidos `replies`, `helpfulBy` y `helpfulCount`. Cada reseña incluye su `prenda` (o `null` si fue eliminada de PostgreSQL).

**¿Por qué 2 consultas y no N+1?** Un enfoque ingenuo haría el `aggregate` y luego un `findUnique` por cada prenda del ranking (1 + N consultas: con 50 prendas serían 51 viajes a PostgreSQL). Aquí siempre son **2 consultas**, sin importar el tamaño: (1) el `aggregate` en MongoDB y (2) un único `prisma.prenda.findMany({ where: { id: { in: ids } } })` en `prendaRepository.findManyByIds(ids, category)`. El cruce se hace en memoria con un `Map` por `id`, recorriendo los resultados en el orden exacto que devolvió MongoDB. `GET /api/users/me/reviews` aplica la misma técnica: una página de reseñas (más su `countDocuments`) y un solo `findMany` para las prendas de esa página.

**¿Por qué el `limit` se aplica después de cruzar con PostgreSQL?** MongoDB no sabe qué prendas siguen existiendo ni a qué categoría pertenecen. Si se aplicara `$limit` en el `aggregate`, una prenda borrada (reseñas huérfanas) o de otra categoría ocuparía un puesto y luego se descartaría, devolviendo menos de `limit` elementos y con huecos en `position`. Por eso el servicio filtra primero las prendas inexistentes o de otra categoría (registrándolas con `console.warn` para detectar reseñas huérfanas), numera `position` de forma correlativa y solo entonces corta en `limit`.

**Capas:** `src/routes/prenda.routes.js`, `product.routes.js` (`/ranking` registrado **antes** de `/:id`) y `user.routes.js` → `src/controllers/ranking.controller.js` → `src/services/ranking.service.js` → `src/repositories/ranking.repository.js` (Mongoose) y `src/repositories/prenda.repository.js` (Prisma). El servicio no importa `prisma` ni modelos; los errores de validación se lanzan con `HttpError(400)` y los responde `errorHandler`.

**Postman:** `postman/G5_Taller_C_Ranking.postman_collection.json`, carpeta `Taller · C · Isaac Maisincho` (variables `{{baseUrl}}` y `{{token}}`; la petición de preparación inicia sesión con `cliente@silen.com` y guarda el token).

---

## Taller U2 · Nuevas funcionalidades con MongoDB

El presente taller amplía la colección `resenas_prendas` de MongoDB, correspondiente al modelo `ResenaPrenda`, mediante nuevas funcionalidades de respuestas, estadísticas y ranking de reseñas.

**Adaptación del modelo:** en este proyecto, las reseñas del taller se almacenan en MongoDB mediante la colección `resenas_prendas`. Se utiliza la ruta `/api/resenas-prendas` para estas operaciones, evitando confundirlas con `/api/reviews`, que ya corresponde al modelo `Review` almacenado en PostgreSQL.

### Tarjeta A · Respuestas y reseñas útiles · Erick Alejandro Silva Culqui

#### Contrato REST (tarjeta A)

| Método | Ruta | Rol | Body / Query | Éxito | Errores |
|---|---|---|---|---|---|
| POST | `/api/resenas-prendas/:id/replies` | Autenticado | `{ "text": "..." }` | 201 respuesta creada con `_id`, `userId`, `author`, `text` y `createdAt` | 400 texto menor a 3 o mayor a 300 caracteres, 401 sin token, 404 reseña inexistente |
| DELETE | `/api/resenas-prendas/:id/replies/:replyId` | Autor de la respuesta o ADMIN | — | 204 respuesta eliminada | 401 sin token, 403 sin permisos, 404 reseña o respuesta inexistente |
| PUT | `/api/resenas-prendas/:id/helpful` | Autenticado | — | 200 `{ resenaId, helpfulCount, markedByMe }` | 401 sin token, 403 si intenta marcar su propia reseña, 404 reseña inexistente |
| DELETE | `/api/resenas-prendas/:id/helpful` | Autenticado | — | 200 `{ resenaId, helpfulCount, markedByMe }` | 401 sin token, 404 reseña inexistente |

**Modelo:** se agregan los subdocumentos `replies` dentro de cada reseña, con identificador propio, `userId`, `author`, `text` y `createdAt`. Las respuestas se almacenan embebidas porque pertenecen a una reseña y normalmente se consultan junto con ella. El campo `userId` se obtiene del JWT y el nombre `author` se copia del usuario correspondiente en PostgreSQL.

También se incorpora `helpfulBy`, un arreglo de identificadores de usuarios que marcaron la reseña como útil, y el virtual `helpfulCount`, que calcula la cantidad de marcas a partir del tamaño del arreglo.

**Operaciones:** `$push` con `runValidators` para agregar respuestas, `$pull` para eliminarlas y `$addToSet` para registrar marcas útiles sin duplicar usuarios. Se impide que un usuario marque su propia reseña como útil.

### Tarjeta B · Estadísticas de reseñas · Daniel Isai Chiriboga Zurita

#### Contrato REST (tarjeta B)

| Método | Ruta | Rol | Body / Query | Éxito | Errores |
|---|---|---|---|---|---|
| GET | `/api/prendas/:id/resenas/resumen` | Público | `from`, `to` | 200 `{ prenda, total, average, lastReviewAt, distribution, byChannel, topTags }` | 400 fecha inválida o `from` posterior a `to`, 404 prenda inexistente |
| GET | `/api/resenas-prendas/stats/monthly` | Público | `year`, `prendaId` | 200 `{ year, months: [{ month, total, average }] }` | 400 año fuera del rango 2000–2100 o `prendaId` inválido |

**Estadísticas:** el resumen de una prenda obtiene sus datos desde PostgreSQL y calcula las estadísticas de sus reseñas en MongoDB. La distribución contempla las cinco calificaciones posibles, incluso cuando alguna tenga cero reseñas. El resumen incluye el total, promedio, fecha de la última reseña, distribución por calificación, cantidad por canal y las tres etiquetas más utilizadas.

**Modelo y consultas:** se utiliza un pipeline de agregación de MongoDB sobre `resenas_prendas`, con `$match`, `$facet`, `$group`, `$unwind` y `$sort`. Se aprovechan los campos `prendaId`, `rating`, `channel`, `tags` y `createdAt`, evitando traer todos los documentos a JavaScript para calcular los resultados.

El parámetro `year` es opcional en las estadísticas mensuales; si no se proporciona, se utiliza el año actual. El parámetro `prendaId` identifica la prenda que se desea consultar.

### Tarjeta C · Ranking y reseñas del usuario · Pedro Isaac Maisincho Paucar

#### Contrato REST (tarjeta C)

| Método | Ruta | Rol | Body / Query | Éxito | Errores |
|---|---|---|---|---|---|
| GET | `/api/prendas/ranking` | Público | `minReviews`, `limit`, `category` | 200 `{ minReviews, category, data }` | 400 `minReviews` o `limit` no son enteros positivos |
| GET | `/api/users/me/resenas` | Autenticado | `page`, `limit` | 200 `{ data, total, page, limit, pages }` | 400 página o límite inválido, 401 sin token |

**Ranking:** se agrupan las reseñas en MongoDB por `prendaId`, calculando el promedio de calificación y el total de reseñas. Se filtran las prendas que no alcanzan el mínimo solicitado y se ordenan por promedio descendente, cantidad de reseñas descendente y, como desempate, identificador de prenda ascendente.

Los valores predeterminados son `minReviews = 1` y `limit = 5`, con un límite máximo de 50 resultados. El parámetro `category` permite filtrar por categoría utilizando los datos de PostgreSQL.

**Integración de bases:** MongoDB calcula los promedios y totales; posteriormente, PostgreSQL recupera los datos de todas las prendas mediante una sola consulta con `findMany` e `in`. El límite se aplica después de filtrar las prendas recuperadas de PostgreSQL, evitando consultas N+1.

**Mis reseñas:** el endpoint obtiene el identificador del usuario desde el JWT, consulta sus reseñas en MongoDB en orden de creación descendente y recupera los datos de las prendas relacionadas mediante una sola consulta a PostgreSQL. La respuesta es paginada y no incluye los subdocumentos de respuestas ni las marcas de utilidad.

---