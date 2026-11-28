import { randomUUID } from "node:crypto";
import { Router } from "express";
import { sesiones, usuarios } from "../data.js";
import { verificarHash } from "../utils/password.js";

const router = Router();

router.post("/", async (req, res) => {
  const cuerpo = req.body as Record<string, unknown>;
  const correo = cuerpo.correo;
  const contrasena = cuerpo.contrasena;

  if (typeof correo !== "string" || typeof contrasena !== "string") {
    return res.status(400).json({
      error: "Envía correo y contrasena como texto.",
    });
  }

  const correoNormalizado = correo.trim().toLowerCase();
  const usuario = usuarios.find(
    (elemento) => elemento.correo === correoNormalizado,
  );

  if (!usuario) {
    return res.status(401).json({ error: "Correo o contraseña incorrectos." });
  }

  const contrasenaValida = await verificarHash(
    contrasena,
    usuario.passwordHash,
  );

  if (!contrasenaValida) {
    return res.status(401).json({ error: "Correo o contraseña incorrectos." });
  }

  const token = randomUUID();

  sesiones.push({
    token,
    usuarioId: usuario.id,
  });

  res.status(200).json({
    token,
    usuario: {
      id: usuario.id,
      nombreUsuario: usuario.nombreUsuario,
      correo: usuario.correo,
      victorias: usuario.victorias,
      derrotas: usuario.derrotas,
    },
  });
});

export default router;
