
const { Prisma } = require("@prisma/client");

// Traducir errores de Prisma
const fromPrisma = (err) => {

  if (err instanceof Prisma.PrismaClientKnownRequestError) {

    if (err.code === "P2002") {
      const campo =
        err.meta?.target ??
        err.meta?.driverAdapterError?.cause?.constraint?.index ??
        "campo unico";

      return {
        status: 409,
        message: `Ya existe un registro con ese valor unico (${campo})`,
      };
    }

    if (err.code === "P2025") {
      return {
        status: 404,
        message: "Registro no encontrado",
      };
    }

    if (err.code === "P2003") {
      return {
        status: 409,
        message: "No se puede eliminar: hay registros relacionados",
      };
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return {
      status: 400,
      message: "Datos con tipo o formato invalido",
    };
  }

  return null;
};

// Traducir errores de Mongoose
const fromMongoose = (err) => {

  if (err.name === "ValidationError") {

    const errors = Object.values(err.errors)
      .map((error) => error.message);

    return {
      status: 400,
      message: errors.join(". "),
    };
  }

  if (err.name === "CastError") {
    return {
      status: 400,
      message: "El valor enviado tiene un formato incorrecto",
    };
  }

  return null;
};

// Middleware general de errores
const errorHandler = (err, req, res, next) => {

  const mapped = fromPrisma(err) ?? fromMongoose(err);

  const status =
    mapped?.status ??
    (err.type === "entity.parse.failed"
      ? 400
      : err.status || 500);

  const body = {
    error:
      status === 500
        ? "Error interno del servidor"
        : mapped?.message ?? err.message,
  };

  if (status === 500) {

    console.error(err);

    if (process.env.NODE_ENV !== "production") {
      body.stack = err.stack;
    }
  }

  res.status(status).json(body);
};

module.exports = errorHandler;
