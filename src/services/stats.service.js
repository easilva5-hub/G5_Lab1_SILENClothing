const statsRepository = require("../repositories/stats.repository");
const prendaRepository = require("../repositories/prenda.repository");
const HttpError = require("../utils/httpError");

const MAX_INT = 2147483647;

// Validar identificadores enteros positivos
const parsePositiveInt = (value, name, max = MAX_INT) => {
  if (
    (typeof value !== "string" && typeof value !== "number") ||
    !/^[1-9]\d*$/.test(String(value))
  ) {
    throw new HttpError(
      400,
      `El parametro ${name} debe ser un entero positivo`
    );
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number > max) {
    throw new HttpError(
      400,
      `El parametro ${name} esta fuera de rango`
    );
  }

  return number;
};

// Validar fechas ISO
const parseDate = (value, name, endOfDay = false) => {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
  const dateTime =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i;

  if (
    typeof value !== "string" ||
    (!dateOnly.test(value) && !dateTime.test(value))
  ) {
    throw new HttpError(400, `La fecha ${name} no es valida`);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new HttpError(400, `La fecha ${name} no es valida`);
  }

  // Comprobar que la fecha del calendario realmente existe
  if (dateOnly.test(value)) {
    if (date.toISOString().slice(0, 10) !== value) {
      throw new HttpError(400, `La fecha ${name} no es valida`);
    }

    // Incluir todo el dia cuando se utiliza el parametro to
    if (endOfDay) {
      date.setUTCHours(23, 59, 59, 999);
    }
  }

  return date;
};

// GET /api/prendas/:id/resenas/resumen
const summaryByPrenda = async (id, query = {}) => {
  const prendaId = parsePositiveInt(id, "id");

  const from =
    query.from === undefined
      ? undefined
      : parseDate(query.from, "from");

  const to =
    query.to === undefined
      ? undefined
      : parseDate(query.to, "to", true);

  if (from && to && from > to) {
    throw new HttpError(400, "La fecha from no puede ser posterior a to");
  }

  // Primera consulta: comprobar la existencia de la prenda en PostgreSQL
  const prenda = await prendaRepository.findById(prendaId);

  if (!prenda) {
    throw new HttpError(404, "Prenda no encontrada");
  }

  // Segunda consulta: obtener las estadisticas de MongoDB
  const [stats] = await statsRepository.summaryByPrenda({
    prendaId,
    from,
    to
  });

  const general = stats?.general?.[0] ?? {};

  // Crear un mapa para completar las cinco calificaciones
  const ratingCounts = new Map(
    (stats?.distribution ?? []).map(item => [
      Number(item._id),
      item.count
    ])
  );

  const distribution = [1, 2, 3, 4, 5].map(rating => ({
    rating,
    count: ratingCounts.get(rating) ?? 0
  }));

  return {
    prenda,
    total: general.total ?? 0,
    average: general.average ?? null,
    lastReviewAt: general.lastReviewAt ?? null,
    distribution,

    byChannel: (stats?.byChannel ?? []).map(item => ({
      channel: item._id,
      count: item.count
    })),

    topTags: (stats?.topTags ?? []).map(item => ({
      tag: item._id,
      count: item.count
    }))
  };
};

// GET /api/resenas-prendas/stats/monthly
const monthly = async (query = {}) => {
  // Si no se envia year, utilizar el ano actual
  const year =
    query.year === undefined
      ? new Date().getUTCFullYear()
      : parsePositiveInt(query.year, "year", 2100);

  if (year < 2000 || year > 2100) {
    throw new HttpError(
      400,
      "El ano debe estar entre 2000 y 2100"
    );
  }

  // prendaId es opcional, pero si llega debe ser valido
  const prendaId =
    query.prendaId === undefined
      ? undefined
      : parsePositiveInt(query.prendaId, "prendaId");

  const results = await statsRepository.monthly({
    year,
    prendaId
  });

  // Organizar los resultados por numero de mes
  const monthMap = new Map(
    results.map(item => [Number(item._id), item])
  );

  // Devolver los doce meses, incluso los que no tengan resenas
  const months = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const result = monthMap.get(month);

    return {
      month,
      total: result?.total ?? 0,
      average: result?.average ?? null
    };
  });

  return {
    year,
    months
  };
};

module.exports = {
  summaryByPrenda,
  monthly
};
