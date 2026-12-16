const rankingRepository = require("../repositories/ranking.repository");
const prendaRepository = require("../repositories/prenda.repository");
const HttpError = require("../utils/httpError");

// SERVICIO · Taller U2 · Tarjeta C (Ranking que une MongoDB + PostgreSQL sin N+1).
// No importa prisma ni modelos: toda consulta vive en src/repositories/.

const MAX_LIMIT = 50;
const MAX_CATEGORY = 50;
const HIDDEN_FIELDS = ["replies", "helpfulBy", "helpfulCount"];

// Entero positivo estricto ("12abc", "1.5", "0", "-1" o "" → 400). Si no llega, usa el valor por defecto.
const positiveInt = (value, name, fallback) => {
  if (value === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(String(value))) throw new HttpError(400, `${name} debe ser un entero positivo`);
  const n = Number(value);
  if (!Number.isSafeInteger(n)) throw new HttpError(400, `${name} fuera de rango`);
  return n;
};

const maxLimit = (limit) => {
  if (limit > MAX_LIMIT) throw new HttpError(400, `limit no puede superar ${MAX_LIMIT}`);
  return limit;
};

const parseCategory = (category) => {
  if (category === undefined) return undefined;
  if (typeof category !== "string" || !category.trim() || category.trim().length > MAX_CATEGORY) {
    throw new HttpError(400, "category debe ser un nombre de categoría válido");
  }
  return category.trim();
};

// GET /api/prendas/ranking?minReviews&limit&category → { minReviews, category, data }
const getRanking = async ({ minReviews, limit, category } = {}) => {
  const min = positiveInt(minReviews, "minReviews", 1);
  const lim = maxLimit(positiveInt(limit, "limit", 5));
  const cat = parseCategory(category);

  // Consulta 1 (MongoDB): promedio y total por prenda, ya ordenado
  const ranking = await rankingRepository.rankingByPrenda(min);

  // Consulta 2 (PostgreSQL): todas las prendas del ranking en un solo findMany con IN
  const prendas = ranking.length
    ? await prendaRepository.findManyByIds(ranking.map((r) => r._id), cat)
    : [];
  const prendasMap = new Map(prendas.map((p) => [p.id, p]));

  // Se respeta el orden de MongoDB; el limit se aplica DESPUÉS de descartar prendas inexistentes
  const data = [];
  for (const item of ranking) {
    if (data.length >= lim) break;
    const prenda = prendasMap.get(Number(item._id));
    if (!prenda) {
      if (!cat) {
        // Sin filtro de categoría, que falte la prenda significa reseñas huérfanas (prenda borrada)
        console.warn(`[ranking] Reseñas huérfanas: la prenda ${item._id} no existe en PostgreSQL (${item.total} reseñas)`);
      } else {
        console.warn(`[ranking] Prenda ${item._id} omitida: no existe o no pertenece a la categoría "${cat}"`);
      }
      continue;
    }
    data.push({
      position: data.length + 1,
      prenda,
      average: Number(item.average.toFixed(1)),
      total: item.total,
    });
  }

  return { minReviews: min, category: cat || null, data };
};

// GET /api/users/me/reviews?page&limit → { data, total, page, limit, pages }
// userId llega SOLO del JWT (req.user.id), nunca del body ni del query.
const getMyReviews = async (userId, { page, limit } = {}) => {
  const p = positiveInt(page, "page", 1);
  const l = maxLimit(positiveInt(limit, "limit", 10));

  // Consulta 1 (MongoDB): página de reseñas del usuario + su total
  const { docs, total } = await rankingRepository.findPageByUser(userId, {
    skip: (p - 1) * l,
    limit: l,
  });

  // Consulta 2 (PostgreSQL): todas las prendas de la página en una sola consulta, cruzadas con un Map
  const prendas = docs.length ? await prendaRepository.findManyByIds(docs.map((d) => d.prendaId)) : [];
  const prendasMap = new Map(prendas.map((pr) => [pr.id, pr]));

  const data = docs.map((doc) => {
    const plain = doc.toObject ? doc.toObject() : { ...doc };
    HIDDEN_FIELDS.forEach((field) => delete plain[field]); // defensa extra además de la proyección
    return { ...plain, prenda: prendasMap.get(Number(plain.prendaId)) || null };
  });

  return { data, total, page: p, limit: l, pages: Math.ceil(total / l) };
};

module.exports = { getRanking, getMyReviews };
