const { Router } = require("express");
const router = Router();
const reviewRoutes = require("./review.routes");
const reseñaPrendaRoutes = require("./reseñaPrenda.routes");

router.use("/prendas", require("./prenda.routes"));
router.use("/products", require("./product.routes"));
router.use("/categories", require("./category.routes"));
router.use("/auth", require("./auth.routes"));
router.use("/orders", require("./order.routes"));
router.use("/admin", require("./admin.routes"));
router.use("/users", require("./user.routes")); // Taller U2 · Tarjeta C: GET /api/users/me/reviews
router.use("/resenas-prendas", reseñaPrendaRoutes); 


// Tarjeta A: Reseñas
router.use("/reviews", reviewRoutes); // DELETE /api/reviews/:id
router.use("/products/:id/reviews", reviewRoutes.byPrenda); // POST/GET /api/products/:id/reviews (contrato)

module.exports = router;