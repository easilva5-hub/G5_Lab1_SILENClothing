const interactionService = require("../services/interaction.service");

// Aquí recibimos el texto y los datos del usuario para agregar una respuesta.
const addReply = async (req, res, next) => {
  try {
    const reply = await interactionService.addReply(
      req.params.id,
      req.body.text,
      req.user
    );

    // Enviamos la respuesta creada junto con su identificador.
    return res.status(201).json(reply);
  } catch (error) {
    next(error);
  }
};

// Esta parte permite eliminar una respuesta si el usuario tiene permiso.
const removeReply = async (req, res, next) => {
  try {
    await interactionService.removeReply(
      req.params.id,
      req.params.replyId,
      req.user
    );

    // Indicamos que se eliminó correctamente y no enviamos contenido.
    return res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Aquí registramos que un usuario considera útil una reseña.
const addHelpful = async (req, res, next) => {
  try {
    const result = await interactionService.addHelpful(
      req.params.id,
      req.user
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// Esta parte permite quitar la marca de útil que el usuario había registrado.
const removeHelpful = async (req, res, next) => {
  try {
    const result = await interactionService.removeHelpful(
      req.params.id,
      req.user
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addReply,
  removeReply,
  addHelpful,
  removeHelpful,
};