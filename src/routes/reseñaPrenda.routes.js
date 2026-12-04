const express = require("express");
const router = express.Router();
const resenaPrendaController = require("../controllers/reseñaPrenda.Controller");

router.post("/", resenaPrendaController.createResena);
router.get("/", resenaPrendaController.getResenas);
router.get("/:id", resenaPrendaController.getResena);
router.patch("/:id", resenaPrendaController.updateResena);
router.delete("/:id", resenaPrendaController.deleteResena);

module.exports = router;