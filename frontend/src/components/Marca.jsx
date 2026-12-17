// El "logo" del sistema: el boleto dorado y el nombre de la rifa.
import Icono from './Icono.jsx'

function Marca({ titulo }) {
  return (
    <span className="marca">
      <span className="marca__icono">
        <Icono nombre="boleto" />
      </span>
      <span className="marca__texto">{titulo || 'Rifa de números'}</span>
    </span>
  )
}

export default Marca