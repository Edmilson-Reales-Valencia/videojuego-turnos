import { randomUUID } from "node:crypto";
import { Router } from "express";
import { equipos, personajes } from "../data.js";
import { autenticar } from "../middleware/autenticar.js";
import type { Equipo } from "../types.js";

const router = Router();

router.get("/mio", autenticar, (_req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const equipo = equipos.find((elemento) => elemento.jugadorId === jugadorId);

  if (!equipo) {
    return res.status(404).json({ error: "Todavía no tienes un equipo." });
  }

  res.json(equipo);
});

router.put("/mio", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const cuerpo = req.body as Record<string, unknown> | undefined;
  const personajeIds = cuerpo?.personajeIds;

  if (
    !Array.isArray(personajeIds) ||
    !personajeIds.every((id) => typeof id === "string")
  ) {
    return res.status(400).json({
      error: "personajeIds debe ser una lista de IDs de texto.",
    });
  }

  if (personajeIds.length < 1 || personajeIds.length > 3) {
    return res.status(400).json({
      error: "El equipo debe tener entre 1 y 3 personajes.",
    });
  }

  const ids = personajeIds as string[];

  if (new Set(ids).size !== ids.length) {
    return res.status(400).json({
      error: "No puedes repetir personajes en el equipo.",
    });
  }

  const personajesDelJugador = personajes.filter(
    (personaje) =>
      personaje.jugadorId === jugadorId && ids.includes(personaje.id),
  );

  if (personajesDelJugador.length !== ids.length) {
    return res.status(400).json({
      error: "Todos los personajes deben pertenecer a tu cuenta.",
    });
  }

  const equipoExistente = equipos.find(
    (elemento) => elemento.jugadorId === jugadorId,
  );

  if (equipoExistente) {
    equipoExistente.personajeIds = ids;
    return res.json(equipoExistente);
  }

  const equipo: Equipo = {
    id: randomUUID(),
    jugadorId,
    personajeIds: ids,
  };

  equipos.push(equipo);

  res.status(201).json(equipo);
});

export default router;
