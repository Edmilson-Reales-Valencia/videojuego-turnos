import express from "express";
import actionRoutes from "./routes/actionRoutes.js";
import characterRoutes from "./routes/characterRoutes.js";
import matchRoutes from "./routes/matchRoutes.js";
import sessionRoutes from "./routes/sessionRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const app = express();
const port = 3000;
const frontendOrigin = "http://localhost:5173";

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", frontendOrigin);
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ mensaje: "API del videojuego activa" });
});

app.use("/personajes", characterRoutes);
app.use("/partidas", matchRoutes);
app.use("/partidas", actionRoutes);
app.use("/sesion", sessionRoutes);
app.use("/equipos", teamRoutes);
app.use("/usuarios", userRoutes);

app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});
