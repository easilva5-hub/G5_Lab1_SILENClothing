const prisma = require("../db/prisma");

const findById = (id) =>
  prisma.prenda.findUnique({
    where: { id: Number(id) }, 
  });

// Una sola consulta para múltiples IDs (evita N+1 al listar reseñas y en el ranking · Tarjeta C).
// category (opcional): nombre de categoría, sin distinguir mayúsculas. Se busca en la categoría
// de texto del Lab, en la relación 1:N (categoriaRelacion) y en la N:M de la Tarjeta B (categorias).
const findManyByIds = async (ids, category) => {
  const uniqueIds = [...new Set(ids.map((id) => Number(id)))].filter(Number.isSafeInteger);
  if (uniqueIds.length === 0) return [];
  const name = typeof category === "string" ? category.trim() : "";
  const byName = { equals: name, mode: "insensitive" };
  return prisma.prenda.findMany({
    where: {
      id: { in: uniqueIds },
      ...(name && {
        OR: [
          { categoria: byName },
          { categoriaRelacion: { nombre: byName } },
          { categorias: { some: { nombre: byName } } },
        ],
      }),
    },
    select: {
      id: true,
      nombre: true,
      precio: true,
      stock: true,
      talla: true,
      categoria: true,
      categoriaId: true,
      categoriaRelacion: { select: { id: true, nombre: true } },
      categorias: { select: { id: true, nombre: true } },
    },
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