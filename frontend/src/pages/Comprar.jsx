// "Comprar números": el hero y, debajo, la cuadrícula del 000 al 999.
import Hero from '../components/Hero.jsx'
import Proximamente from '../components/Proximamente.jsx'

function Comprar({ ajustes }) {
  return (
    <>
      <Hero ajustes={ajustes} />
      <div className="troquel" />
      {/* id="numeros": a este lugar baja el botón del hero */}
      <section id="numeros" className="seccion">
        <Proximamente titulo="Escoge tus números" texto="Aquí va la cuadrícula del 000 al 999 (Fase 2)." />
      </section>
    </>
  )
}

export default Comprar