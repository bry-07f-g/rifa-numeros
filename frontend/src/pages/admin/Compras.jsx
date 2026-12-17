// Compras (administradora): filtro por estado, lista y "Nueva venta".
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icono from '../../components/Icono.jsx'
import NuevaVenta from '../../components/NuevaVenta.jsx'
import { api } from '../../services/api.js'
import { ESTADOS_COMPRA, celularBonito, fechaCorta, numero3, pesos } from '../../utils/formato.js'

const FILTROS = [
  { estado: 'todas', nombre: 'Todas' },
  { estado: 'en_revision', nombre: 'Por verificar' },
  { estado: 'monto_faltante', nombre: 'Faltante' },
  { estado: 'aprobada', nombre: 'Aprobadas' },
  { estado: 'rechazada', nombre: 'Rechazadas' },
]

function Compras({ ajustes, onCambio }) {
  // El filtro va en la dirección (?estado=...) para que "atrás" lo recuerde
  const [parametros, setParametros] = useSearchParams()
  const estado = FILTROS.some((f) => f.estado === parametros.get('estado')) ? parametros.get('estado') : 'todas'
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [vendiendo, setVendiendo] = useState(false)
  const [aviso, setAviso] = useState('')

  const cargar = useCallback(() => {
    return api.compras(estado).then(setDatos).catch((e) => setError(e.message))
  }, [estado])

  useEffect(() => {
    cargar()
  }, [cargar])

  function vendido(venta) {
    setVendiendo(false)
    setAviso(`Venta registrada: ${venta.numeros.map(numero3).join(', ')} por ${pesos(venta.total)}.`)
    onCambio()
    cargar()
  }

  return (
    <section className="seccion">
      <div className="encabezado">
        <h1 className="titulo titulo--md">Compras</h1>
        <button type="button" className="boton boton--dorado" onClick={() => setVendiendo(true)}>
          <Icono nombre="mas" tamano={18} /> Nueva venta
        </button>
      </div>

      {aviso && <p className="alerta alerta--verde" role="status">{aviso}</p>}

      <div className="filtros" role="tablist">
        {FILTROS.map((f) => (
          <button
            key={f.estado}
            type="button"
            role="tab"
            aria-selected={estado === f.estado}
            className={`filtro ${estado === f.estado ? 'filtro--activo' : ''}`}
            onClick={() => { setAviso(''); setParametros({ estado: f.estado }) }}
          >
            {f.nombre} · {datos?.conteos?.[f.estado] ?? 0}
          </button>
        ))}
      </div>

      {error && <p className="alerta alerta--error">{error}</p>}
      {!datos ? (
        <p className="texto-suave">Cargando compras…</p>
      ) : datos.compras.length === 0 ? (
        <p className="tarjeta texto-suave vacio">No hay compras en este estado.</p>
      ) : (
        <div className="tarjeta tabla-compras">
          {datos.compras.map((c) => (
            <Link key={c.id} to={`/admin/compras/${c.id}`} className="fila-compra">
              <div className="fila-compra__quien">
                <strong>#{String(c.id).padStart(4, '0')} {c.nombre}</strong>
                <small>
                  {celularBonito(c.celular)} · {c.cantidad} {c.cantidad === 1 ? 'número' : 'números'} · {fechaCorta(c.creadoEn)}
                  {c.origen === 'admin' ? ' · venta directa' : ''}
                </small>
              </div>
              <div className="fila-compra__valor">
                <strong>{pesos(c.total)}</strong>
                <span className={`pastilla ${ESTADOS_COMPRA[c.estado].clase}`}>{ESTADOS_COMPRA[c.estado].nombre}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {vendiendo && <NuevaVenta ajustes={ajustes} onCerrar={() => setVendiendo(false)} onVendido={vendido} />}
    </section>
  )
}

export default Compras