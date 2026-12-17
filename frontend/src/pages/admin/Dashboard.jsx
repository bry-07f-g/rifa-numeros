// Dashboard de la administradora. En esta fase muestra la tarjeta del
// número ganador y el premio; las gráficas llegan en la Fase 3.
import Proximamente from '../../components/Proximamente.jsx'
import { numero3, pesos } from '../../utils/formato.js'

function Dashboard({ ajustes }) {
  return (
    <section className="seccion">
      <h1 className="titulo titulo--md">Dashboard</h1>

      <div className="ganador">
        <div>
          <p className="ganador__etiqueta">Número ganador</p>
          <p className="ganador__etiqueta">Lotería de Medellín</p>
        </div>
        <p className="ganador__numero">
          {ajustes.numeroGanador === null ? '— — —' : numero3(ajustes.numeroGanador)}
        </p>
      </div>

      <div className="datos">
        <div className="dato tarjeta">
          <span className="dato__etiqueta">Premio completo</span>
          <span className="dato__valor">{pesos(ajustes.premio)}</span>
        </div>
        <div className="dato tarjeta">
          <span className="dato__etiqueta">Números ocupados</span>
          <span className="dato__valor">{ajustes.ocupados} / {ajustes.totalNumeros}</span>
        </div>
      </div>

      <Proximamente titulo="Gráficas y premio proporcional" texto="Ingresos, números vendidos por día y el premio proporcional llegan en la Fase 3." />
    </section>
  )
}

export default Dashboard