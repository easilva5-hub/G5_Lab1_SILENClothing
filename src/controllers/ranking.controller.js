const rankingService = require("../services/ranking.service");

// CONTROLADOR · Taller U2 · Tarjeta C (Ranking). Lee req, llama al servicio y responde; errores → errorHandler.

// GET /api/prendas/ranking (también /api/products/ranking) → 200 (público)
const getRanking = async (req, res, next) => {
  try {
    const { minReviews, limit, category } = req.query;
    res.status(200).json(await rankingService.getRanking({ minReviews, limit, category }));
  } catch (err) {
    next(err);
  }
};

// GET /api/users/me/reviews → 200 (requiere token). El usuario sale del JWT, no del query.
const getMyReviews = async (req, res, next) => {
  try {
    const { page, limit } = req.query;
    res.status(200).json(await rankingService.getMyReviews(req.user.id, { page, limit }));
  } catch (err) {
    next(err);
  }
};

module.exports = { getRanking, getMyReviews };
