import { randomUUID } from "node:crypto";
import { Router } from "express";
import { equipos, personajes } from "../data.js";
import { autenticar } from "../middleware/autenticar.js";
import type { ClasePersonaje, Personaje } from "../types.js";

const router = Router();

const atributosPorClase: Record<
  ClasePersonaje,
  {
    vidaMaxima: number;
    ataque: number;
    defensa: number;
    velocidad: number;
  }
> = {
  guerrero: {
    vidaMaxima: 120,
    ataque: 15,
    defensa: 12,
    velocidad: 6,
  },
  mago: {
    vidaMaxima: 90,
    ataque: 20,
    defensa: 6,
    velocidad: 10,
  },
  arquero: {
    vidaMaxima: 100,
    ataque: 16,
    defensa: 8,
    velocidad: 12,
  },
};

router.get("/", autenticar, (_req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const personajesDelJugador = personajes.filter(
    (personaje) => personaje.jugadorId === jugadorId,
  );

  res.json(personajesDelJugador);
});

router.get("/:id", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const personaje = personajes.find(
    (elemento) =>
      elemento.id === req.params.id && elemento.jugadorId === jugadorId,
  );

  if (!personaje) {
    return res.status(404).json({ error: "Personaje no encontrado." });
  }

  res.json(personaje);
});

router.post("/", autenticar, (req, res) => {
  const cuerpo = req.body as Record<string, unknown>;
  const nombre = cuerpo.nombre;
  const clase = cuerpo.clase;

  if (typeof nombre !== "string" || typeof clase !== "string") {
    return res.status(400).json({
      error: "Envía nombre y clase como texto.",
    });
  }

  const nombreLimpio = nombre.trim();

  if (
    nombreLimpio.length < 2 ||
    !Object.hasOwn(atributosPorClase, clase)
  ) {
    return res.status(400).json({
      error: "Usa un nombre válido y una clase disponible.",
    });
  }

  const claseElegida = clase as ClasePersonaje;
  const atributos = atributosPorClase[claseElegida];

  const personaje: Personaje = {
    id: randomUUID(),
    jugadorId: res.locals.usuarioId as string,
    nombre: nombreLimpio,
    clase: claseElegida,
    nivel: 1,
    vida: atributos.vidaMaxima,
    ...atributos,
  };

  personajes.push(personaje);

  res.status(201).json(personaje);
});

router.patch("/:id", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const personaje = personajes.find(
    (elemento) =>
      elemento.id === req.params.id && elemento.jugadorId === jugadorId,
  );

  if (!personaje) {
    return res.status(404).json({ error: "Personaje no encontrado." });
  }

  const cuerpo = req.body as Record<string, unknown> | undefined;
  const nombre = cuerpo?.nombre;

  if (typeof nombre !== "string" || nombre.trim().length < 2) {
    return res.status(400).json({
      error: "Envía un nombre de al menos 2 caracteres.",
    });
  }

  personaje.nombre = nombre.trim();

  res.json(personaje);
});

router.delete("/:id", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const indice = personajes.findIndex(
    (elemento) =>
      elemento.id === req.params.id && elemento.jugadorId === jugadorId,
  );

  if (indice === -1) {
    return res.status(404).json({ error: "Personaje no encontrado." });
  }

  personajes.splice(indice, 1);
  for (const equipo of equipos) {
    if (equipo.jugadorId === jugadorId) {
      equipo.personajeIds = equipo.personajeIds.filter(
        (personajeId) => personajeId !== req.params.id,
      );
    }
  }

  res.status(204).send();
});

export default router;
