const express = require("express");
const router = express.Router();
const resenaPrendaController = require("../controllers/reseñaPrenda.Controller");
<<<<<<< HEAD
const statsController = require("../controllers/stats.controller");
=======
const interactionController = require("../controllers/interaction.controller");
>>>>>>> origin/taller/a-erick

const {
  authenticateToken,
} = require("../middlewares/auth");

// Agregar una respuesta a una reseña.
router.post(
  "/:id/replies",
  authenticateToken,
  interactionController.addReply
);

// Eliminar una respuesta de una reseña.
router.delete(
  "/:id/replies/:replyId",
  authenticateToken,
  interactionController.removeReply
);

// Marcar una reseña como útil.
router.put(
  "/:id/helpful",
  authenticateToken,
  interactionController.addHelpful
);

// Quitar la marca de útil de una reseña.
router.delete(
  "/:id/helpful",
  authenticateToken,
  interactionController.removeHelpful
);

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