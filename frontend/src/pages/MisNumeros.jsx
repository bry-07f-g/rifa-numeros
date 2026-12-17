// "Mis números": todos los números del comprador agrupados por estado,
// y sus compras (con la opción de subir el comprobante que falta).
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Modal from '../components/Modal.jsx'
import SubirComprobante from '../components/SubirComprobante.jsx'
import { api } from '../services/api.js'
import { ESTADOS_COMPRA, fechaCorta, numero3, pesos } from '../utils/formato.js'

// Grupos que se muestran arriba, en este orden
const GRUPOS = [
  { estado: 'aprobada', titulo: 'Aprobados', chip: 'chip--verde' },
  { estado: 'en_revision', titulo: 'En revisión', chip: 'chip--ocre' },
  { estado: 'monto_faltante', titulo: 'Monto faltante', chip: 'chip--terracota' },
]

function MisNumeros({ ajustes }) {
  const [compras, setCompras] = useState(null)
  const [error, setError] = useState('')
  const [subiendoPara, setSubiendoPara] = useState(null) // compra que espera comprobante
  const [archivo, setArchivo] = useState(null)
  const [estadoEnvio, setEstadoEnvio] = useState({ enviando: false, error: '' })

  const cargar = useCallback(() => {
    return api.misCompras().then(setCompras).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function enviarComprobante() {
    if (!archivo) {
      setEstadoEnvio({ enviando: false, error: 'Escoge la foto del comprobante' })
      return
    }
    setEstadoEnvio({ enviando: true, error: '' })
    try {
      await api.agregarComprobante(subiendoPara.id, archivo)
      setSubiendoPara(null)
      setArchivo(null)
      setEstadoEnvio({ enviando: false, error: '' })
      cargar()
    } catch (e) {
      setEstadoEnvio({ enviando: false, error: e.message })
    }
  }

  if (error) return <p className="alerta alerta--error">{error}</p>
  if (!compras) return <p className="texto-suave">Cargando tus números…</p>

  if (compras.length === 0) {
    return (
      <section className="seccion vacio">
        <h1 className="titulo titulo--md">Todavía no tienes números</h1>
        <p className="texto-suave">Escoge los tuyos y participa por el premio.</p>
        <Link to="/" className="boton boton--verde">Comprar números</Link>
      </section>
    )
  }

  // ¿Uno de sus números APROBADOS es el ganador?
  const ganador = ajustes.numeroGanador
  const gano = ganador !== null && compras.some((c) => c.estado === 'aprobada' && c.numeros.includes(ganador))

  return (
    <section className="seccion">
      <h1 className="titulo titulo--md">Mis números</h1>

      {gano && (
        <div className="gano" role="status">
          <strong>¡Ganaste con el {numero3(ganador)}!</strong>
          <span>La administradora te va a contactar a este celular para entregarte el premio.</span>
        </div>
      )}

      {GRUPOS.map((grupo) => {
        const numeros = compras.filter((c) => c.estado === grupo.estado).flatMap((c) => c.numeros).sort((a, b) => a - b)
        if (numeros.length === 0) return null
        return (
          <div key={grupo.estado} className="tarjeta grupo">
            <div className="grupo__cabeza">
              <h2 className="titulo titulo--sm">{grupo.titulo}</h2>
              <span className={`pastilla ${ESTADOS_COMPRA[grupo.estado].clase}`}>{numeros.length}</span>
            </div>
            <div className="chips">
              {numeros.map((n) => (
                <span key={n} className={`chip ${grupo.chip} ${n === ganador && grupo.estado === 'aprobada' ? 'chip--ganador' : ''}`}>{numero3(n)}</span>
              ))}
            </div>
          </div>
        )
      })}

      <h2 className="titulo titulo--sm">Mis compras</h2>
      <div className="lista-compras">
        {compras.map((c) => {
          const estado = ESTADOS_COMPRA[c.estado]
          return (
            <article key={c.id} className={`tarjeta compra compra--${c.estado}`}>
              <div className="compra__cabeza">
                <div>
                  <strong>Compra #{String(c.id).padStart(4, '0')}</strong>
                  <small>{fechaCorta(c.creadoEn)}{c.origen === 'admin' ? ' · vendida por la administradora' : ''}</small>
                </div>
                <span className={`pastilla ${estado.clase}`}>{estado.nombre}</span>
              </div>
              {c.numeros.length > 0 && (
                <div className="chips">
                  {c.numeros.map((n) => <span key={n} className="chip">{numero3(n)}</span>)}
                </div>
              )}
              <div className="compra__total">
                <span>{c.cantidad} × {pesos(c.precioNumero)}</span>
                <strong>{pesos(c.total)}</strong>
              </div>
              {c.nota && <p className={`compra__nota compra__nota--${c.estado}`}>{c.nota}</p>}
              {c.estado === 'rechazada' && <small className="texto-suave">Los números de esta compra quedaron libres de nuevo.</small>}
              {c.estado === 'monto_faltante' && (
                <button type="button" className="boton boton--dorado boton--ancho" onClick={() => setSubiendoPara(c)}>
                  Subir comprobante de lo que falta
                </button>
              )}
            </article>
          )
        })}
      </div>

      {subiendoPara && (
        <Modal
          titulo="Comprobante faltante"
          ancho="medio"
          onCerrar={() => { setSubiendoPara(null); setArchivo(null); setEstadoEnvio({ enviando: false, error: '' }) }}
        >
          <div className="faltante">
            <div className="faltante__resumen">
              <span>Compra #{String(subiendoPara.id).padStart(4, '0')} · te falta pagar</span>
              <strong>{pesos(subiendoPara.total - subiendoPara.pagado)}</strong>
            </div>
            <p className="texto-suave">Paga la diferencia a la misma llave o QR y sube aquí la foto del comprobante.</p>
            <SubirComprobante archivo={archivo} onElegir={(f) => { setArchivo(f); setEstadoEnvio({ enviando: false, error: '' }) }} />
            {estadoEnvio.error && <p className="alerta alerta--error" role="alert">{estadoEnvio.error}</p>}
            <button type="button" className="boton boton--dorado boton--ancho" onClick={enviarComprobante} disabled={estadoEnvio.enviando}>
              {estadoEnvio.enviando ? 'Enviando…' : 'Enviar para revisión'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}

export default MisNumeros