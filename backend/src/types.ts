export type ClasePersonaje = "guerrero" | "mago" | "arquero";

export interface Personaje {
  id: string;
  jugadorId: string;
  nombre: string;
  clase: ClasePersonaje;
  nivel: number;
  vida: number;
  vidaMaxima: number;
  ataque: number;
  defensa: number;
  velocidad: number;
}

export interface Usuario {
  id: string;
  nombreUsuario: string;
  correo: string;
  passwordHash: string;
  victorias: number;
  derrotas: number;
}

export interface Sesion {
  token: string;
  usuarioId: string;
}

export interface Equipo {
  id: string;
  jugadorId: string;
  personajeIds: string[];
}

export type ModoPartida = "pvp" | "pve";

export type EstadoPartida =
  | "pendiente"
  | "en_curso"
  | "finalizada"
  | "cancelada";

export type TipoAccion = "atacar" | "defender" | "habilidad" | "curar";

export interface AccionCombate {
  turno: number;
  jugadorId: string;
  personajeId: string;
  tipo: TipoAccion;
  objetivoId: string | null;
  efecto: number;
}

export interface Partida {
  id: string;
  modo: ModoPartida;
  estado: EstadoPartida;
  jugador1Id: string;
  jugador2Id: string | null;
  equipoJugador1: Personaje[];
  equipoJugador2: Personaje[];
  turnoActual: string | "sistema" | null;
  ganadorId: string | null;
  acciones: AccionCombate[];
  personajesDefendiendo: string[];
  habilidadesUsadas: string[];
}
