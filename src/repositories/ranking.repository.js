const ResenaPrenda = require("../models/reseñaPrenda.model");

// REPOSITORIO · Taller U2 · Tarjeta C (Ranking). Única capa que toca el modelo de MongoDB.

// Campos embebidos que NUNCA se devuelven en "mis reseñas" (respuestas y votos útiles)
const EXCLUDED_FIELDS = "-replies -helpfulBy -helpfulCount";

// Ranking de prendas por calificación promedio (1 sola consulta: aggregate).
// No se aplica $limit aquí: el límite se aplica en el servicio DESPUÉS de cruzar con PostgreSQL.
const rankingByPrenda = (minReviews) =>
  ResenaPrenda.aggregate([
    {
      $group: {
        _id: "$prendaId",
        average: { $avg: "$rating" },
        total: { $sum: 1 },
      },
    },
    { $match: { total: { $gte: minReviews } } },
    { $sort: { average: -1, total: -1, _id: 1 } }, // _id: 1 = desempate determinista
  ]);

// Reseñas de un usuario, paginadas y de la más reciente a la más antigua, + total del usuario
const findPageByUser = async (userId, { skip, limit }) => {
  const filter = { userId: Number(userId) };
  const [docs, total] = await Promise.all([
    ResenaPrenda.find(filter)
      .select(EXCLUDED_FIELDS)
      .sort({ createdAt: -1, _id: -1 }) // _id desempata reseñas creadas en el mismo instante
      .skip(skip)
      .limit(limit),
    ResenaPrenda.countDocuments(filter),
  ]);
  return { docs, total };
};

module.exports = { rankingByPrenda, findPageByUser };
