const userRepository = require("../repositories/user.repository");
const interactionRepository = require("../repositories/interaction.repository");
const HttpError = require("../utils/httpError");

// Comprobar que el ID tenga el formato de un ObjectId de MongoDB.
const validateId = (id, field = "ID de reseña") => {
  if (!/^[0-9a-fA-F]{24}$/.test(String(id))) {
    throw new HttpError(400, `${field} no válido`);
  }
};

// Comprobar que el usuario esté autenticado y tenga un rol válido.
const validateUser = (user) => {
  if (
    !user ||
    !Number.isInteger(Number(user.id)) ||
    Number(user.id) <= 0 ||
    !["USER", "ADMIN"].includes(user.role)
  ) {
    throw new HttpError(401, "Usuario no autenticado");
  }

  return {
    id: Number(user.id),
    role: user.role,
  };
};

// Agregar una respuesta a una reseña.
const addReply = async (id, text, user) => {
  validateId(id);
  const currentUser = validateUser(user);

  if (typeof text !== "string") {
    throw new HttpError(400, "El texto de la respuesta no es válido");
  }

  const cleanText = text.trim();

  if (cleanText.length < 3 || cleanText.length > 300) {
    throw new HttpError(
      400,
      "La respuesta debe tener entre 3 y 300 caracteres"
    );
  }

  const review = await interactionRepository.findById(id);

  if (!review) {
    throw new HttpError(404, "Reseña no encontrada");
  }

  // Obtener el nombre del autor desde PostgreSQL.
  const dbUser = await userRepository.findById(currentUser.id);

  if (!dbUser) {
    throw new HttpError(404, "Usuario no encontrado");
  }

  // Guardar la respuesta en MongoDB.
  const reply = await interactionRepository.addReply(id, {
    userId: currentUser.id,
    author: dbUser.name,
    text: cleanText,
  });

  if (!reply) {
    throw new HttpError(404, "Reseña no encontrada");
  }

  return reply;
};

// Eliminar una respuesta si pertenece al usuario o si es administrador.
const removeReply = async (id, replyId, user) => {
  validateId(id);
  validateId(replyId, "ID de respuesta");

  const currentUser = validateUser(user);

  const review = await interactionRepository.findById(id);

  if (!review) {
    throw new HttpError(404, "Reseña no encontrada");
  }

  const reply = review.replies.id(replyId);

  if (!reply) {
    throw new HttpError(404, "Respuesta no encontrada");
  }

  if (
    Number(reply.userId) !== currentUser.id &&
    currentUser.role !== "ADMIN"
  ) {
    throw new HttpError(403, "No tienes permiso para eliminar esta respuesta");
  }

  const updated = await interactionRepository.removeReply(id, replyId);

  if (!updated) {
    throw new HttpError(404, "Respuesta no encontrada");
  }
};

// Marcar una reseña como útil.
const addHelpful = async (id, user) => {
  validateId(id);
  const currentUser = validateUser(user);

  const review = await interactionRepository.findById(id);

  if (!review) {
    throw new HttpError(404, "Reseña no encontrada");
  }

  if (Number(review.userId) === currentUser.id) {
    throw new HttpError(403, "No puedes marcar tu propia reseña como útil");
  }

  const updated = await interactionRepository.addHelpful(
    id,
    currentUser.id
  );

  if (!updated) {
    throw new HttpError(404, "Reseña no encontrada");
  }

  const helpfulBy = updated.helpfulBy || [];

  return {
    resenaId: updated._id,
    helpfulCount: helpfulBy.length,
    markedByMe: helpfulBy.includes(currentUser.id),
  };
};

// Quitar la marca de útil de una reseña.
const removeHelpful = async (id, user) => {
  validateId(id);
  const currentUser = validateUser(user);

  const updated = await interactionRepository.removeHelpful(
    id,
    currentUser.id
  );

  if (!updated) {
    throw new HttpError(404, "Reseña no encontrada");
  }

  const helpfulBy = updated.helpfulBy || [];

  return {
    resenaId: updated._id,
    helpfulCount: helpfulBy.length,
    markedByMe: helpfulBy.includes(currentUser.id),
  };
};

module.exports = {
  addReply,
  removeReply,
  addHelpful,
  removeHelpful,
};