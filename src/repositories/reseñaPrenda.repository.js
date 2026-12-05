
const ResenaPrenda = require("../models/reseñaPrenda.model");

// Convierte los filtros del servicio al formato de MongoDB
const buildFilter = (filters = {}) => {
  const filter = {};

  if (filters.prendaId !== undefined) {
    filter.prendaId = filters.prendaId;
  }

  if (filters.userId !== undefined) {
    filter.userId = filters.userId;
  }

  if (
    filters.ratingMin !== undefined ||
    filters.ratingMax !== undefined
  ) {
    filter.rating = {};

    if (filters.ratingMin !== undefined) {
      filter.rating.$gte = filters.ratingMin;
    }

    if (filters.ratingMax !== undefined) {
      filter.rating.$lte = filters.ratingMax;
    }
  }

  if (filters.comment) {
    const text = filters.comment.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    filter.comment = {
      $regex: text,
      $options: "i",
    };
  }

  return filter;
};

// Crear una resena
const create = (data) => {
  return ResenaPrenda.create(data);
};

// Obtener una pagina de resenas
const findPage = ({ filter, sort, skip, limit }) => {
  return ResenaPrenda.find(buildFilter(filter))
    .sort({ [sort.field]: sort.direction })
    .skip(skip)
    .limit(limit);
};

// Contar los documentos con los mismos filtros
const count = (filter) => {
  return ResenaPrenda.countDocuments(buildFilter(filter));
};

// Buscar una resena por su ID
const findById = (id) => {
  return ResenaPrenda.findById(id);
};

// Guardar los cambios de una resena
const save = (resena) => {
  return resena.save();
};

// Eliminar una resena por su ID
const deleteById = (id) => {
  return ResenaPrenda.findByIdAndDelete(id);
};

const findByPrendaId = (prendaId) =>
  ReseñaPrenda.find({ prendaId: Number(prendaId) }).sort({ createdAt: -1 });

const statsByPrenda = (prendaId) =>
  ReseñaPrenda.aggregate([
    { $match: { prendaId: Number(prendaId) } }, // Usa String(prendaId) si en tu modelo de Mongoose es String
    {
      $group: {
        _id: "$prendaId",
        totalResenas: { $sum: 1 },
        promedioCalificacion: { $avg: "$calificacion" }, // Ajusta al nombre exacto de tu campo (ej. rating o calificacion)
      },
    },
  ]);

const deleteByPrendaId = (prendaId) =>
  ReseñaPrenda.deleteMany({ prendaId: Number(prendaId) });

module.exports = {
  create,
  findPage,
  count,
  findById,
  save,
  deleteById,
  findByPrendaId,
  statsByPrenda,
  deleteByPrendaId
};
