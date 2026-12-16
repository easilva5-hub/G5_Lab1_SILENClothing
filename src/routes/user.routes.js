const { Router } = require("express");
const rankingController = require("../controllers/ranking.controller");
const { authenticateToken } = require("../middlewares/auth");

// Taller U2 · Tarjeta C: recursos del usuario autenticado
const router = Router();

router.get("/me/reviews", authenticateToken, rankingController.getMyReviews);

module.exports = router;
