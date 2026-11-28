import { randomUUID } from "node:crypto";
import { Router } from "express";
import { usuarios } from "../data.js";
import { autenticar } from "../middleware/autenticar.js";
import { generarHash } from "../utils/password.js";
import type { Usuario } from "../types.js";

const router = Router();

router.get("/perfil", autenticar, (_req, res) => {
  const usuarioId = res.locals.usuarioId as string;
  const usuario = usuarios.find((elemento) => elemento.id === usuarioId);

  if (!usuario) {
    return res.status(404).json({ error: "Usuario no encontrado." });
  }

  res.json({
    id: usuario.id,
    nombreUsuario: usuario.nombreUsuario,
    correo: usuario.correo,
    victorias: usuario.victorias,
    derrotas: usuario.derrotas,
  });
});

router.get("/perfil/estadisticas", autenticar, (_req, res) => {
  const usuarioId = res.locals.usuarioId as string;
  const usuario = usuarios.find((elemento) => elemento.id === usuarioId);

  if (!usuario) {
    return res.status(404).json({ error: "Usuario no encontrado." });
  }

  res.json({
    victorias: usuario.victorias,
    derrotas: usuario.derrotas,
  });
});

router.patch("/perfil", autenticar, (req, res) => {
  const usuarioId = res.locals.usuarioId as string;
  const usuario = usuarios.find((elemento) => elemento.id === usuarioId);

  if (!usuario) {
    return res.status(404).json({ error: "Usuario no encontrado." });
  }

  const cuerpo = req.body as Record<string, unknown>;
  const nombreNuevo = cuerpo.nombreUsuario;
  const correoNuevo = cuerpo.correo;

  if (nombreNuevo === undefined && correoNuevo === undefined) {
    return res.status(400).json({
      error: "Envía el nombreUsuario, el correo o ambos.",
    });
  }

  if (
    (nombreNuevo !== undefined && typeof nombreNuevo !== "string") ||
    (correoNuevo !== undefined && typeof correoNuevo !== "string")
  ) {
    return res.status(400).json({
      error: "El nombreUsuario y el correo deben ser texto.",
    });
  }

  const nombreUsuario =
    typeof nombreNuevo === "string"
      ? nombreNuevo.trim()
      : usuario.nombreUsuario;
  const correo =
    typeof correoNuevo === "string"
      ? correoNuevo.trim().toLowerCase()
      : usuario.correo;

  if (nombreUsuario.length < 3 || !correo.includes("@")) {
    return res.status(400).json({
      error: "Revisa el nombre y el correo.",
    });
  }

  const correoEnUso = usuarios.some(
    (elemento) => elemento.id !== usuario.id && elemento.correo === correo,
  );

  if (correoEnUso) {
    return res.status(409).json({ error: "Ese correo ya está registrado." });
  }

  usuario.nombreUsuario = nombreUsuario;
  usuario.correo = correo;

  res.json({
    id: usuario.id,
    nombreUsuario: usuario.nombreUsuario,
    correo: usuario.correo,
    victorias: usuario.victorias,
    derrotas: usuario.derrotas,
  });
});

router.post("/", async (req, res) => {
  const cuerpo = req.body as Record<string, unknown>;
  const nombre = cuerpo.nombreUsuario;
  const correo = cuerpo.correo;
  const contrasena = cuerpo.contrasena;

  if (
    typeof nombre !== "string" ||
    typeof correo !== "string" ||
    typeof contrasena !== "string"
  ) {
    return res.status(400).json({
      error: "Envía nombreUsuario, correo y contrasena como texto.",
    });
  }

  const nombreUsuario = nombre.trim();
  const correoNormalizado = correo.trim().toLowerCase();

  if (
    nombreUsuario.length < 3 ||
    !correoNormalizado.includes("@") ||
    contrasena.length < 8
  ) {
    return res.status(400).json({
      error: "Revisa el nombre, el correo y la longitud de la contraseña.",
    });
  }

  if (usuarios.some((usuario) => usuario.correo === correoNormalizado)) {
    return res.status(409).json({ error: "Ese correo ya está registrado." });
  }

  const passwordHash = await generarHash(contrasena);

  const usuario: Usuario = {
    id: randomUUID(),
    nombreUsuario,
    correo: correoNormalizado,
    passwordHash,
    victorias: 0,
    derrotas: 0,
  };

  usuarios.push(usuario);

  res.status(201).json({
    id: usuario.id,
    nombreUsuario: usuario.nombreUsuario,
    correo: usuario.correo,
    victorias: usuario.victorias,
    derrotas: usuario.derrotas,
  });
});

export default router;
