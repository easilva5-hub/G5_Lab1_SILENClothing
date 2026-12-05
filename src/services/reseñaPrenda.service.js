const resenaRepository = require("../repositories/reseñaPrenda.repository");
const prendaRepository = require("../repositories/prenda.repository");
const HttpError = require("../utils/httpError");

const CREATE_FIELDS = [
  "prendaId",
  "rating",
  "comment",
  "channel",
  "tags",
  "details",
  "photos",
];

const UPDATABLE_FIELDS = [
  "rating",
  "comment",
  "channel",
  "tags",
  "details",
  "photos",
];

// Verificar que los datos recibidos sean un objeto
const isPlainObject = (data) => {
  return data !== null && typeof data === "object" && !Array.isArray(data);
};

// Verificar que exista un usuario autenticado
const checkUser = (user) => {
  if (
    !user ||
    !Number.isInteger(user.id) ||
    !["USER", "ADMIN"].includes(user.role)
  ) {
    throw new HttpError(401, "Debe iniciar sesion");
  }
};

// Verificar si el usuario puede modificar la resena
const checkOwner = (resena, user) => {
  checkUser(user);

  if (resena.userId !== user.id && user.role !== "ADMIN") {
    throw new HttpError(403, "No tienes permiso para modificar esta resena");
  }
};

// Validar identificadores de MongoDB (ObjectId de 24 caracteres hex)
const validateId = (id) => {
  if (!/^[0-9a-fA-F]{24}$/.test(String(id))) {
    throw new HttpError(400, "El ID de la resena no es valido");
  }
};

// Validar identificador entero positivo de PostgreSQL
const validatePostgresId = (id, name = "prendaId") => {
  const parsed = Number(id);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new HttpError(400, `El parametro ${name} no es valido`);
  }
  return parsed;
};

// Buscar una resena por ID
const getById = async (id) => {
  validateId(id);

  const resena = await resenaRepository.findById(id);

  if (!resena) {
    throw new HttpError(404, "Resena no encontrada");
  }

  return resena;
};

// HITO 6: Crear una resena validando primero la prenda en PostgreSQL y tomando userId del JWT
const create = async (data, user) => {
  checkUser(user);

  if (!isPlainObject(data)) {
    throw new HttpError(400, "El cuerpo debe ser un objeto JSON");
  }

  const invalidFields = Object.keys(data).filter(
    (field) => !CREATE_FIELDS.includes(field) && field !== "userId"
  );

  if (invalidFields.length > 0) {
    throw new HttpError(400, "Existen campos no permitidos");
  }

  if (data.prendaId === undefined) {
    throw new HttpError(400, "El campo prendaId es obligatorio");
  }

  const prendaId = validatePostgresId(data.prendaId, "prendaId");

  // 1. Validar en PostgreSQL antes de escribir en MongoDB (404 si no existe)
  const prenda = await prendaRepository.findById(prendaId);
  if (!prenda) {
    throw new HttpError(404, "La prenda especificada no existe");
  }

  const newData = {};

  for (const field of CREATE_FIELDS) {
    if (data[field] !== undefined) {
      newData[field] = data[field];
    }
  }

  newData.prendaId = prenda.id;
  // El usuario sale siempre del token JWT, nunca del body
  newData.userId = user.id;

  // 2. Escribir en MongoDB al final
  return await resenaRepository.create(newData);
};

// HITO 4, 5 y 6: Listar resenas con filtros, paginacion y datos de PostgreSQL sin N+1
const findAll = async (query = {}) => {
  const toInteger = (value, name, min, max) => {
    if (
      (typeof value !== "string" && typeof value !== "number") ||
      String(value).trim() === ""
    ) {
      throw new HttpError(400, `El parametro ${name} no es valido`);
    }

    const number = Number(value);

    if (!Number.isInteger(number) || number < min || number > max) {
      throw new HttpError(400, `El parametro ${name} no es valido`);
    }

    return number;
  };

  const page =
    query.page === undefined
      ? 1
      : toInteger(query.page, "page", 1, Number.MAX_SAFE_INTEGER);

  const limit =
    query.limit === undefined ? 10 : toInteger(query.limit, "limit", 1, 50);

  const sort = query.sort === undefined ? "-createdAt" : query.sort;

  if (typeof sort !== "string") {
    throw new HttpError(400, "El ordenamiento no es valido");
  }

  const sortField = sort.startsWith("-") ? sort.substring(1) : sort;
  const sortDirection = sort.startsWith("-") ? -1 : 1;

  const allowedSort = ["createdAt", "rating", "prendaId"];

  if (!allowedSort.includes(sortField)) {
    throw new HttpError(400, "El campo de ordenamiento no es valido");
  }

  // Construir filtros
  const filter = {};

  if (query.prendaId !== undefined) {
    filter.prendaId = toInteger(
      query.prendaId,
      "prendaId",
      1,
      Number.MAX_SAFE_INTEGER
    );
  }

  if (query.userId !== undefined) {
    filter.userId = toInteger(
      query.userId,
      "userId",
      1,
      Number.MAX_SAFE_INTEGER
    );
  }

  if (query.ratingMin !== undefined || query.ratingMax !== undefined) {
    if (query.ratingMin !== undefined) {
      filter.ratingMin = toInteger(query.ratingMin, "ratingMin", 1, 5);
    }

    if (query.ratingMax !== undefined) {
      filter.ratingMax = toInteger(query.ratingMax, "ratingMax", 1, 5);
    }

    if (
      filter.ratingMin !== undefined &&
      filter.ratingMax !== undefined &&
      filter.ratingMin > filter.ratingMax
    ) {
      throw new HttpError(400, "El rango de rating no es valido");
    }
  }

  if (query.comment !== undefined) {
    if (typeof query.comment !== "string") {
      throw new HttpError(400, "El comentario de busqueda no es valido");
    }

    filter.comment = query.comment.trim();
  }

  const [resenas, total] = await Promise.all([
    resenaRepository.findPage({
      filter,
      sort: {
        field: sortField,
        direction: sortDirection,
      },
      skip: (page - 1) * limit,
      limit,
    }),
    resenaRepository.count(filter),
  ]);

  // HITO 6: Unir datos de PostgreSQL en 1 sola consulta con IN (evita problema N+1)
  const prendaIds = resenas.map((r) => r.prendaId);
  const prendas = await prendaRepository.findManyByIds(prendaIds);
  const prendasMap = new Map(prendas.map((p) => [p.id, p]));

  const data = resenas.map((r) => {
    const plain = r.toObject ? r.toObject() : r;
    return {
      ...plain,
      prenda: prendasMap.get(r.prendaId) || null,
    };
  });

  return {
    data,
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  };
};

// Obtener una resena por ID
const getResena = async (id) => {
  return await getById(id);
};

// HITO 6: Endpoint combinado GET /api/prendas/:id/resenas (PostgreSQL + aggregate + documentos)
const getResenasByPrenda = async (prendaId) => {
  const validPrendaId = validatePostgresId(prendaId, "id");

  const prenda = await prendaRepository.findById(validPrendaId);
  if (!prenda) {
    throw new HttpError(404, "Prenda no encontrada");
  }

  const [stats, resenas] = await Promise.all([
    resenaRepository.statsByPrenda(prenda.id),
    resenaRepository.findPage({
      filter: { prendaId: prenda.id },
      sort: { field: "createdAt", direction: -1 },
      skip: 0,
      limit: 50,
    }),
  ]);

  const resumen = stats[0]
    ? {
        totalResenas: stats[0].totalResenas,
        promedioCalificacion: Number(stats[0].promedioCalificacion.toFixed(2)),
      }
    : { totalResenas: 0, promedioCalificacion: 0 };

  return {
    prenda,
    resumen,
    resenas,
  };
};

// Actualizar una resena
const update = async (id, data, user) => {
  const resena = await getById(id);

  // Comprobar permisos
  checkOwner(resena, user);

  if (!isPlainObject(data)) {
    throw new HttpError(400, "El cuerpo debe ser un objeto JSON");
  }

  // No se permite cambiar el propietario
  if (data.userId !== undefined) {
    throw new HttpError(403, "No puedes modificar el autor de la resena");
  }

  const invalidFields = Object.keys(data).filter(
    (field) => !UPDATABLE_FIELDS.includes(field)
  );

  if (invalidFields.length > 0) {
    throw new HttpError(400, "Existen campos no permitidos");
  }

  let updated = false;

  for (const field of UPDATABLE_FIELDS) {
    if (data[field] !== undefined) {
      resena.set(field, data[field]);
      updated = true;
    }
  }

  if (!updated) {
    throw new HttpError(400, "No hay campos validos para actualizar");
  }

  return await resenaRepository.save(resena);
};

// Eliminar una resena
const remove = async (id, user) => {
  const resena = await getById(id);

  // Comprobar permisos
  checkOwner(resena, user);

  await resenaRepository.deleteById(id);

  return resena;
};

module.exports = {
  create,
  findAll,
  getResena,
  getResenasByPrenda,
  update,
  remove,
};