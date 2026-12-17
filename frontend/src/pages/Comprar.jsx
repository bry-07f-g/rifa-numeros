// "Comprar números": el hero, la cuadrícula del 000 al 999, la barra
// con el total y el modal de pago.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Cuadricula from '../components/Cuadricula.jsx'
import Hero from '../components/Hero.jsx'
import ModalPago from '../components/ModalPago.jsx'
import { api } from '../services/api.js'
import { numero3, pesos } from '../utils/formato.js'

// Lista que llega del servidor -> { numero: { estado, mio } }
function aMapa(lista) {
  return Object.fromEntries(lista.map((n) => [n.numero, { estado: n.estado, mio: n.mio }]))
}

function Comprar({ ajustes, onCambio }) {
  const [estados, setEstados] = useState(null)
  const [seleccion, setSeleccion] = useState(() => new Set())
  const [pagando, setPagando] = useState(false)
  const [aviso, setAviso] = useState(null) // { tipo: 'verde' | 'error', texto }
  const [error, setError] = useState('')

  const cargar = useCallback(() => {
    return api.numeros().then((lista) => setEstados(aMapa(lista))).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const ventasCerradas = ajustes.numeroGanador !== null ||
    (ajustes.fechaSorteo && new Date(ajustes.fechaSorteo) <= new Date())

  function alternar(numero) {
    setAviso(null)
    setSeleccion((antes) => {
      const nueva = new Set(antes)
      if (nueva.has(numero)) nueva.delete(numero)
      else nueva.add(numero)
      return nueva
    })
  }

  function comprado(compra) {
    setPagando(false)
    setSeleccion(new Set())
    setAviso({ tipo: 'verde', texto: `¡Listo! Tus ${compra.numeros.length} números quedaron apartados. La administradora va a verificar tu pago.` })
    cargar()
    onCambio() // actualiza "quedan X" en el hero
  }

  // Alguien tomó algunos números un instante antes: se quitan de la selección
  function conflicto(ocupados, mensaje) {
    setPagando(false)
    setSeleccion((antes) => new Set([...antes].filter((n) => !ocupados.includes(n))))
    setAviso({ tipo: 'error', texto: `${mensaje} Ya no están: ${ocupados.map(numero3).join(', ')}.` })
    cargar()
  }

  const lista = [...seleccion].sort((a, b) => a - b)
  const total = lista.length * ajustes.precioNumero

  return (
    <>
      {ajustes.numeroGanador !== null && (
        <div className="ganador-publico" role="status">
          <span>Número ganador · Lotería de Medellín</span>
          <strong>{numero3(ajustes.numeroGanador)}</strong>
        </div>
      )}
      <Hero ajustes={ajustes} />
      <div className="troquel" />

      <section id="numeros" className="seccion">
        <h2 className="titulo titulo--md">Escoge tus números</h2>

        {aviso && (
          <p className={`alerta alerta--${aviso.tipo}`} role="status">
            {aviso.texto}{' '}
            {aviso.tipo === 'verde' && <Link to="/mis-numeros">Ver mis números</Link>}
          </p>
        )}
        {error && <p className="alerta alerta--error">{error}</p>}

        {ventasCerradas ? (
          <p className="alerta alerta--ocre">Las ventas están cerradas: la rifa ya se sorteó o llegó la hora del sorteo.</p>
        ) : estados ? (
          <Cuadricula estados={estados} seleccion={seleccion} onTocar={alternar} />
        ) : (
          <p className="texto-suave">Cargando números…</p>
        )}
      </section>

      {/* Barra fija abajo: aparece cuando hay números escogidos */}
      {lista.length > 0 && !pagando && (
        <div className="barra-compra">
          <div className="barra-compra__contenido">
            <div className="barra-compra__texto">
              <span>{lista.length} {lista.length === 1 ? 'número' : 'números'} · <strong>{pesos(total)}</strong></span>
              <small>{lista.slice(0, 8).map(numero3).join(', ')}{lista.length > 8 ? '…' : ''}</small>
            </div>
            <button type="button" className="boton boton--claro" onClick={() => setSeleccion(new Set())}>Limpiar</button>
            <button type="button" className="boton boton--dorado" onClick={() => setPagando(true)}>Comprar</button>
          </div>
        </div>
      )}

      {pagando && (
        <ModalPago
          numeros={lista}
          ajustes={ajustes}
          onCerrar={() => setPagando(false)}
          onComprado={comprado}
          onConflicto={conflicto}
        />
      )}
    </>
  )
}

export default Comprar