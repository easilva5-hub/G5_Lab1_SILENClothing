const prisma = require("../db/prisma");

// Buscar el usuario en PostgreSQL y obtener únicamente su ID y nombre.
const findById = (id) =>
  prisma.user.findUnique({
    where: { id: Number(id) },
    select: {
      id: true,
      name: true,
    },
  });

module.exports = {
  findById,
};
