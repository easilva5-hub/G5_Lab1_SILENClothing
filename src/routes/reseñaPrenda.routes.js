const express = require("express");
const router = express.Router();
const resenaPrendaController = require("../controllers/reseñaPrenda.Controller");
const statsController = require("../controllers/stats.controller");

const {
  authenticateToken,
} = require("../middlewares/auth");

// Crear resena (requiere autenticacion)
router.post(
  "/",
  authenticateToken,
  resenaPrendaController.createResena
);

// Listar resenas (publico)
router.get(
  "/",
  resenaPrendaController.getResenas
);

// Tarjeta B: estadisticas mensuales
// Esta ruta debe estar antes de /:id
router.get(
  "/stats/monthly",
  statsController.monthly
);

// Obtener resena por ID (publico)
router.get(
  "/:id",
  resenaPrendaController.getResena
);

// Actualizar resena (requiere autenticacion)
router.patch(
  "/:id",
  authenticateToken,
  resenaPrendaController.updateResena
);

// Eliminar resena (requiere autenticacion)
router.delete(
  "/:id",
  authenticateToken,
  resenaPrendaController.deleteResena
);

module.exports = router;