import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type Usuario = { id: string; nombreUsuario: string; correo: string; victorias: number; derrotas: number }
type Personaje = { id: string; nombre: string; clase: string; nivel: number; vida: number; vidaMaxima: number; ataque: number; defensa: number; velocidad: number }
type Clase = 'guerrero' | 'mago' | 'arquero'
type Accion = { turno: number; jugadorId: string; personajeId: string; tipo: string; objetivoId: string | null; efecto: number }
type Partida = { id: string; modo: 'pvp' | 'pve'; estado: string; jugador1Id: string; jugador2Id: string | null; equipoJugador1: Personaje[]; equipoJugador2: Personaje[]; turnoActual: string | null; ganadorId: string | null; acciones: Accion[] }
type PartidaDisponible = { id: string; modo: string; estado: string; jugador1Id: string; cantidadPersonajes: number }

const API = 'http://localhost:3000'

async function pedir<T>(ruta: string, opciones: RequestInit = {}, token?: string): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(`${API}${ruta}`, {
      ...opciones,
      headers: {
        ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opciones.headers,
      },
    })
  } catch {
    throw new Error('No se pudo conectar con la API. Comprueba que el backend esté activo en localhost:3000.')
  }
  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({})) as { error?: string }
    throw new Error(datos.error ?? `Error del servidor (${respuesta.status})`)
  }
  if (respuesta.status === 204) return undefined as T
  return respuesta.json() as Promise<T>
}

function App() {
  const [token, setToken] = useState('')
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [personajes, setPersonajes] = useState<Personaje[]>([])
  const [registro, setRegistro] = useState(false)
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [mostrarContrasena, setMostrarContrasena] = useState(false)
  const [nombreUsuario, setNombreUsuario] = useState('')
  const [nombrePersonaje, setNombrePersonaje] = useState('')
  const [clase, setClase] = useState<Clase>('guerrero')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [idsEquipo, setIdsEquipo] = useState<string[]>([])
  const [partidasDisponibles, setPartidasDisponibles] = useState<PartidaDisponible[]>([])
  const [partida, setPartida] = useState<Partida | null>(null)
  const [personajeAccion, setPersonajeAccion] = useState('')
  const [objetivoAccion, setObjetivoAccion] = useState('')
  const [tipoAccion, setTipoAccion] = useState('atacar')
  const [mensajeEquipo, setMensajeEquipo] = useState('')
  const [editarPerfil, setEditarPerfil] = useState(false)
  const [nombrePerfil, setNombrePerfil] = useState('')
  const [correoPerfil, setCorreoPerfil] = useState('')
  const [personajeEnEdicion, setPersonajeEnEdicion] = useState('')
  const [nombreEnEdicion, setNombreEnEdicion] = useState('')

  const cargarDatos = useCallback(async (credencial: string) => {
    const [perfil, lista] = await Promise.all([
      pedir<Usuario>('/usuarios/perfil', {}, credencial),
      pedir<Personaje[]>('/personajes', {}, credencial),
    ])
    setUsuario(perfil)
    setNombrePerfil(perfil.nombreUsuario)
    setCorreoPerfil(perfil.correo)
    setPersonajes(lista)
    const equipo = await pedir<{ personajeIds: string[] }>('/equipos/mio', {}, credencial).catch(() => null)
    setIdsEquipo(equipo?.personajeIds ?? [])
    const disponibles = await pedir<PartidaDisponible[]>('/partidas', {}, credencial).catch(() => [])
    setPartidasDisponibles(disponibles)
  }, [])

  useEffect(() => {
    if (token) cargarDatos(token).catch((e: Error) => setError(e.message))
  }, [token, cargarDatos])

  async function enviarAcceso(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setError(''); setMensaje(''); setOcupado(true)
    try {
      if (registro) {
        await pedir<Usuario>('/usuarios', { method: 'POST', body: JSON.stringify({ nombreUsuario, correo, contrasena }) })
        setMensaje('Cuenta creada. Ahora inicia sesión con tu correo y contraseña.')
        setRegistro(false)
      } else {
        const sesion = await pedir<{ token: string; usuario: Usuario }>('/sesion', { method: 'POST', body: JSON.stringify({ correo, contrasena }) })
        setUsuario(sesion.usuario)
        setToken(sesion.token)
      }
    } catch (e) { setError((e as Error).message) }
    finally { setOcupado(false) }
  }

  async function crearPersonaje(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!token) return
    setError(''); setMensaje(''); setOcupado(true)
    try {
      const nuevo = await pedir<Personaje>('/personajes', { method: 'POST', body: JSON.stringify({ nombre: nombrePersonaje, clase }) }, token)
      setPersonajes((actuales) => [...actuales, nuevo])
      setNombrePersonaje('')
      setMensaje(`${nuevo.nombre} ya está listo para la aventura.`)
    } catch (e) { setError((e as Error).message) }
    finally { setOcupado(false) }
  }

  async function eliminarPersonaje(id: string) {
    if (!token) return
    setError(''); setMensaje('')
    try {
      await pedir<void>(`/personajes/${id}`, { method: 'DELETE' }, token)
      setPersonajes((actuales) => actuales.filter((personaje) => personaje.id !== id))
      setIdsEquipo((actuales) => actuales.filter((personajeId) => personajeId !== id))
      setMensaje('Personaje eliminado.')
    } catch (e) { setError((e as Error).message) }
  }

  async function guardarPerfil(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!token) return
    setError(''); setMensaje(''); setOcupado(true)
    try {
      const actualizado = await pedir<Usuario>('/usuarios/perfil', {
        method: 'PATCH',
        body: JSON.stringify({ nombreUsuario: nombrePerfil, correo: correoPerfil }),
      }, token)
      setUsuario(actualizado)
      setNombrePerfil(actualizado.nombreUsuario)
      setCorreoPerfil(actualizado.correo)
      setEditarPerfil(false)
      setMensaje('Perfil actualizado correctamente.')
    } catch (e) { setError((e as Error).message) }
    finally { setOcupado(false) }
  }

  async function guardarNombrePersonaje(evento: FormEvent<HTMLFormElement>, id: string) {
    evento.preventDefault()
    if (!token) return
    setError(''); setMensaje('')
    try {
      const actualizado = await pedir<Personaje>(`/personajes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ nombre: nombreEnEdicion }),
      }, token)
      setPersonajes((actuales) => actuales.map((p) => p.id === id ? actualizado : p))
      setPersonajeEnEdicion('')
      setMensaje('Nombre del personaje actualizado.')
    } catch (e) { setError((e as Error).message) }
  }

  function cerrarSesion() {
    setToken(''); setUsuario(null); setPersonajes([]); setIdsEquipo([]); setPartidasDisponibles([]); setPartida(null); setCorreo(''); setContrasena(''); setMensaje('Sesión cerrada.')
  }

  function alternarMiembroEquipo(id: string) {
    setMensajeEquipo('')
    setIdsEquipo((actuales) => actuales.includes(id) ? actuales.filter((actual) => actual !== id) : actuales.length < 3 ? [...actuales, id] : actuales)
  }

  async function guardarEquipo() {
    if (!token) return
    setError(''); setMensaje('')
    try {
      await pedir('/equipos/mio', { method: 'PUT', body: JSON.stringify({ personajeIds: idsEquipo }) }, token)
      setMensajeEquipo('¡Equipo guardado! Ya puedes iniciar una partida.')
      setMensaje('')
    } catch (e) { setError((e as Error).message) }
  }

  async function iniciarPartida(modo: 'pve' | 'pvp') {
    if (!token) return
    setError(''); setMensaje('')
    try {
      const nueva = await pedir<Partida>('/partidas', { method: 'POST', body: JSON.stringify({ modo }) }, token)
      setPartida(nueva)
      setPartidasDisponibles(await pedir<PartidaDisponible[]>('/partidas', {}, token).catch(() => []))
      setMensaje(modo === 'pve' ? 'Partida contra el sistema iniciada.' : 'Partida PvP creada. Otro jugador puede unirse desde su cuenta.')
    } catch (e) { setError((e as Error).message) }
  }

  async function cargarPartidasDisponibles() {
    if (!token) return
    try { setPartidasDisponibles(await pedir<PartidaDisponible[]>('/partidas', {}, token)) }
    catch (e) { setError((e as Error).message) }
  }

  async function unirsePartida(id: string) {
    if (!token) return
    setError(''); setMensaje('')
    try {
      setPartida(await pedir<Partida>(`/partidas/${id}/unirse`, { method: 'POST' }, token))
      setPartidasDisponibles((actuales) => actuales.filter((p) => p.id !== id))
      setMensaje('Te uniste a la partida. ¡Que comience el combate!')
    } catch (e) { setError((e as Error).message) }
  }

  async function recargarPartida() {
    if (!token || !partida) return
    try {
      const actualizada = await pedir<Partida>(`/partidas/${partida.id}`, {}, token)
      setPartida(actualizada)
      if (actualizada.estado === 'finalizada') setUsuario(await pedir<Usuario>('/usuarios/perfil', {}, token))
    }
    catch (e) { setError((e as Error).message) }
  }

  async function cancelarPartida() {
    if (!token || !partida) return
    if (!window.confirm('¿Quieres cancelar esta sala PvP pendiente?')) return
    setError(''); setMensaje('')
    try {
      setPartida(await pedir<Partida>(`/partidas/${partida.id}/cancelar`, { method: 'POST' }, token))
      setMensaje('Partida PvP cancelada.')
    } catch (e) { setError((e as Error).message) }
  }

  async function abandonarPartida() {
    if (!token || !partida) return
    const texto = partida.modo === 'pvp'
      ? 'Si abandonas esta partida PvP, contará como derrota y el rival ganará. ¿Quieres continuar?'
      : '¿Quieres salir de esta partida PvE? Se cancelará y no contará como victoria ni derrota.'
    if (!window.confirm(texto)) return
    setError(''); setMensaje('')
    try {
      const resultado = await pedir<Partida>(`/partidas/${partida.id}/abandonar`, { method: 'POST' }, token)
      setPartida(resultado)
      if (partida.modo === 'pvp') {
        const perfil = await pedir<Usuario>('/usuarios/perfil', {}, token)
        setUsuario(perfil)
      }
      setMensaje(partida.modo === 'pvp' ? 'Has abandonado la partida. Se registró como derrota.' : 'Saliste de la partida PvE; quedó cancelada.')
    } catch (e) { setError((e as Error).message) }
  }

  async function enviarAccion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!token || !partida) return
    setError(''); setMensaje('')
    const cuerpo: { tipo: string; personajeId: string; objetivoId?: string } = { tipo: tipoAccion, personajeId: personajeAccion }
    if (['atacar', 'habilidad'].includes(tipoAccion) || (tipoAccion === 'curar' && objetivoAccion)) cuerpo.objetivoId = objetivoAccion
    try {
      const resultado = await pedir<Partida>(`/partidas/${partida.id}/acciones`, { method: 'POST', body: JSON.stringify(cuerpo) }, token)
      setPartida(resultado)
      if (resultado.estado === 'finalizada') setUsuario(await pedir<Usuario>('/usuarios/perfil', {}, token))
      setObjetivoAccion('')
    } catch (e) { setError((e as Error).message) }
  }

  const miEquipoPartida = partida && usuario ? (partida.jugador1Id === usuario.id ? partida.equipoJugador1 : partida.equipoJugador2) : []
  const rivalPartida = partida && usuario ? (partida.jugador1Id === usuario.id ? partida.equipoJugador2 : partida.equipoJugador1) : []
  const objetivoIdsDisponibles = (tipoAccion === 'curar' ? miEquipoPartida : rivalPartida).filter((p) => p.vida > 0).map((p) => p.id).join(',')

  useEffect(() => {
    const requiereObjetivo = ['atacar', 'habilidad', 'curar'].includes(tipoAccion)
    if (!requiereObjetivo) return
    const vivos = (tipoAccion === 'curar' ? miEquipoPartida : rivalPartida).filter((p) => p.vida > 0)
    if (vivos.length === 1) {
      setObjetivoAccion(vivos[0].id)
    } else if (objetivoAccion && !vivos.some((p) => p.id === objetivoAccion)) {
      setObjetivoAccion('')
    }
  }, [tipoAccion, objetivoIdsDisponibles, objetivoAccion])

  return (
    <main className="page-shell">
      <header className="topbar"><a className="brand" href="#inicio"><span className="brand-mark">✦</span> CRÓNICAS DE TURNO</a><span className="top-note">API REST · React + Express</span></header>
      <section className="intro" id="inicio">
        <p className="eyebrow">ELIGE TU CAMINO</p>
        <h1>Tu aventura<br /><em>comienza aquí.</em></h1>
        <p className="intro-copy">Crea tu cuenta, reúne personajes y prepárate para combatir por turnos.</p>
      </section>

      {mensaje && <div className="notice success" role="status">{mensaje}</div>}
      {error && <div className="notice failure" role="alert">{error}</div>}

      {!token || !usuario ? (
        <section className="auth-card">
          <div className="card-heading"><div><p className="eyebrow">{registro ? 'NUEVO JUGADOR' : 'QUÉ BUENO VERTE'}</p><h2>{registro ? 'Crear cuenta' : 'Iniciar sesión'}</h2></div><span className="seal">✧</span></div>
          <form onSubmit={enviarAcceso} className="form-stack">
            {registro && <label>Nombre de jugador<input value={nombreUsuario} onChange={(e) => setNombreUsuario(e.target.value)} minLength={3} required autoComplete="nickname" placeholder="Tu nombre en el juego" /></label>}
            <label>Correo electrónico<input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required autoComplete="email" placeholder="jugador@ejemplo.com" /></label>
            <label className="password-field">Contraseña<div className="password-input-wrap"><input type={mostrarContrasena ? 'text' : 'password'} value={contrasena} onChange={(e) => setContrasena(e.target.value)} minLength={8} required autoComplete={registro ? 'new-password' : 'current-password'} placeholder="Mínimo 8 caracteres" /><button className="password-toggle" type="button" onClick={() => setMostrarContrasena((visible) => !visible)} aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={mostrarContrasena}>{mostrarContrasena ? 'Ocultar' : 'Mostrar'}</button></div></label>
            <button className="button primary" disabled={ocupado}>{ocupado ? 'Un momento…' : registro ? 'Crear mi cuenta' : 'Entrar al juego'} <span>↗</span></button>
          </form>
          <p className="switch-mode">{registro ? '¿Ya tienes cuenta?' : '¿Primera vez por aquí?'} <button type="button" onClick={() => { setRegistro(!registro); setError(''); setMensaje('') }}>{registro ? 'Inicia sesión' : 'Crear cuenta'}</button></p>
        </section>
      ) : (
        <section className="dashboard">
          <div className="welcome-card"><div><p className="eyebrow">PANEL DEL JUGADOR</p><h2>Hola, {usuario.nombreUsuario}</h2><p className="muted">{usuario.correo}</p></div><div className="profile-actions"><button className="button outline" onClick={() => { setNombrePerfil(usuario.nombreUsuario); setCorreoPerfil(usuario.correo); setEditarPerfil((abierto) => !abierto) }}>{editarPerfil ? 'Cerrar edición' : 'Editar perfil'}</button><button className="button subtle" onClick={cerrarSesion}>Cerrar sesión</button></div></div>
          {editarPerfil && <form className="profile-form" onSubmit={guardarPerfil}><label>Nombre de jugador<input value={nombrePerfil} onChange={(e) => setNombrePerfil(e.target.value)} minLength={3} required /></label><label>Correo electrónico<input type="email" value={correoPerfil} onChange={(e) => setCorreoPerfil(e.target.value)} required /></label><button className="button primary" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar cambios'}</button></form>}
          <div className="stats-row"><div className="stat"><span>VICTORIAS</span><strong>{usuario.victorias}</strong></div><div className="stat"><span>DERROTAS</span><strong>{usuario.derrotas}</strong></div><div className="stat"><span>PERSONAJES</span><strong>{personajes.length}</strong></div></div>
          <div className="section-title"><div><p className="eyebrow">TU EQUIPO</p><h2>Personajes</h2></div><span className="muted">{personajes.length} creados</span></div>
          <form onSubmit={crearPersonaje} className="create-form">
            <label>Nombre del personaje<input value={nombrePersonaje} onChange={(e) => setNombrePersonaje(e.target.value)} minLength={2} required placeholder="Ej. Astra" /></label>
            <label>Clase<select value={clase} onChange={(e) => setClase(e.target.value as Clase)}><option value="guerrero">Guerrero</option><option value="mago">Mago</option><option value="arquero">Arquero</option></select></label>
            <button className="button primary" disabled={ocupado}>{ocupado ? 'Creando…' : 'Añadir personaje'} <span>＋</span></button>
          </form>
          {personajes.length === 0 ? <div className="empty-state"><span>✧</span><p>Aún no tienes personajes.</p><small>Crea el primero para comenzar a formar tu equipo.</small></div> : <div className="character-grid">{personajes.map((p) => <article className="character-card" key={p.id}><div className="character-top"><span className="class-icon">{p.clase === 'guerrero' ? '⚔' : p.clase === 'mago' ? '✧' : '➶'}</span><span className="level">NIVEL {p.nivel}</span></div>{personajeEnEdicion === p.id ? <form className="rename-form" onSubmit={(evento) => guardarNombrePersonaje(evento, p.id)}><label>Nuevo nombre<input value={nombreEnEdicion} onChange={(e) => setNombreEnEdicion(e.target.value)} minLength={2} required autoFocus /></label><button className="button primary">Guardar</button><button type="button" className="button subtle" onClick={() => setPersonajeEnEdicion('')}>Cancelar</button></form> : <><h3>{p.nombre}</h3><p className="class-name">{p.clase}</p><div className="health-label"><span>VIDA</span><span>{p.vida} / {p.vidaMaxima}</span></div><div className="health-track"><i style={{ width: `${Math.max(0, Math.min(100, p.vida / p.vidaMaxima * 100))}%` }} /></div><div className="attributes"><span>ATQ <b>{p.ataque}</b></span><span>DEF <b>{p.defensa}</b></span><span>VEL <b>{p.velocidad}</b></span></div><div className="character-actions"><button className="remove-button" onClick={() => { setPersonajeEnEdicion(p.id); setNombreEnEdicion(p.nombre) }}>Cambiar nombre</button><button className="remove-button" onClick={() => eliminarPersonaje(p.id)}>Eliminar</button></div></>}</article>)}</div>}
          <section className="game-section">
            <div className="section-title"><div><p className="eyebrow">PREPARACIÓN</p><h2>Forma tu equipo</h2></div><span className="muted">{idsEquipo.length} / 3 seleccionados</span></div>
            <p className="section-help">Elige entre uno y tres personajes. El equipo se guarda en esta cuenta y se usa para tus partidas.</p>
            {personajes.length === 0 ? <p className="muted">Crea personajes antes de formar el equipo.</p> : <>
              <div className="team-options">{personajes.map((p) => <label className={`team-option ${idsEquipo.includes(p.id) ? 'chosen' : ''}`} key={p.id}><input type="checkbox" checked={idsEquipo.includes(p.id)} onChange={() => alternarMiembroEquipo(p.id)} disabled={!idsEquipo.includes(p.id) && idsEquipo.length >= 3} /><span><b>{p.nombre}</b><small>{p.clase} · Nivel {p.nivel}</small></span></label>)}</div>
              <button className="button primary team-save" onClick={guardarEquipo} disabled={idsEquipo.length < 1}>Guardar equipo</button>
              {mensajeEquipo && <p className="team-saved-notice" role="status">✓ {mensajeEquipo}</p>}
            </>}
          </section>

          <section className="game-section">
            <div className="section-title"><div><p className="eyebrow">COMBATE POR TURNOS</p><h2>Partidas</h2></div></div>
            <p className="section-help">En PvE te enfrentas al sistema. En PvP creas una sala para que otra cuenta se una.</p>
            <div className="match-actions"><button className="button primary" onClick={() => iniciarPartida('pve')} disabled={idsEquipo.length === 0}>Jugar contra el sistema</button><button className="button outline" onClick={() => iniciarPartida('pvp')} disabled={idsEquipo.length === 0}>Crear partida PvP</button><button className="button outline" onClick={cargarPartidasDisponibles}>Actualizar salas PvP</button></div>
            {partidasDisponibles.length > 0 && <div className="available-list"><h3>Salas PvP disponibles</h3>{partidasDisponibles.map((sala) => <div className="available-match" key={sala.id}><span>Partida · {sala.cantidadPersonajes} personajes</span><button className="button primary" onClick={() => unirsePartida(sala.id)} disabled={idsEquipo.length === 0}>Unirme</button></div>)}</div>}
            {partida && <article className="battle-card">
              <div className="battle-heading"><div><p className="eyebrow">{partida.modo.toUpperCase()} · {partida.estado.replace('_', ' ')}</p><h3>{partida.estado === 'en_curso' ? 'Combate activo' : 'Partida'}</h3></div><div className="battle-tools">{partida.estado !== 'cancelada' && partida.estado !== 'finalizada' && <button className="button outline" onClick={recargarPartida}>Actualizar estado</button>}{partida.modo === 'pvp' && partida.estado === 'pendiente' && partida.jugador1Id === usuario.id && <button className="button danger" onClick={cancelarPartida}>Cancelar sala</button>}{partida.estado === 'en_curso' && <button className="button danger" onClick={abandonarPartida}>{partida.modo === 'pvp' ? 'Rendirse' : 'Salir de partida'}</button>}</div></div>
              {partida.estado === 'en_curso' && <><p className="turn-banner">{partida.turnoActual === usuario.id ? 'Es tu turno.' : partida.turnoActual === 'sistema' ? 'Turno del sistema.' : 'Esperando el turno del otro jugador.'}</p><div className="battle-teams"><div><h4>Tu equipo</h4>{miEquipoPartida.map((p) => <div className="combatant" key={p.id}><span>{p.nombre} <small>{p.clase}</small></span><b className={p.vida <= 0 ? 'dead' : ''}>{p.vida} / {p.vidaMaxima} PV</b></div>)}</div><div><h4>{partida.modo === 'pve' ? 'Enemigos' : 'Rival'}</h4>{rivalPartida.map((p) => <div className="combatant" key={p.id}><span>{p.nombre} <small>{p.clase}</small></span><b className={p.vida <= 0 ? 'dead' : ''}>{p.vida} / {p.vidaMaxima} PV</b></div>)}</div></div>
                {partida.turnoActual === usuario.id && <form className="action-form" onSubmit={enviarAccion}><label>Tu personaje<select value={personajeAccion} onChange={(e) => setPersonajeAccion(e.target.value)} required><option value="">Elige personaje</option>{miEquipoPartida.filter((p) => p.vida > 0).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label><label>Acción<select value={tipoAccion} onChange={(e) => setTipoAccion(e.target.value)}><option value="atacar">Atacar</option><option value="defender">Defender</option><option value="habilidad">Habilidad especial</option><option value="curar">Curar</option></select></label>{['atacar', 'habilidad'].includes(tipoAccion) && <label>Objetivo<select value={objetivoAccion} onChange={(e) => setObjetivoAccion(e.target.value)} required><option value="">Elige objetivo rival</option>{rivalPartida.filter((p) => p.vida > 0).map((p) => <option key={p.id} value={p.id}>{p.nombre} · {p.vida} PV</option>)}</select></label>}{tipoAccion === 'curar' && <label>Personaje a curar<select value={objetivoAccion} onChange={(e) => setObjetivoAccion(e.target.value)}><option value="">Curar al personaje elegido</option>{miEquipoPartida.filter((p) => p.vida > 0).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>}<button className="button primary">Realizar acción</button></form>}
              </>}
              {partida.estado === 'pendiente' && <p className="section-help">Sala creada. Debes esperar a que otro jugador se una. Conserva el ID de partida: <code>{partida.id}</code></p>}
              {partida.estado === 'finalizada' && <p className="turn-banner">{partida.ganadorId === usuario.id ? '¡Victoria!' : partida.ganadorId === 'sistema' ? 'El sistema ganó esta partida.' : partida.modo === 'pvp' ? 'Tu rival ganó la partida.' : 'La partida terminó.'}</p>}
              {partida.estado === 'cancelada' && <p className="section-help">La partida fue cancelada o abandonada.</p>}
              {partida.acciones.length > 0 && <div className="action-history"><h4>Historial de acciones</h4>{[...partida.acciones].reverse().map((accion) => { const actor = [...partida.equipoJugador1, ...partida.equipoJugador2].find((p) => p.id === accion.personajeId); const objetivo = [...partida.equipoJugador1, ...partida.equipoJugador2].find((p) => p.id === accion.objetivoId); const efecto = accion.tipo === 'defender' ? '(reduce 50% el próximo daño)' : accion.efecto > 0 ? `(${accion.tipo === 'curar' ? '+' : '-'}${accion.efecto})` : ''; return <p key={`${accion.turno}-${accion.personajeId}`}>Turno {accion.turno}: <b>{actor?.nombre ?? 'Personaje'}</b> — {accion.tipo}{objetivo ? ` a ${objetivo.nombre}` : ''} {efecto}</p> })}</div>}
            </article>}
          </section>
        </section>
      )}
      <footer>Una aventura se gana turno a turno <span>✦</span></footer>
    </main>
  )
}

export default App
