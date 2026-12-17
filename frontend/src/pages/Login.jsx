// Pantalla de entrada: iniciar sesión o registrarse.
// Es lo primero que ve cualquier persona que llega a la página.
import { useState } from 'react'
import Icono from '../components/Icono.jsx'
import { api } from '../services/api.js'

function Login({ ajustes, onEntrar, aviso }) {
  const [modo, setModo] = useState('entrar') // 'entrar' o 'registro'
  const [datos, setDatos] = useState({ nombre: '', celular: '', password: '', repetir: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const esRegistro = modo === 'registro'

  function cambiar(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value })
    setError('')
  }

  function cambiarModo(nuevo) {
    setModo(nuevo)
    setError('')
  }

  async function enviar(evento) {
    evento.preventDefault() // que el formulario no recargue la página
    if (esRegistro && datos.password !== datos.repetir) {
      setError('Las contraseñas no coinciden')
      return
    }
    setEnviando(true)
    try {
      const respuesta = esRegistro
        ? await api.registro({ nombre: datos.nombre, celular: datos.celular, password: datos.password })
        : await api.login(datos.celular, datos.password)
      onEntrar(respuesta)
    } catch (e) {
      setError(e.message)
      setEnviando(false)
    }
  }

  return (
    <main className="login">
      <div className="login__tarjeta tarjeta">
        <div className="login__cabeza">
          <span className="login__icono"><Icono nombre="boleto" tamano={28} /></span>
          <p className="antetitulo">Juega con la Lotería de Medellín</p>
          <h1 className="titulo titulo--lg">{ajustes?.titulo || 'Rifa de números'}</h1>
        </div>
        <div className="troquel" />

        {aviso && <p className="alerta alerta--ocre">{aviso}</p>}

        <form onSubmit={enviar}>
          {esRegistro && (
            <label className="campo">
              <span>Nombre completo</span>
              <input name="nombre" value={datos.nombre} onChange={cambiar} required maxLength={100} autoComplete="name" placeholder="Carolina Ruiz" />
            </label>
          )}
          <label className="campo">
            <span>Celular</span>
            <input name="celular" type="tel" inputMode="numeric" value={datos.celular} onChange={cambiar} required maxLength={16} autoComplete="tel-national" placeholder="300 123 4567" />
          </label>
          <label className="campo">
            <span>Contraseña</span>
            <input name="password" type="password" value={datos.password} onChange={cambiar} required minLength={esRegistro ? 8 : undefined} maxLength={100} autoComplete={esRegistro ? 'new-password' : 'current-password'} />
          </label>
          {esRegistro && (
            <label className="campo">
              <span>Repite la contraseña</span>
              <input name="repetir" type="password" value={datos.repetir} onChange={cambiar} required maxLength={100} autoComplete="new-password" />
              <small>Mínimo 8 caracteres</small>
            </label>
          )}

          {error && <p className="alerta alerta--error" role="alert">{error}</p>}

          <button type="submit" className="boton boton--verde boton--ancho" disabled={enviando}>
            {enviando ? 'Un momento…' : esRegistro ? 'Crear mi cuenta' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="login__cambio">
          {esRegistro ? '¿Ya tienes cuenta? ' : '¿No tienes cuenta? '}
          <button type="button" className="enlace" onClick={() => cambiarModo(esRegistro ? 'entrar' : 'registro')}>
            {esRegistro ? 'Inicia sesión' : 'Regístrate'}
          </button>
        </p>
      </div>
    </main>
  )
}

export default Login