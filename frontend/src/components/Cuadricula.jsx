// La cuadrícula del 000 al 999. Se muestra de a 100 números (un "rango")
// para que en el celular no sea una lista eterna.
//
//   estados:   { 12: { estado: 'revision' | 'vendido', mio: true }, ... }
//              (los números que NO aparecen están libres)
//   seleccion: Set con los números escogidos (modo "comprar")
//   modo:      'comprar' -> se tocan los LIBRES para escogerlos
//              'ver'     -> se tocan los OCUPADOS para ver de quién son
import { useState } from 'react'
import Icono from './Icono.jsx'
import { numero3 } from '../utils/formato.js'

const RANGOS = Array.from({ length: 10 }, (_, i) => i) // 0..9 -> 000-099 ... 900-999

function Cuadricula({ estados, seleccion = new Set(), onTocar, modo = 'comprar', marcado = null }) {
  const [rango, setRango] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [resaltado, setResaltado] = useState(null)

  // Cuántos libres hay en cada rango (para mostrarlo en el botón)
  const libresPorRango = RANGOS.map((r) => {
    let libres = 0
    for (let n = r * 100; n < r * 100 + 100; n++) if (!estados[n]) libres++
    return libres
  })

  // Buscar: salta al rango del número y lo resalta un momento
  function buscar() {
    const n = Number(busqueda)
    if (busqueda === '' || !Number.isInteger(n) || n < 0 || n > 999) return
    setRango(Math.floor(n / 100))
    setResaltado(n)
    setBusqueda('')
    setTimeout(() => setResaltado(null), 2500)
  }

  const numeros = Array.from({ length: 100 }, (_, i) => rango * 100 + i)

  return (
    <div className="cuadricula">
      <div className="cuadricula__herramientas">
        {/* No es un <form>: la cuadrícula también va DENTRO del formulario
            de "Nueva venta", y un formulario no puede ir dentro de otro */}
        <div className="cuadricula__buscar" role="search">
          <Icono nombre="buscar" tamano={18} />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value.replace(/\D/g, '').slice(0, 3))}
            inputMode="numeric"
            placeholder="Buscar número"
            aria-label="Buscar número"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault() // que Enter no envíe el formulario de afuera
                buscar()
              }
            }}
          />
          <button type="button" className="enlace" onClick={buscar}>Ir</button>
        </div>
        <div className="cuadricula__leyenda" aria-hidden="true">
          <span><i className="punto punto--libre" /> Libre</span>
          {modo === 'comprar' && <span><i className="punto punto--seleccionado" /> Escogido</span>}
          <span><i className="punto punto--revision" /> En revisión</span>
          <span><i className="punto punto--vendido" /> Vendido</span>
        </div>
      </div>

      <div className="rangos" role="tablist" aria-label="Rangos de números">
        {RANGOS.map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={rango === r}
            className={`rango ${rango === r ? 'rango--activo' : ''}`}
            onClick={() => setRango(r)}
          >
            <span>{numero3(r * 100)}–{numero3(r * 100 + 99)}</span>
            <small>{libresPorRango[r]} libres</small>
          </button>
        ))}
      </div>

      <div className="numeros">
        {numeros.map((n) => {
          const info = estados[n]
          const escogido = seleccion.has(n)
          const clases = ['numero']
          if (escogido) clases.push('numero--seleccionado')
          else if (info) clases.push(`numero--${info.estado}`)
          if (info?.mio) clases.push('numero--mio')
          if (resaltado === n || marcado === n) clases.push('numero--resaltado')

          // En "comprar" solo se tocan los libres; en "ver", solo los ocupados
          const activo = modo === 'comprar' ? !info : Boolean(info)
          const estadoTexto = escogido ? 'escogido' : info ? (info.estado === 'vendido' ? 'vendido' : 'en revisión') : 'libre'

          return (
            <button
              key={n}
              type="button"
              className={clases.join(' ')}
              disabled={!activo}
              aria-pressed={modo === 'comprar' ? escogido : undefined}
              aria-label={`Número ${numero3(n)}, ${estadoTexto}${info?.mio ? ', tuyo' : ''}`}
              onClick={() => onTocar(n)}
            >
              {numero3(n)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default Cuadricula