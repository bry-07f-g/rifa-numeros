// "Mi perfil": el comprador cambia su nombre o su contraseña.
// El celular NO se puede cambiar: es su usuario para entrar.
import { useState } from 'react'
import Icono from '../components/Icono.jsx'
import { api } from '../services/api.js'
import { celularBonito, iniciales } from '../utils/formato.js'

function Perfil({ usuario, onActualizado, onNuevaSesion }) {
  const [nombre, setNombre] = useState(usuario.nombre)
  const [estadoNombre, setEstadoNombre] = useState({ error: '', listo: false })

  const [claves, setClaves] = useState({ actual: '', nueva: '', repetir: '' })
  const [estadoClave, setEstadoClave] = useState({ error: '', listo: false })
  const [enviando, setEnviando] = useState(false)

  async function guardarNombre(evento) {
    evento.preventDefault()
    setEnviando(true)
    try {
      onActualizado(await api.actualizarPerfil(nombre))
      setEstadoNombre({ error: '', listo: true })
    } catch (e) {
      setEstadoNombre({ error: e.message, listo: false })
    } finally {
      setEnviando(false)
    }
  }

  async function guardarClave(evento) {
    evento.preventDefault()
    if (claves.nueva !== claves.repetir) {
      setEstadoClave({ error: 'Las contraseñas nuevas no coinciden', listo: false })
      return
    }
    setEnviando(true)
    try {
      // El servidor cierra las otras sesiones y devuelve un token nuevo
      onNuevaSesion(await api.cambiarContrasena(claves.actual, claves.nueva))
      setClaves({ actual: '', nueva: '', repetir: '' })
      setEstadoClave({ error: '', listo: true })
    } catch (e) {
      setEstadoClave({ error: e.message, listo: false })
    } finally {
      setEnviando(false)
    }
  }

  const cambiarClave = (e) => {
    setClaves({ ...claves, [e.target.name]: e.target.value })
    setEstadoClave({ error: '', listo: false })
  }

  return (
    <section className="seccion seccion--angosta">
      <div className="perfil__cabeza">
        <span className="avatar avatar--grande">{iniciales(usuario.nombre)}</span>
        <h1 className="titulo titulo--md">{usuario.nombre}</h1>
        <p className="texto-suave">{celularBonito(usuario.celular)}</p>
      </div>
      <div className="troquel" />

      <form className="tarjeta" onSubmit={guardarNombre}>
        <label className="campo">
          <span>Nombre</span>
          <input value={nombre} onChange={(e) => { setNombre(e.target.value); setEstadoNombre({ error: '', listo: false }) }} required maxLength={100} />
        </label>
        <label className="campo">
          <span>Celular</span>
          <div className="campo__bloqueado">
            {celularBonito(usuario.celular)} <Icono nombre="candado" tamano={16} />
          </div>
          <small>Para cambiarlo, escríbele a la administradora.</small>
        </label>
        {estadoNombre.error && <p className="alerta alerta--error" role="alert">{estadoNombre.error}</p>}
        {estadoNombre.listo && <p className="alerta alerta--verde">Nombre guardado</p>}
        <button type="submit" className="boton boton--verde boton--ancho" disabled={enviando}>Guardar cambios</button>
      </form>

      <form className="tarjeta" onSubmit={guardarClave}>
        <h2 className="titulo titulo--sm"><Icono nombre="llave" tamano={18} /> Cambiar contraseña</h2>
        <label className="campo">
          <span>Contraseña actual</span>
          <input name="actual" type="password" value={claves.actual} onChange={cambiarClave} required autoComplete="current-password" />
        </label>
        <label className="campo">
          <span>Contraseña nueva</span>
          <input name="nueva" type="password" value={claves.nueva} onChange={cambiarClave} required minLength={8} maxLength={100} autoComplete="new-password" />
        </label>
        <label className="campo">
          <span>Repite la contraseña nueva</span>
          <input name="repetir" type="password" value={claves.repetir} onChange={cambiarClave} required maxLength={100} autoComplete="new-password" />
          <small>Al cambiarla se cierra tu sesión en los otros dispositivos.</small>
        </label>
        {estadoClave.error && <p className="alerta alerta--error" role="alert">{estadoClave.error}</p>}
        {estadoClave.listo && <p className="alerta alerta--verde">Contraseña cambiada</p>}
        <button type="submit" className="boton boton--claro boton--ancho" disabled={enviando}>Cambiar contraseña</button>
      </form>
    </section>
  )
}

export default Perfil