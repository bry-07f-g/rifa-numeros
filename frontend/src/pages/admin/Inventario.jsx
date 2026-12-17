// Inventario (administradora): los 1.000 números con su estado. Al
// tocar un número ocupado se ve de quién es.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Cuadricula from '../../components/Cuadricula.jsx'
import { api } from '../../services/api.js'
import { celularBonito, numero3 } from '../../utils/formato.js'

function Inventario() {
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [elegido, setElegido] = useState(null)

  useEffect(() => {
    api.numerosDetalle().then(setLista).catch((e) => setError(e.message))
  }, [])

  if (error) return <p className="alerta alerta--error">{error}</p>
  if (!lista) return <p className="texto-suave">Cargando números…</p>

  const porNumero = Object.fromEntries(lista.map((n) => [n.numero, n]))
  const vendidos = lista.filter((n) => n.estado === 'vendido').length
  const revision = lista.length - vendidos
  const info = elegido !== null ? porNumero[elegido] : null

  return (
    <section className="seccion">
      <h1 className="titulo titulo--md">Inventario</h1>

      <div className="datos">
        <div className="dato tarjeta"><span className="dato__etiqueta">Libres</span><span className="dato__valor">{1000 - lista.length}</span></div>
        <div className="dato tarjeta"><span className="dato__etiqueta">En revisión</span><span className="dato__valor dato__valor--ocre">{revision}</span></div>
        <div className="dato tarjeta"><span className="dato__etiqueta">Vendidos</span><span className="dato__valor dato__valor--verde">{vendidos}</span></div>
      </div>

      {info && (
        <div className="tarjeta dueno" role="status">
          <span className={`dueno__numero dueno__numero--${info.estado}`}>{numero3(info.numero)}</span>
          <div>
            <strong>{info.nombre}</strong>
            <small>{celularBonito(info.celular)} · {info.estado === 'vendido' ? 'Vendido' : 'En revisión'}</small>
          </div>
          <Link to={`/admin/compras/${info.compraId}`} className="enlace">Ver compra</Link>
        </div>
      )}

      <div className="tarjeta">
        <Cuadricula estados={porNumero} modo="ver" onTocar={setElegido} marcado={elegido} />
      </div>
    </section>
  )
}

export default Inventario