import type { RequestHandler } from "express";
import { sesiones } from "../data.js";

export const autenticar: RequestHandler = (req, res, next) => {
  const autorizacion = req.header("Authorization");

  if (!autorizacion?.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Debes iniciar sesión para acceder.",
    });
  }

  const token = autorizacion.slice("Bearer ".length);
  const sesion = sesiones.find((elemento) => elemento.token === token);

  if (!sesion) {
    return res.status(401).json({
      error: "La sesión no es válida o ya expiró.",
    });
  }

  res.locals.usuarioId = sesion.usuarioId;
  next();
};