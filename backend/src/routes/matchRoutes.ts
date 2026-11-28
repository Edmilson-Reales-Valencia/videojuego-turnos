import { randomUUID } from "node:crypto";
import { Router } from "express";
import { equipos, partidas, personajes, usuarios } from "../data.js";
import { autenticar } from "../middleware/autenticar.js";
import type { Partida, Personaje } from "../types.js";

const router = Router();

function copiarEquipoDelJugador(jugadorId: string): Personaje[] | null {
  const equipo = equipos.find((elemento) => elemento.jugadorId === jugadorId);

  if (!equipo || equipo.personajeIds.length === 0) {
    return null;
  }

  const seleccionados = equipo.personajeIds
    .map((id) =>
      personajes.find(
        (personaje) =>
          personaje.id === id && personaje.jugadorId === jugadorId,
      ),
    )
    .filter((personaje): personaje is Personaje => personaje !== undefined);

  if (seleccionados.length !== equipo.personajeIds.length) {
    return null;
  }

  return seleccionados.map((personaje) => ({ ...personaje }));
}

router.get("/", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const disponibles = partidas
    .filter(
      (partida) =>
        partida.modo === "pvp" &&
        partida.estado === "pendiente" &&
        partida.jugador1Id !== jugadorId,
    )
    .map((partida) => ({
      id: partida.id,
      modo: partida.modo,
      estado: partida.estado,
      jugador1Id: partida.jugador1Id,
      cantidadPersonajes: partida.equipoJugador1.length,
    }));

  res.json(disponibles);
});

router.post("/", autenticar, (req, res) => {
  const cuerpo = req.body as Record<string, unknown> | undefined;
  const modo = cuerpo?.modo;

  if (modo !== "pvp" && modo !== "pve") {
    return res.status(400).json({
      error: "El modo debe ser pvp o pve.",
    });
  }

  const jugador1Id = res.locals.usuarioId as string;
  const equipoJugador1 = copiarEquipoDelJugador(jugador1Id);

  if (!equipoJugador1) {
    return res.status(400).json({
      error: "Primero debes formar un equipo con personajes disponibles.",
    });
  }

  const equipoJugador2: Personaje[] =
    modo === "pve"
      ? equipoJugador1.map((personaje, indice) => ({
          ...personaje,
          id: randomUUID(),
          jugadorId: "sistema",
          nombre: `Enemigo ${indice + 1}`,
        }))
      : [];

  let turnoActual: string | null = null;

  if (modo === "pve") {
    const velocidadJugador = Math.max(
      ...equipoJugador1.map((personaje) => personaje.velocidad),
    );
    const velocidadEnemigo = Math.max(
      ...equipoJugador2.map((personaje) => personaje.velocidad),
    );

    turnoActual =
      velocidadJugador >= velocidadEnemigo ? jugador1Id : "sistema";
  }

  const partida: Partida = {
    id: randomUUID(),
    modo,
    estado: modo === "pve" ? "en_curso" : "pendiente",
    jugador1Id,
    jugador2Id: null,
    equipoJugador1,
    equipoJugador2,
    turnoActual,
    ganadorId: null,
    acciones: [],
    personajesDefendiendo: [],
    habilidadesUsadas: [],
  };

  partidas.push(partida);

  res.status(201).json(partida);
});

router.post("/:id/cancelar", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const partida = partidas.find((elemento) => elemento.id === req.params.id);

  if (!partida) {
    return res.status(404).json({ error: "Partida no encontrada." });
  }

  if (partida.jugador1Id !== jugadorId) {
    return res.status(403).json({
      error: "Solo quien creó la partida puede cancelarla.",
    });
  }

  if (partida.modo !== "pvp" || partida.estado !== "pendiente") {
    return res.status(409).json({
      error: "Solo puedes cancelar una partida PvP pendiente.",
    });
  }

  partida.estado = "cancelada";

  res.json(partida);
});

router.post("/:id/abandonar", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const partida = partidas.find((elemento) => elemento.id === req.params.id);

  if (!partida) {
    return res.status(404).json({ error: "Partida no encontrada." });
  }

  if (partida.jugador1Id !== jugadorId && partida.jugador2Id !== jugadorId) {
    return res.status(403).json({ error: "No participas en esta partida." });
  }

  if (partida.estado !== "en_curso") {
    return res.status(409).json({ error: "Solo puedes salir de una partida en curso." });
  }

  partida.turnoActual = null;

  if (partida.modo === "pve") {
    partida.estado = "cancelada";
    return res.json(partida);
  }

  const ganadorId = partida.jugador1Id === jugadorId
    ? partida.jugador2Id
    : partida.jugador1Id;

  if (!ganadorId) {
    return res.status(409).json({ error: "La partida no tiene un rival activo." });
  }

  partida.estado = "finalizada";
  partida.ganadorId = ganadorId;

  const ganador = usuarios.find((usuario) => usuario.id === ganadorId);
  const perdedor = usuarios.find((usuario) => usuario.id === jugadorId);
  if (ganador) ganador.victorias += 1;
  if (perdedor) perdedor.derrotas += 1;

  res.json(partida);
});

router.get("/:id", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const partida = partidas.find((elemento) => elemento.id === req.params.id);

  if (!partida) {
    return res.status(404).json({ error: "Partida no encontrada." });
  }

  const puedeVerPartidaPendiente =
    partida.modo === "pvp" && partida.estado === "pendiente";
  const esParticipante =
    partida.jugador1Id === jugadorId || partida.jugador2Id === jugadorId;

  if (!puedeVerPartidaPendiente && !esParticipante) {
    return res.status(403).json({ error: "No puedes consultar esta partida." });
  }

  res.json(partida);
});

router.post("/:id/unirse", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const partida = partidas.find((elemento) => elemento.id === req.params.id);

  if (!partida) {
    return res.status(404).json({ error: "Partida no encontrada." });
  }

  if (partida.modo !== "pvp" || partida.estado !== "pendiente") {
    return res.status(409).json({
      error: "Solo puedes unirte a una partida PvP pendiente.",
    });
  }

  if (partida.jugador1Id === jugadorId) {
    return res.status(400).json({ error: "No puedes unirte a tu propia partida." });
  }

  const equipoJugador2 = copiarEquipoDelJugador(jugadorId);

  if (!equipoJugador2) {
    return res.status(400).json({
      error: "Primero debes formar un equipo con personajes disponibles.",
    });
  }

  const velocidadJugador1 = Math.max(
    ...partida.equipoJugador1.map((personaje) => personaje.velocidad),
  );
  const velocidadJugador2 = Math.max(
    ...equipoJugador2.map((personaje) => personaje.velocidad),
  );

  partida.jugador2Id = jugadorId;
  partida.equipoJugador2 = equipoJugador2;
  partida.estado = "en_curso";
  partida.turnoActual =
    velocidadJugador1 >= velocidadJugador2 ? partida.jugador1Id : jugadorId;

  res.json(partida);
});

export default router;
