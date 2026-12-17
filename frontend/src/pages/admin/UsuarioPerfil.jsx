// Perfil de un comprador (vista de la administradora): sus números, sus
// compras y, si tiene cuenta, cambiar su celular o darle una contraseña
// temporal cuando la olvida.
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icono from '../../components/Icono.jsx'
import { api } from '../../services/api.js'
import { ESTADOS_COMPRA, celularBonito, fechaCorta, iniciales, numero3, pesos } from '../../utils/formato.js'

function UsuarioPerfil() {
  const { celular } = useParams()
  const navegar = useNavigate()
  const [perfil, setPerfil] = useState(null)
  const [error, setError] = useState('')
  const [accion, setAccion] = useState(null) // null | 'celular'
  const [nuevoCelular, setNuevoCelular] = useState('')
  const [temporal, setTemporal] = useState('')
  const [estado, setEstado] = useState({ enviando: false, error: '', listo: '' })

  const cargar = useCallback(() => {
    return api.usuario(celular).then(setPerfil).catch((e) => setError(e.message))
  }, [celular])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function guardarCelular(evento) {
    evento.preventDefault()
    setEstado({ enviando: true, error: '', listo: '' })
    try {
      const { celular: nuevo } = await api.cambiarCelular(perfil.id, nuevoCelular)
      setAccion(null)
      setEstado({ enviando: false, error: '', listo: 'Celular cambiado. Debe iniciar sesión con el número nuevo.' })
      navegar(`/admin/usuarios/${nuevo}`, { replace: true })
    } catch (e) {
      setEstado({ enviando: false, error: e.message, listo: '' })
    }
  }

  async function restablecer() {
    setEstado({ enviando: true, error: '', listo: '' })
    try {
      const { temporal: clave } = await api.restablecerContrasena(perfil.id)
      setTemporal(clave)
      setEstado({ enviando: false, error: '', listo: '' })
    } catch (e) {
      setEstado({ enviando: false, error: e.message, listo: '' })
    }
  }

  if (error) return <p className="alerta alerta--error">{error}</p>
  if (!perfil) return <p className="texto-suave">Cargando perfil…</p>

  const aprobados = perfil.compras.filter((c) => c.estado === 'aprobada').flatMap((c) => c.numeros).sort((a, b) => a - b)
  const enRevision = perfil.compras
    .filter((c) => c.estado === 'en_revision' || c.estado === 'monto_faltante')
    .flatMap((c) => c.numeros)
    .sort((a, b) => a - b)
  const mensajeClave = `Hola ${perfil.nombre}, tu contraseña temporal para la rifa es: ${temporal}. Entra con tu celular y cámbiala en "Mi perfil".`

  return (
    <section className="seccion seccion--media">
      <Link to="/admin/usuarios" className="volver"><Icono nombre="izquierda" tamano={18} /> Usuarios</Link>

      <div className="perfil-admin">
        <span className={`avatar avatar--grande ${perfil.tieneCuenta ? '' : 'avatar--gris'}`}>{iniciales(perfil.nombre)}</span>
        <div>
          <h1 className="titulo titulo--md">{perfil.nombre}</h1>
          <p className="texto-suave">
            {celularBonito(perfil.celular)} · {perfil.tieneCuenta ? `con cuenta desde ${fechaCorta(perfil.desde)}` : 'sin cuenta (venta directa)'}
          </p>
          <a className="enlace-wa" href={`https://wa.me/57${perfil.celular}`} target="_blank" rel="noreferrer">
            <Icono nombre="whatsapp" tamano={16} /> Escribir por WhatsApp
          </a>
        </div>
      </div>

      {estado.listo && <p className="alerta alerta--verde" role="status">{estado.listo}</p>}
      {estado.error && <p className="alerta alerta--error" role="alert">{estado.error}</p>}

      <div className="datos">
        <div className="dato tarjeta"><span className="dato__etiqueta">Pagado</span><span className="dato__valor dato__valor--verde">{pesos(perfil.pagado)}</span></div>
        <div className="dato tarjeta"><span className="dato__etiqueta">Por verificar</span><span className="dato__valor dato__valor--ocre">{pesos(perfil.porVerificar)}</span></div>
      </div>

      {(aprobados.length > 0 || enRevision.length > 0) && (
        <div className="tarjeta grupo">
          <h2 className="titulo titulo--sm">Sus números</h2>
          <div className="chips">
            {aprobados.map((n) => <span key={n} className="chip chip--verde">{numero3(n)}</span>)}
            {enRevision.map((n) => <span key={n} className="chip chip--ocre">{numero3(n)}</span>)}
          </div>
        </div>
      )}

      <div className="tarjeta tabla-compras">
        <h2 className="titulo titulo--sm tabla-compras__titulo">Sus compras</h2>
        {perfil.compras.length === 0 && <p className="texto-suave">Todavía no ha comprado números.</p>}
        {perfil.compras.map((c) => (
          <Link key={c.id} to={`/admin/compras/${c.id}`} className="fila-compra">
            <div className="fila-compra__quien">
              <strong>#{String(c.id).padStart(4, '0')} · {c.cantidad} {c.cantidad === 1 ? 'número' : 'números'}</strong>
              <small>{fechaCorta(c.creadoEn)}{c.origen === 'admin' ? ' · venta directa' : ''}</small>
            </div>
            <div className="fila-compra__valor">
              <strong>{pesos(c.total)}</strong>
              <span className={`pastilla ${ESTADOS_COMPRA[c.estado].clase}`}>{ESTADOS_COMPRA[c.estado].nombre}</span>
            </div>
          </Link>
        ))}
      </div>

      {perfil.tieneCuenta && (
        <div className="tarjeta cuenta-admin">
          <h2 className="titulo titulo--sm">Su cuenta</h2>

          {accion === 'celular' ? (
            <form onSubmit={guardarCelular}>
              <label className="campo">
                <span>Celular nuevo</span>
                <input value={nuevoCelular} onChange={(e) => setNuevoCelular(e.target.value)} type="tel" inputMode="numeric" maxLength={16} required autoFocus placeholder="300 123 4567" />
                <small>Será su usuario para entrar. Sus compras pasan al número nuevo y se cierra su sesión.</small>
              </label>
              <div className="acciones">
                <button type="button" className="boton boton--claro" onClick={() => setAccion(null)}>Cancelar</button>
                <button type="submit" className="boton boton--verde" disabled={estado.enviando}>Guardar celular</button>
              </div>
            </form>
          ) : (
            <div className="acciones">
              <button type="button" className="boton boton--claro" onClick={() => { setAccion('celular'); setNuevoCelular(''); setTemporal(''); setEstado({ enviando: false, error: '', listo: '' }) }}>
                Cambiar celular
              </button>
              <button type="button" className="boton boton--claro" onClick={restablecer} disabled={estado.enviando}>
                <Icono nombre="llave" tamano={18} /> Contraseña temporal
              </button>
            </div>
          )}

          {temporal && (
            <div className="temporal" role="status">
              <p>Contraseña temporal (solo se muestra esta vez):</p>
              <strong>{temporal}</strong>
              <a className="boton boton--dorado" href={`https://wa.me/57${perfil.celular}?text=${encodeURIComponent(mensajeClave)}`} target="_blank" rel="noreferrer">
                <Icono nombre="whatsapp" tamano={18} /> Enviársela por WhatsApp
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default UsuarioPerfil