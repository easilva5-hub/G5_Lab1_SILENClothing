const resenaPrendaService = require("../services/reseñaPrenda.service");

// Crear resena
const createResena = async (req, res, next) => {
  try {
    const doc = await resenaPrendaService.create(
      req.body,
      req.user
    );

    return res.status(201).json(doc);
  } catch (error) {
    next(error);
  }
};

// Obtener todas las resenas
const getResenas = async (req, res, next) => {
  try {
    const list = await resenaPrendaService.findAll(
      req.query
    );

    return res.status(200).json(list);
  } catch (error) {
    next(error);
  }
};

// Obtener una resena por ID
const getResena = async (req, res, next) => {
  try {
    const resena = await resenaPrendaService.getResena(
      req.params.id
    );

    return res.status(200).json(resena);
  } catch (error) {
    next(error);
  }
};

// Actualizar resena
const updateResena = async (req, res, next) => {
  try {
    const resena = await resenaPrendaService.update(
      req.params.id,
      req.body,
      req.user
    );

    return res.status(200).json(resena);
  } catch (error) {
    next(error);
  }
};

// Eliminar resena
const deleteResena = async (req, res, next) => {
  try {
    const resena = await resenaPrendaService.remove(
      req.params.id,
      req.user
    );

    return res.status(200).json(resena);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createResena,
  getResenas,
  getResena,
  updateResena,
  deleteResena,
};
