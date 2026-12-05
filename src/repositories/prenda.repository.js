const prisma = require("../db/prisma");

const findById = (id) =>
  prisma.prenda.findUnique({
    where: { id: Number(id) }, 
  });

// Una sola consulta para múltiples IDs (evita N+1 al listar reseñas)
const findManyByIds = (ids) => {
  const uniqueIds = [...new Set(ids.map((id) => Number(id)))];
  if (uniqueIds.length === 0) return [];
  return prisma.prenda.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, nombre: true, precio: true, talla: true }, // Ajusta a tus campos reales de Prenda
  });
};

const create = (data) => prisma.prenda.create({ data });

const deleteById = (id) =>
  prisma.prenda.delete({
    where: { id: Number(id) },
  });

module.exports = {
  findById,
  findManyByIds,
  create,
  deleteById,
};