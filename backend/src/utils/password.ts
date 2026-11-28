import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function derivarClave(contrasena: string, sal: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(contrasena, sal, 64, (error, clave) => {
      if (error) {
        reject(error);
      } else {
        resolve(clave);
      }
    });
  });
}

export async function generarHash(contrasena: string): Promise<string> {
  const sal = randomBytes(16).toString("hex");
  const clave = await derivarClave(contrasena, sal);

  return `${sal}:${clave.toString("hex")}`;
}

export async function verificarHash(
  contrasena: string,
  hashGuardado: string,
): Promise<boolean> {
  const [sal, claveGuardadaHex] = hashGuardado.split(":");

  if (!sal || !claveGuardadaHex) {
    return false;
  }

  const claveIngresada = await derivarClave(contrasena, sal);
  const claveGuardada = Buffer.from(claveGuardadaHex, "hex");

  if (claveIngresada.length !== claveGuardada.length) {
    return false;
  }

  return timingSafeEqual(claveIngresada, claveGuardada);
}
