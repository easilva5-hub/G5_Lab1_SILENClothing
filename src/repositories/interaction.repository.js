
const mongoose = require("mongoose");
const ResenaPrenda = require("../models/reseñaPrenda.model");

// Buscar una reseña por su ID.
const findById = (id) => ResenaPrenda.findById(id);

// Agregar una respuesta mediante $push.
const addReply = async (id, data) => {
  const replyId = new mongoose.Types.ObjectId();

  const updated = await ResenaPrenda.findByIdAndUpdate(
    id,
    {
      $push: {
        replies: {
          ...data,
          _id: replyId,
        },
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!updated) return null;

  return updated.replies.id(replyId);
};

// Eliminar una respuesta mediante $pull.
const removeReply = (id, replyId) =>
  ResenaPrenda.findOneAndUpdate(
    {
      _id: id,
      "replies._id": replyId,
    },
    {
      $pull: {
        replies: { _id: replyId },
      },
    },
    {
      new: true,
    }
  );

// Marcar una reseña como útil mediante $addToSet.
const addHelpful = (id, userId) =>
  ResenaPrenda.findByIdAndUpdate(
    id,
    {
      $addToSet: {
        helpfulBy: userId,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

// Quitar la marca de útil mediante $pull.
const removeHelpful = (id, userId) =>
  ResenaPrenda.findByIdAndUpdate(
    id,
    {
      $pull: {
        helpfulBy: userId,
      },
    },
    {
      new: true,
    }
  );

module.exports = {
  findById,
  addReply,
  removeReply,
  addHelpful,
  removeHelpful,
};
