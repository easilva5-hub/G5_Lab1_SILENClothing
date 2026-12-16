// SEED DE DEMO · Taller U2 · Tarjeta C (ranking y "mis reseñas").
// Uso: node prisma/seed-taller-c.js   (requiere PostgreSQL y MongoDB encendidos)
//
// No borra nada y se puede ejecutar varias veces sin duplicar:
//  - PostgreSQL: cada registro se busca por su campo único y solo se crea si falta.
//  - MongoDB: cada reseña tiene un _id fijo y se guarda con upsert.
// Si ejecutas el seed principal (npm run db:seed), vuelve a ejecutar este después.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const prisma = require("../src/db/prisma");
const connectMongo = require("../src/db/mongo");
const ResenaPrenda = require("../src/models/reseñaPrenda.model");

const PRENDA_INEXISTENTE = 999999;

// "cliente" es el usuario del {{userToken}} de la colección Postman
const USERS = {
  cliente: { email: "cliente@silen.com", name: "Cliente SILEN", password: "Cliente123*" },
  ana: { email: "ana.demo@silen.com", name: "Ana Demo", password: "Demo12345*" },
  luis: { email: "luis.demo@silen.com", name: "Luis Demo", password: "Demo12345*" },
  sofia: { email: "sofia.demo@silen.com", name: "Sofia Demo", password: "Demo12345*" },
};

const PRENDAS = {
  boxy: { nombre: "Camiseta Boxy Grafito", precio: 27.5, stock: 18, talla: "M", categoria: "Camisetas" },
  mangaLarga: { nombre: "Camiseta Manga Larga Arena", precio: 29.9, stock: 14, talla: "L", categoria: "Camisetas" },
  tieDye: { nombre: "Camiseta Tie Dye Azul", precio: 24, stock: 10, talla: "S", categoria: "Camisetas" },
  jogger: { nombre: "Jogger Urbano Negro", precio: 36, stock: 16, talla: "M", categoria: "Pantalones" },
  jean: { nombre: "Jean Recto Indigo", precio: 42, stock: 9, talla: "L", categoria: "Pantalones" },
  short: { nombre: "Short Cargo Oliva", precio: 22, stock: 20, talla: "M", categoria: "Pantalones" }, // sin reseñas
};

// [prenda, usuario, rating, fecha UTC, canal, comentario]. El orden define el _id: agregar solo al final.
const RESENAS = [
  // Promedio 4.7 con 3 reseñas
  ["boxy", "cliente", 5, "2026-10-10T15:00:00Z", "web", "Excelente corte y la tela no se deforma."],
  ["boxy", "ana", 5, "2026-10-22T18:30:00Z", "tienda", "Muy cómoda, la uso casi todos los días."],
  ["boxy", "luis", 4, "2026-11-03T13:10:00Z", "web", "Buena calidad, aunque talla un poco grande."],
  // Promedio 4.0 con 4 reseñas (gana el desempate frente al jogger)
  ["mangaLarga", "cliente", 4, "2026-11-12T16:45:00Z", "web", "Abriga bien y el color combina con todo."],
  ["mangaLarga", "ana", 5, "2026-11-15T20:00:00Z", "redes_sociales", "Me encantó el color, quedó perfecta."],
  ["mangaLarga", "luis", 4, "2026-11-20T14:20:00Z", "web", "Cumple con lo que promete la descripción."],
  ["mangaLarga", "sofia", 3, "2026-11-28T17:05:00Z", "tienda", "Está bien, pero las mangas son largas."],
  // Promedio 4.0 con 2 reseñas
  ["jogger", "ana", 4, "2026-11-25T12:00:00Z", "web", "Cómodo para salir y para entrenar."],
  ["jogger", "sofia", 4, "2026-12-02T19:15:00Z", "web", "Buen ajuste en el tobillo y bolsillos amplios."],
  // Promedio 3.3 con 3 reseñas
  ["jean", "cliente", 3, "2026-12-08T15:30:00Z", "tienda", "El diseño es bueno, la tela es algo rígida."],
  ["jean", "luis", 4, "2026-12-09T13:40:00Z", "web", "Buen jean, mejora después de un par de lavadas."],
  ["jean", "sofia", 3, "2026-12-11T21:00:00Z", "web", "Esperaba un tono un poco más oscuro."],
  // Una sola reseña: desaparece con minReviews=2
  ["tieDye", "sofia", 5, "2026-12-12T16:00:00Z", "redes_sociales", "Cada prenda es única, me fascinó."],
  // Huérfana: su prenda no existe en PostgreSQL y el ranking la omite con console.warn
  [null, "luis", 5, "2026-12-13T16:00:00Z", "web", "Reseña de una prenda que ya no existe."],
];

// _id fijo por posición: permite repetir el seed sin duplicar
const reviewId = (index) => new mongoose.Types.ObjectId(`c0de${String(index + 1).padStart(20, "0")}`);

async function seedPostgres() {
  const userIds = {};
  for (const [key, { email, name, password }] of Object.entries(USERS)) {
    const user =
      (await prisma.user.findUnique({ where: { email } })) ||
      (await prisma.user.create({
        data: {
          email,
          name,
          password: await bcrypt.hash(password, 10),
          customer: { create: { email, fullName: name } },
        },
      }));
    userIds[key] = user.id;
  }

  const categoriaIds = {};
  for (const nombre of new Set(Object.values(PRENDAS).map((p) => p.categoria))) {
    const categoria =
      (await prisma.categoria.findUnique({ where: { nombre } })) ||
      (await prisma.categoria.create({ data: { nombre } }));
    categoriaIds[nombre] = categoria.id;
  }

  const prendaIds = {};
  for (const [key, data] of Object.entries(PRENDAS)) {
    const categoriaId = categoriaIds[data.categoria];
    const prenda =
      (await prisma.prenda.findUnique({ where: { nombre: data.nombre } })) ||
      (await prisma.prenda.create({
        data: {
          ...data,
          categoriaRelacion: { connect: { id: categoriaId } },
          categorias: { connect: [{ id: categoriaId }] },
        },
      }));
    prendaIds[key] = prenda.id;
  }

  return { userIds, prendaIds };
}

async function seedMongo({ userIds, prendaIds }) {
  const operations = [];
  for (const [index, [prenda, user, rating, date, channel, comment]] of RESENAS.entries()) {
    const fields = {
      prendaId: prenda ? prendaIds[prenda] : PRENDA_INEXISTENTE,
      userId: userIds[user],
      rating,
      comment,
      channel,
      createdAt: new Date(date),
      updatedAt: new Date(date),
    };
    await new ResenaPrenda(fields).validate(); // mismas reglas que la API
    operations.push({
      updateOne: {
        filter: { _id: reviewId(index) },
        // Las respuestas y los votos hechos durante la demo se conservan al repetir el seed
        update: { $set: fields, $setOnInsert: { tags: [], photos: [], replies: [], helpfulBy: [] } },
        upsert: true,
      },
    });
  }
  // timestamps: false para conservar las fechas de la demo
  return ResenaPrenda.bulkWrite(operations, { timestamps: false });
}

async function main() {
  await connectMongo(); // si MongoDB está apagado, falla antes de escribir en PostgreSQL
  const ids = await seedPostgres();
  const result = await seedMongo(ids);

  console.log("Prendas de demo:");
  console.table(Object.entries(PRENDAS).map(([key, p]) => ({ id: ids.prendaIds[key], nombre: p.nombre, categoria: p.categoria })));
  console.log(`Reseñas de demo: ${RESENAS.length} (${result.upsertedCount} nuevas, ${result.matchedCount} ya existían)`);
}

main()
  .catch((e) => {
    console.error("No se pudo completar el seed:", e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
    await prisma.$disconnect();
  });
