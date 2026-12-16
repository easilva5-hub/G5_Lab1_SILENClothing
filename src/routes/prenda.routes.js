const { Router } = require("express");
const c = require("../controllers/prenda.controller");
const { authenticateToken, requireRole } = require("../middlewares/auth");
const reviewRoutes = require("./review.routes");
<<<<<<< HEAD
const ranking = require("../controllers/ranking.controller");
=======
const statsController = require("../controllers/stats.controller");
>>>>>>> origin/taller/b_Daniel

const router = Router();
const admin = [authenticateToken, requireRole("ADMIN")];

router.get("/", c.list);
<<<<<<< HEAD
// Taller U2 · Tarjeta C: /ranking ANTES de /:id, para no tomar "ranking" como id
router.get("/ranking", ranking.getRanking);
=======

// Tarjeta B: resumen estadistico de resenas
router.get("/:id/resenas/resumen", statsController.summaryByPrenda);

>>>>>>> origin/taller/b_Daniel
router.get("/:id", c.getById);

// Tarjeta A: GET/POST /api/prendas/:id/reviews
router.use("/:id/reviews", reviewRoutes.byPrenda); 

router.post("/", admin, c.create);
router.post("/lote", admin, c.createMany);
router.put("/:id", admin, c.update);
router.delete("/:id", admin, c.remove);

module.exports = router;