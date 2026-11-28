# Crónicas de Turno

API REST y aplicación web para un videojuego de combate por turnos. Cada jugador puede crear personajes, formar un equipo y jugar contra el sistema (PvE) o contra otra persona (PvP).

> Proyecto académico. Los datos se guardan en la memoria del backend y se borran al detener o reiniciar el servidor. No uses contraseñas reales.

## Tecnologías

- **Backend:** Node.js, Express 5 y TypeScript.
- **Frontend:** React, Vite y TypeScript.
- **Almacenamiento:** memoria del proceso; no utiliza base de datos.

## Requisitos

- Node.js 24 (desarrollado con v24.22.0).
- npm.

## Instalación y ejecución

Clona o descarga el proyecto. Abre dos terminales en la carpeta raíz `videojuego-turnos`.

### Backend

En la primera terminal:

```powershell
cd backend
npm.cmd install
npm.cmd run dev
```

La API queda disponible en `http://localhost:3000`. Puedes comprobar que está activa visitando esa dirección.

### Frontend

En la segunda terminal, desde la carpeta raíz:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Abre la URL que muestre Vite, normalmente `http://localhost:5173/`.

En macOS o Linux puedes usar `npm` en vez de `npm.cmd`.

## Funcionalidades

- Registro, inicio de sesión, consulta y actualización del perfil.
- Estadísticas de victorias y derrotas.
- Gestión de personajes: crear, listar, consultar, cambiar nombre y eliminar.
- Equipos de entre uno y tres personajes.
- Partidas PvE contra enemigos controlados por el sistema.
- Salas PvP que otros jugadores pueden consultar y aceptar.
- Combate por turnos con ataque, defensa, habilidad especial y curación.
- Cancelación de salas pendientes y salida de partidas en curso.
- Validación de turnos, personajes derrotados, objetivos y ganador en el backend.

## Endpoints principales

Las rutas marcadas **requieren sesión**. Envía el token de inicio de sesión como `Authorization: Bearer <token>`.

| Método | Ruta | Uso |
| --- | --- | --- |
| `POST` | `/usuarios` | Registrar usuario |
| `POST` | `/sesion` | Iniciar sesión y obtener token |
| `GET` | `/usuarios/perfil` | Consultar perfil **(sesión)** |
| `PATCH` | `/usuarios/perfil` | Actualizar nombre o correo **(sesión)** |
| `GET` | `/usuarios/perfil/estadisticas` | Consultar victorias y derrotas **(sesión)** |
| `GET`, `POST` | `/personajes` | Listar y crear personajes **(sesión)** |
| `GET`, `PATCH`, `DELETE` | `/personajes/:id` | Consultar, renombrar o eliminar personaje **(sesión)** |
| `GET`, `PUT` | `/equipos/mio` | Consultar o guardar el equipo **(sesión)** |
| `GET`, `POST` | `/partidas` | Ver salas PvP disponibles o crear partida **(sesión)** |
| `GET` | `/partidas/:id` | Consultar una partida **(sesión)** |
| `POST` | `/partidas/:id/unirse` | Unirse a una sala PvP **(sesión)** |
| `POST` | `/partidas/:id/cancelar` | Cancelar una sala PvP propia aún pendiente **(sesión)** |
| `POST` | `/partidas/:id/abandonar` | Salir de una partida en curso **(sesión)** |
| `POST` | `/partidas/:id/acciones` | Ejecutar una acción de combate **(sesión)** |

## Reglas básicas del combate

- Cada equipo contiene entre uno y tres personajes.
- Solo actúa el jugador cuyo turno está activo.
- Las acciones disponibles son `atacar`, `defender`, `habilidad` y `curar`.
- La defensa reduce el siguiente daño recibido; la habilidad especial solo se usa una vez por personaje y partida.
- La curación no puede superar la vida máxima.
- La partida finaliza cuando un equipo queda sin personajes vivos. En PvP, rendirse cuenta como derrota; salir de una PvE cancela esa partida sin cambiar las estadísticas.

## Compilar

Desde la raíz del proyecto:

```powershell
cd backend
npm.cmd run build
cd ..\frontend
npm.cmd run build
```

## Estructura

```text
videojuego-turnos/
├── backend/
│   └── src/
│       ├── middleware/
│       ├── routes/
│       ├── utils/
│       ├── data.ts
│       ├── index.ts
│       └── types.ts
└── frontend/
    └── src/
        ├── App.tsx
        ├── App.css
        └── main.tsx
```
