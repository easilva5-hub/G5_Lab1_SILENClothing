const statsService = require("../services/stats.service");

// GET /api/prendas/:id/resenas/resumen
const summaryByPrenda = async (req, res, next) => {
  try {
    const result = await statsService.summaryByPrenda(
      req.params.id,
      req.query
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// GET /api/resenas-prendas/stats/monthly
const monthly = async (req, res, next) => {
  try {
    const result = await statsService.monthly(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  summaryByPrenda,
  monthly
};
