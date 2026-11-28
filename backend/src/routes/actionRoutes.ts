import { Router } from "express";
import { partidas, usuarios } from "../data.js";
import { autenticar } from "../middleware/autenticar.js";
import type { AccionCombate, Partida, Personaje, TipoAccion } from "../types.js";

const router = Router();
const tiposPermitidos: TipoAccion[] = ["atacar", "defender", "habilidad", "curar"];

function calcularDano(
  partida: Partida,
  atacante: Personaje,
  objetivo: Personaje,
  usaHabilidad = false,
): number {
  const ataque = usaHabilidad ? Math.ceil(atacante.ataque * 1.5) : atacante.ataque;
  let dano = Math.max(1, ataque - Math.floor(objetivo.defensa / 2));

  const indiceDefensa = partida.personajesDefendiendo.indexOf(objetivo.id);
  if (indiceDefensa !== -1) {
    dano = Math.ceil(dano / 2);
    partida.personajesDefendiendo.splice(indiceDefensa, 1);
  }

  return dano;
}

function terminarPartida(partida: Partida, ganadorId: string): void {
  partida.estado = "finalizada";
  partida.ganadorId = ganadorId;
  partida.turnoActual = null;

  if (partida.modo === "pve") {
    const jugador = usuarios.find((usuario) => usuario.id === partida.jugador1Id);

    if (jugador) {
      if (ganadorId === partida.jugador1Id) {
        jugador.victorias += 1;
      } else {
        jugador.derrotas += 1;
      }
    }

    return;
  }

  const ganador = usuarios.find((usuario) => usuario.id === ganadorId);
  const perdedorId =
    ganadorId === partida.jugador1Id ? partida.jugador2Id : partida.jugador1Id;
  const perdedor = usuarios.find((usuario) => usuario.id === perdedorId);

  if (ganador) ganador.victorias += 1;
  if (perdedor) perdedor.derrotas += 1;
}

function obtenerRegistroAccion(
  partida: Partida,
  jugadorId: string,
  personajeId: string,
  tipo: TipoAccion,
  objetivoId: string | null,
  efecto: number,
): AccionCombate {
  return {
    turno: partida.acciones.length + 1,
    jugadorId,
    personajeId,
    tipo,
    objetivoId,
    efecto,
  };
}

router.post("/:id/acciones", autenticar, (req, res) => {
  const jugadorId = res.locals.usuarioId as string;
  const partida = partidas.find((elemento) => elemento.id === req.params.id);

  if (!partida) {
    return res.status(404).json({ error: "Partida no encontrada." });
  }

  if (partida.estado !== "en_curso") {
    return res.status(409).json({ error: "La partida no está en curso." });
  }

  if (partida.turnoActual !== jugadorId) {
    return res.status(403).json({ error: "No es tu turno." });
  }

  const equipoPropio =
    partida.jugador1Id === jugadorId
      ? partida.equipoJugador1
      : partida.jugador2Id === jugadorId
        ? partida.equipoJugador2
        : null;

  if (!equipoPropio) {
    return res.status(403).json({ error: "No participas en esta partida." });
  }

  const equipoRival =
    partida.jugador1Id === jugadorId
      ? partida.equipoJugador2
      : partida.equipoJugador1;

  const cuerpo = req.body as Record<string, unknown> | undefined;
  const personajeId = cuerpo?.personajeId;
  const tipo = cuerpo?.tipo;

  if (
    typeof personajeId !== "string" ||
    typeof tipo !== "string" ||
    !tiposPermitidos.includes(tipo as TipoAccion)
  ) {
    return res.status(400).json({
      error: "Envía personajeId y una acción válida.",
    });
  }

  const tipoAccion = tipo as TipoAccion;
  const atacante = equipoPropio.find((personaje) => personaje.id === personajeId);

  if (!atacante || atacante.vida <= 0) {
    return res.status(400).json({
      error: "El personaje no existe en tu equipo o está derrotado.",
    });
  }

  let objetivoId: string | null = null;
  let efecto = 0;

  if (tipoAccion === "defender") {
    if (!partida.personajesDefendiendo.includes(atacante.id)) {
      partida.personajesDefendiendo.push(atacante.id);
    }
    efecto = 50;
  } else if (tipoAccion === "curar") {
    const objetivoSolicitado = cuerpo?.objetivoId;

    if (
      objetivoSolicitado !== undefined &&
      typeof objetivoSolicitado !== "string"
    ) {
      return res.status(400).json({ error: "objetivoId debe ser texto." });
    }

    objetivoId =
      typeof objetivoSolicitado === "string"
        ? objetivoSolicitado
        : atacante.id;
    const objetivo = equipoPropio.find(
      (personaje) => personaje.id === objetivoId && personaje.vida > 0,
    );

    if (!objetivo) {
      return res.status(400).json({
        error: "Solo puedes curar a un personaje vivo de tu equipo.",
      });
    }

    const vidaAnterior = objetivo.vida;
    objetivo.vida = Math.min(objetivo.vidaMaxima, objetivo.vida + 20);
    efecto = objetivo.vida - vidaAnterior;
  } else {
    const objetivoSolicitado = cuerpo?.objetivoId;

    if (typeof objetivoSolicitado !== "string") {
      return res.status(400).json({
        error: "Para atacar debes enviar el ID del objetivo.",
      });
    }

    const objetivo = equipoRival.find(
      (personaje) => personaje.id === objetivoSolicitado && personaje.vida > 0,
    );

    if (!objetivo) {
      return res.status(400).json({
        error: "El objetivo no está vivo en el equipo rival.",
      });
    }

    if (
      tipoAccion === "habilidad" &&
      partida.habilidadesUsadas.includes(atacante.id)
    ) {
      return res.status(409).json({
        error: "Este personaje ya usó su habilidad en esta partida.",
      });
    }

    efecto = calcularDano(
      partida,
      atacante,
      objetivo,
      tipoAccion === "habilidad",
    );
    objetivo.vida = Math.max(0, objetivo.vida - efecto);
    objetivoId = objetivo.id;

    if (tipoAccion === "habilidad") {
      partida.habilidadesUsadas.push(atacante.id);
    }
  }

  partida.acciones.push(
    obtenerRegistroAccion(
      partida,
      jugadorId,
      atacante.id,
      tipoAccion,
      objetivoId,
      efecto,
    ),
  );

  if (equipoRival.every((personaje) => personaje.vida <= 0)) {
    terminarPartida(partida, jugadorId);
    return res.json(partida);
  }

  if (partida.modo === "pve") {
    const personajeSistema = partida.equipoJugador2.find(
      (personaje) => personaje.vida > 0,
    );
    const objetivoSistema =
      partida.equipoJugador1.find(
        (personaje) =>
          personaje.vida > 0 &&
          partida.personajesDefendiendo.includes(personaje.id),
      ) ?? partida.equipoJugador1.find((personaje) => personaje.vida > 0);

    if (personajeSistema && objetivoSistema) {
      const danoSistema = calcularDano(
        partida,
        personajeSistema,
        objetivoSistema,
      );
      objetivoSistema.vida = Math.max(0, objetivoSistema.vida - danoSistema);
      partida.acciones.push(
        obtenerRegistroAccion(
          partida,
          "sistema",
          personajeSistema.id,
          "atacar",
          objetivoSistema.id,
          danoSistema,
        ),
      );
    }

    if (partida.equipoJugador1.every((personaje) => personaje.vida <= 0)) {
      terminarPartida(partida, "sistema");
    } else {
      partida.turnoActual = partida.jugador1Id;
    }
  } else {
    partida.turnoActual =
      jugadorId === partida.jugador1Id
        ? partida.jugador2Id
        : partida.jugador1Id;
  }

  res.json(partida);
});

export default router;
