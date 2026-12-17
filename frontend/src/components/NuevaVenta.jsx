// Modal para que la administradora registre una venta en persona
// (sin cuenta, sin comprobante): nombre, celular y números.
import { useEffect, useState } from 'react'
import Cuadricula from './Cuadricula.jsx'
import Modal from './Modal.jsx'
import { api } from '../services/api.js'
import { numero3, pesos } from '../utils/formato.js'

function NuevaVenta({ ajustes, onCerrar, onVendido }) {
  const [datos, setDatos] = useState({ nombre: '', celular: '' })
  const [estados, setEstados] = useState(null)
  const [seleccion, setSeleccion] = useState(() => new Set())
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    api.numerosDetalle()
      .then((lista) => setEstados(Object.fromEntries(lista.map((n) => [n.numero, { estado: n.estado }]))))
      .catch((e) => setError(e.message))
  }, [])

  function alternar(n) {
    setError('')
    setSeleccion((antes) => {
      const nueva = new Set(antes)
      if (nueva.has(n)) nueva.delete(n)
      else nueva.add(n)
      return nueva
    })
  }

  const lista = [...seleccion].sort((a, b) => a - b)

  async function registrar(evento) {
    evento.preventDefault()
    if (lista.length === 0) {
      setError('Escoge al menos un número en la cuadrícula')
      return
    }
    setEnviando(true)
    setError('')
    try {
      onVendido(await api.venta({ ...datos, numeros: lista }))
    } catch (e) {
      setEnviando(false)
      setError(e.message)
      if (Array.isArray(e.datos?.ocupados)) {
        // Se quitan de la selección los que alguien tomó
        setSeleccion((antes) => new Set([...antes].filter((n) => !e.datos.ocupados.includes(n))))
        api.numerosDetalle().then((l) => setEstados(Object.fromEntries(l.map((n) => [n.numero, { estado: n.estado }]))))
      }
    }
  }

  return (
    <Modal titulo="Nueva venta" onCerrar={onCerrar} ancho="ancho">
      <p className="texto-suave">La venta queda aprobada de una vez. Si esa persona se registra después con el mismo celular, verá estos números en su cuenta.</p>
      <form onSubmit={registrar} className="venta">
        <div className="venta__datos">
          <label className="campo">
            <span>Nombre</span>
            <input value={datos.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} required maxLength={100} placeholder="Rosa Hernández" />
          </label>
          <label className="campo">
            <span>Teléfono</span>
            <input value={datos.celular} onChange={(e) => setDatos({ ...datos, celular: e.target.value })} required type="tel" inputMode="numeric" maxLength={16} placeholder="315 222 3344" />
          </label>
        </div>

        {estados ? <Cuadricula estados={estados} seleccion={seleccion} onTocar={alternar} /> : <p className="texto-suave">Cargando números…</p>}

        <div className="venta__resumen">
          <div>
            <span>{lista.length} {lista.length === 1 ? 'número' : 'números'} · <strong>{pesos(lista.length * ajustes.precioNumero)}</strong></span>
            <small>{lista.map(numero3).join(', ')}</small>
          </div>
        </div>
        {error && <p className="alerta alerta--error" role="alert">{error}</p>}
        <div className="venta__botones">
          <button type="button" className="boton boton--claro" onClick={onCerrar}>Cancelar</button>
          <button type="submit" className="boton boton--verde" disabled={enviando}>{enviando ? 'Guardando…' : 'Registrar venta'}</button>
        </div>
      </form>
    </Modal>
  )
}

export default NuevaVenta