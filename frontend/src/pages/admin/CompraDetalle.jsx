// Detalle de una compra (administradora): datos, números, comprobantes
// y los botones Aprobar, Monto faltante o Rechazar.
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icono from '../../components/Icono.jsx'
import ImagenAmpliable from '../../components/ImagenAmpliable.jsx'
import { api, urlImagen } from '../../services/api.js'
import { ESTADOS_COMPRA, celularBonito, fechaCorta, numero3, pesos } from '../../utils/formato.js'

function CompraDetalle({ onCambio }) {
  const { id } = useParams()
  const [compra, setCompra] = useState(null)
  const [error, setError] = useState('')
  const [accion, setAccion] = useState(null) // null | 'faltante' | 'rechazar'
  const [recibido, setRecibido] = useState('')
  const [motivo, setMotivo] = useState('')
  const [estadoAccion, setEstadoAccion] = useState({ enviando: false, error: '', listo: '' })

  const cargar = useCallback(() => {
    return api.compra(id).then(setCompra).catch((e) => setError(e.message))
  }, [id])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function hacer(funcion, mensaje) {
    setEstadoAccion({ enviando: true, error: '', listo: '' })
    try {
      await funcion()
      setAccion(null)
      setEstadoAccion({ enviando: false, error: '', listo: mensaje })
      onCambio()
      cargar()
    } catch (e) {
      setEstadoAccion({ enviando: false, error: e.message, listo: '' })
    }
  }

  if (error) return <p className="alerta alerta--error">{error}</p>
  if (!compra) return <p className="texto-suave">Cargando compra…</p>

  const estado = ESTADOS_COMPRA[compra.estado]
  const pendiente = compra.estado === 'en_revision' || compra.estado === 'monto_faltante'
  const falta = compra.total - compra.pagado
  const chipEstado = compra.estado === 'aprobada' ? 'chip--verde' : compra.estado === 'monto_faltante' ? 'chip--terracota' : 'chip--ocre'

  return (
    <section className="seccion seccion--media">
      <Link to={`/admin/compras?estado=${compra.estado}`} className="volver">
        <Icono nombre="izquierda" tamano={18} /> Compras
      </Link>
      <div className="encabezado">
        <h1 className="titulo titulo--md">Compra #{String(compra.id).padStart(4, '0')}</h1>
        <span className={`pastilla ${estado.clase}`}>{estado.nombre}</span>
      </div>

      {estadoAccion.listo && <p className="alerta alerta--verde" role="status">{estadoAccion.listo}</p>}

      <div className="tarjeta">
        <strong className="detalle__nombre">{compra.nombre}</strong>
        <p className="texto-suave">
          {celularBonito(compra.celular)} · {compra.tieneCuenta ? 'con cuenta' : 'sin cuenta'} · {fechaCorta(compra.creadoEn)}
        </p>
        <a className="enlace-wa" href={`https://wa.me/57${compra.celular}`} target="_blank" rel="noreferrer">
          <Icono nombre="whatsapp" tamano={16} /> Escribir por WhatsApp
        </a>

        {compra.numeros.length > 0 && (
          <div className="chips detalle__chips">
            {compra.numeros.map((n) => <span key={n} className={`chip ${chipEstado}`}>{numero3(n)}</span>)}
          </div>
        )}
        <div className="detalle__cuentas">
          <div><span>{compra.cantidad} × {pesos(compra.precioNumero)}</span><strong>{pesos(compra.total)}</strong></div>
          {compra.pagado > 0 && compra.estado !== 'aprobada' && <div><span>Pagado antes</span><span>{pesos(compra.pagado)}</span></div>}
          {compra.estado === 'monto_faltante' && <div className="detalle__falta"><span>Falta</span><span>{pesos(falta)}</span></div>}
        </div>
      </div>

      {compra.comprobantes.length > 0 ? (
        <div className="comprobantes">
          {compra.comprobantes.map((c, i) => (
            <div key={c.id} className={`tarjeta comprobante ${i === compra.comprobantes.length - 1 && pendiente ? 'comprobante--nuevo' : ''}`}>
              <ImagenAmpliable src={urlImagen(c.imagenUrl)} alt={`Comprobante ${i + 1}`} pista="Ver en grande" />
              <small>Comprobante {i + 1} · {fechaCorta(c.creadoEn)}</small>
            </div>
          ))}
        </div>
      ) : (
        <p className="tarjeta texto-suave">Venta directa: no tiene comprobante.</p>
      )}

      <div className="historial">
        <span>Creada {fechaCorta(compra.creadoEn)}{compra.origen === 'admin' ? ' (venta directa)' : ''}</span>
        {compra.revisadoEn && <span>Revisada por {compra.revisadoPor || 'la administradora'} · {fechaCorta(compra.revisadoEn)}</span>}
        {compra.nota && <span>Nota: {compra.nota}</span>}
      </div>

      {estadoAccion.error && <p className="alerta alerta--error" role="alert">{estadoAccion.error}</p>}

      {pendiente && accion === null && (
        <div className="acciones">
          <button type="button" className="boton boton--verde" disabled={estadoAccion.enviando}
            onClick={() => hacer(() => api.aprobar(compra.id), 'Compra aprobada. Los números quedaron vendidos.')}>
            <Icono nombre="check" tamano={18} /> Aprobar
          </button>
          {compra.estado === 'en_revision' && (
            <button type="button" className="boton boton--terracota" onClick={() => { setAccion('faltante'); setRecibido(''); setEstadoAccion({ enviando: false, error: '', listo: '' }) }}>
              Monto faltante
            </button>
          )}
          <button type="button" className="boton boton--borde-terracota" onClick={() => { setAccion('rechazar'); setMotivo(''); setEstadoAccion({ enviando: false, error: '', listo: '' }) }}>
            Rechazar
          </button>
        </div>
      )}

      {accion === 'faltante' && (
        <form className="tarjeta" onSubmit={(e) => { e.preventDefault(); hacer(() => api.faltante(compra.id, recibido), 'Se marcó el monto faltante. El comprador debe subir otro comprobante.') }}>
          <label className="campo">
            <span>¿Cuánto llegó en total hasta ahora? (pesos)</span>
            <input value={recibido} onChange={(e) => setRecibido(e.target.value)} inputMode="numeric" required autoFocus placeholder="20.000" />
            <small>El total de la compra es {pesos(compra.total)}. Al comprador le saldrá cuánto le falta.</small>
          </label>
          <div className="acciones">
            <button type="button" className="boton boton--claro" onClick={() => setAccion(null)}>Cancelar</button>
            <button type="submit" className="boton boton--terracota" disabled={estadoAccion.enviando}>Marcar faltante</button>
          </div>
        </form>
      )}

      {accion === 'rechazar' && (
        <form className="tarjeta" onSubmit={(e) => { e.preventDefault(); hacer(() => api.rechazar(compra.id, motivo), 'Compra rechazada. Los números quedaron libres.') }}>
          <label className="campo">
            <span>Motivo (lo verá el comprador)</span>
            <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={300} autoFocus placeholder="No llegó el dinero a la cuenta" />
            <small>Al rechazar, los números vuelven a quedar libres para otras personas.</small>
          </label>
          <div className="acciones">
            <button type="button" className="boton boton--claro" onClick={() => setAccion(null)}>Cancelar</button>
            <button type="submit" className="boton boton--borde-terracota" disabled={estadoAccion.enviando}>Rechazar compra</button>
          </div>
        </form>
      )}
    </section>
  )
}

export default CompraDetalle