// Parte llamativa de arriba de "Comprar números": el premio, la imagen,
// la cuenta regresiva y cuántos números quedan.
import Icono from './Icono.jsx'
import ImagenAmpliable from './ImagenAmpliable.jsx'
import CuentaRegresiva from './CuentaRegresiva.jsx'
import { urlImagen } from '../services/api.js'
import { fechaLarga, pesos } from '../utils/formato.js'

function Hero({ ajustes }) {
  const { premio, precioNumero, fechaSorteo, imagenUrl, ocupados, totalNumeros, titulo } = ajustes
  const libres = totalNumeros - ocupados
  const porcentaje = Math.min(100, (ocupados / totalNumeros) * 100)

  // Al tocar el botón, la página baja suave hasta la cuadrícula
  function irANumeros() {
    document.getElementById('numeros')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="hero">
      <span className="pildora">Juega con la Lotería de Medellín</span>
      <h1 className="hero__titulo">
        Gana <span className="hero__premio">{pesos(premio)}</span>
      </h1>
      <p className="hero__precio">
        Por solo <strong>{pesos(precioNumero)}</strong> el número
      </p>

      <div className="hero__imagen">
        {imagenUrl ? (
          <ImagenAmpliable src={urlImagen(imagenUrl)} alt={`Afiche de ${titulo}`} />
        ) : (
          <span className="hero__sin-imagen">
            <Icono nombre="boleto" tamano={56} />
          </span>
        )}
      </div>

      <p className="hero__subtitulo">El sorteo es en</p>
      <CuentaRegresiva fecha={fechaSorteo} />
      <p className="hero__fecha">{fechaLarga(fechaSorteo) || 'Fecha por definir'}</p>

      <div className="progreso">
        <div className="progreso__texto">
          <span>{ocupados.toLocaleString('es-CO')} de {totalNumeros.toLocaleString('es-CO')} vendidos</span>
          <strong>¡Quedan {libres.toLocaleString('es-CO')}!</strong>
        </div>
        <div className="progreso__barra" role="progressbar" aria-valuenow={ocupados} aria-valuemin={0} aria-valuemax={totalNumeros}>
          <div className="progreso__relleno" style={{ width: `${porcentaje}%` }} />
        </div>
      </div>

      <button type="button" className="boton boton--verde boton--ancho" onClick={irANumeros}>
        Escoger mis números <Icono nombre="abajo" tamano={18} />
      </button>
    </section>
  )
}

export default Hero