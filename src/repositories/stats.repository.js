const ResenaPrenda = require("../models/reseñaPrenda.model");

// Resumen general con cuatro agregaciones en un solo viaje a MongoDB
const summaryByPrenda = ({ prendaId, from, to }) => {
  const match = { prendaId };

  if (from || to) {
    match.createdAt = {};

    if (from) {
      match.createdAt.$gte = from;
    }

    if (to) {
      match.createdAt.$lte = to;
    }
  }

  return ResenaPrenda.aggregate([
    { $match: match },

    {
      $facet: {
        // Total, promedio y fecha de la ultima resena
        general: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              average: { $avg: "$rating" },
              lastReviewAt: { $max: "$createdAt" }
            }
          },
          { $addFields: { average: { $round: ["$average", 2] } } }
        ],

        // Distribucion de calificaciones
        distribution: [
          {
            $group: {
              _id: "$rating",
              count: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ],

        // Cantidad de resenas por canal
        byChannel: [
          {
            $group: {
              _id: "$channel",
              count: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ],

        // Las tres etiquetas mas utilizadas
        topTags: [
          { $unwind: "$tags" },

          {
            $group: {
              _id: "$tags",
              count: { $sum: 1 }
            }
          },

          { $sort: { count: -1, _id: 1 } },
          { $limit: 3 }
        ]
      }
    }
  ]);
};

// Estadisticas mensuales de todo el ano
const monthly = ({ year, prendaId }) => {
  const match = {
    createdAt: {
      $gte: new Date(Date.UTC(year, 0, 1)),
      $lt: new Date(Date.UTC(year + 1, 0, 1))
    }
  };

  // El filtro por prenda es opcional
  if (prendaId !== undefined) {
    match.prendaId = prendaId;
  }

  return ResenaPrenda.aggregate([
    { $match: match },

    {
      $group: {
        _id: { $month: "$createdAt" },
        total: { $sum: 1 },
        average: { $avg: "$rating" }
      }
    },

    { $addFields: { average: { $round: ["$average", 2] } } },

    { $sort: { _id: 1 } }
  ]);
};

module.exports = {
  summaryByPrenda,
  monthly
};
