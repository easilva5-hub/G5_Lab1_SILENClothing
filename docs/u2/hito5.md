# Hito 5 · Capas con repositorio

**Grupo:** 5  **Emprendimiento:** SILEN Clothing  **Coleccion:** resenas_prendas

## 1. Capas de su recurso

| Capa (2.3.1) | Archivo | Qué hace | Qué NO hace |
|---|---|---|---|
| Presentacion | `src/routes/reseñaPrenda.routes.js` y `src/controllers/reseñaPrenda.Controller.js` | Define los endpoints REST, recibe las peticiones HTTP, obtiene los parametros y responde al cliente. Utiliza el middleware JWT para proteger las operaciones de escritura. | No ejecuta consultas a MongoDB, no valida reglas del negocio ni importa modelos. |
| Negocio | `src/services/reseñaPrenda.service.js` | Implementa las reglas de las reseñas: validacion de identificadores, existencia, permisos del propietario, rol ADMIN, lista blanca, filtros, orden permitido y limites de paginacion. | No importa modelos de Mongoose ni ejecuta consultas directamente a las bases de datos. |
| Persistencia | `src/repositories/reseñaPrenda.repository.js` | Centraliza las operaciones de Mongoose para crear, buscar, contar, actualizar y eliminar reseñas. Tambien transforma los filtros neutrales del servicio al formato de consultas de MongoDB. | No responde peticiones HTTP ni decide reglas de autorizacion o negocio. |
| Datos | `src/models/reseñaPrenda.model.js`, `src/db/mongo.js` y MongoDB | Define el esquema de las reseñas, validaciones, campos, virtuales e indice compuesto. La conexion se realiza mediante el modulo de MongoDB y los documentos se almacenan en `resenas_prendas`. | No contiene controladores, rutas ni reglas de negocio de la API. |

### Funcionamiento de las capas

El cliente realiza una peticion a la API REST. La ruta dirige la solicitud al controlador, que obtiene los datos HTTP y llama al servicio correspondiente.

El servicio valida los datos, comprueba los permisos y aplica las reglas del negocio. Despues solicita al repositorio la operacion de persistencia correspondiente.

Finalmente, el repositorio ejecuta la consulta mediante el modelo de Mongoose y obtiene los resultados de MongoDB.

## 2. Funciones del repositorio

| Funcion | Llamada a Mongoose | La usa el servicio en... |
|---|---|---|
| `create(data)` | `ResenaPrenda.create(data)` | `create()` |
| `findPage()` | `ResenaPrenda.find().sort().skip().limit()` | `findAll()` |
| `count(filter)` | `ResenaPrenda.countDocuments(filter)` | `findAll()` |
| `findById(id)` | `ResenaPrenda.findById(id)` | `getById()` |
| `save(resena)` | `resena.save()` | `update()` |
| `deleteById(id)` | `ResenaPrenda.findByIdAndDelete(id)` | `remove()` |

### Descripcion de las operaciones

- **create:** registra una nueva reseña en la coleccion resenas_prendas.
- **findPage:** obtiene los documentos que cumplen los filtros, aplica el ordenamiento y devuelve solamente los resultados de la pagina solicitada.
- **count:** cuenta los documentos que cumplen exactamente los mismos filtros de la consulta principal.
- **findById:** busca una reseña mediante su identificador de MongoDB.
- **save:** guarda los cambios realizados en un documento existente.
- **deleteById:** elimina una reseña de la coleccion.

Todas las operaciones de Mongoose se encuentran centralizadas en `src/repositories/reseñaPrenda.repository.js`. El servicio utiliza exclusivamente las funciones exportadas por este repositorio.

## 3. Una ventaja de las capas (2.3.2), con su codigo

### Ventaja seleccionada: Mantenimiento

La separacion por capas facilita el mantenimiento del proyecto porque cada archivo tiene una responsabilidad definida.

En nuestro proyecto, las operaciones relacionadas con la coleccion resenas_prendas se concentran en `src/repositories/reseñaPrenda.repository.js`.

Por ejemplo, si en el futuro se decide cambiar MongoDB por otra tecnologia de persistencia, se puede reemplazar la implementacion del repositorio y adaptar la capa de datos para utilizar la nueva base.

Los archivos de rutas y controladores pueden mantenerse sin cambios porque siguen utilizando los mismos endpoints y las mismas llamadas HTTP.

El servicio tambien puede conservar las reglas de negocio, como los permisos, la validacion de datos, los filtros y la paginacion, siempre que el nuevo repositorio mantenga las mismas funciones y contratos.

Un ejemplo es el controlador `src/controllers/reseñaPrenda.Controller.js`, que utiliza:

```javascript
const list = await resenaPrendaService.findAll(
  req.query
);
```

El controlador no necesita conocer si la informacion se obtiene desde MongoDB o desde otra base de datos.

De esta manera, la arquitectura por capas facilita las modificaciones, reduce la dependencia entre archivos y permite mantener el proyecto de SILEN Clothing de una forma mas organizada.
