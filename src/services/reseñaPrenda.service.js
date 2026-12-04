const mongoose = require("mongoose");
const ResenaPrenda = require("../models/reseñaPrenda.model");
const HttpError = require("../utils/httpError");

const UPDATABLE_FIELDS = [
  "prendaId",
  "userId",
  "rating",
  "comment",
  "channel",
  "tags",
  "details",
  "photos",
];

const create = async (data) => {
  return await ResenaPrenda.create(data);
};

const findAll = async ({ prendaId, userId, ratingMin, ratingMax, comment, sort = "-createdAt", page = 1, limit = 10 }) => {
  page = Number(page);
  limit = Number(limit);

  if (!Number.isInteger(page) || page < 1) {
    throw new HttpError(400, "El parámetro page debe ser un entero mayor que 0");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new HttpError(400, "El parámetro limit debe estar entre 1 y 50");
  }

  const sortField = sort.startsWith("-") ? sort.substring(1) : sort;
  const sortOrder = sort.startsWith("-") ? -1 : 1;

  if (!["createdAt", "rating", "prendaId"].includes(sortField)) {
    throw new HttpError(400, "El campo de ordenamiento no es válido");
  }

  const filter = {};

  if (prendaId !== undefined) {
    filter.prendaId = Number(prendaId);
    if (!Number.isInteger(filter.prendaId) || filter.prendaId < 1) {
      throw new HttpError(400, "El parámetro prendaId no es válido");
    }
  }

  if (userId !== undefined) {
    filter.userId = Number(userId);
    if (!Number.isInteger(filter.userId) || filter.userId < 1) {
      throw new HttpError(400, "El parámetro userId no es válido");
    }
  }

  if (ratingMin !== undefined || ratingMax !== undefined) {
    filter.rating = {};

    if (ratingMin !== undefined) {
      filter.rating.$gte = Number(ratingMin);
    }

    if (ratingMax !== undefined) {
      filter.rating.$lte = Number(ratingMax);
    }

    if (
      Object.values(filter.rating).some((value) => !Number.isInteger(value) || value < 1 || value > 5) ||
      (filter.rating.$gte !== undefined && filter.rating.$lte !== undefined && filter.rating.$gte > filter.rating.$lte)
    ) {
      throw new HttpError(400, "El rango de rating no es válido");
    }
  }

  if (comment) {
    filter.comment = { $regex: comment, $options: "i" };
  }

  const [data, total] = await Promise.all([
    ResenaPrenda.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit),
    ResenaPrenda.countDocuments(filter),
  ]);

  return {
    data,
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  };
};

const getById = async (id) => {
  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    throw new HttpError(400, "El ID de la reseña no es válido");
  }

  const resena = await ResenaPrenda.findById(id);

  if (!resena) {
    throw new HttpError(404, "Reseña no encontrada");
  }

  return resena;
};

const update = async (id, data = {}) => {
  const resena = await getById(id);
  let updated = false;

  for (const field of UPDATABLE_FIELDS) {
    if (data[field] !== undefined) {
      resena.set(field, data[field]);
      updated = true;
    }
  }

  if (!updated) {
    throw new HttpError(400, "No hay campos válidos para actualizar");
  }

  return await resena.save();
};

const remove = async (id) => {
  const resena = await getById(id);
  await ResenaPrenda.findByIdAndDelete(id);
  return resena;
};

module.exports = {
  create,
  findAll,
  getById,
  update,
  remove,
};