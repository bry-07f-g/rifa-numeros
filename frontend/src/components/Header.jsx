// Encabezado del comprador: nombre de la rifa, las dos opciones
// (Comprar números / Mis números), su perfil y salir.
import { Link, NavLink } from 'react-router-dom'
import Icono from './Icono.jsx'
import Marca from './Marca.jsx'
import { iniciales } from '../utils/formato.js'

function Header({ usuario, ajustes, onCerrarSesion }) {
  return (
    <header className="header">
      <div className="header__fila">
        <Link to="/" className="header__marca" aria-label="Inicio">
          <Marca titulo={ajustes?.titulo} />
        </Link>
        <div className="header__acciones">
          <Link to="/perfil" className="avatar" title="Mi perfil" aria-label="Mi perfil">
            {iniciales(usuario.nombre)}
          </Link>
          <button type="button" className="header__salir" onClick={onCerrarSesion} aria-label="Cerrar sesión" title="Cerrar sesión">
            <Icono nombre="salir" />
          </button>
        </div>
      </div>
      {/* NavLink marca sola la pestaña activa (clase "active") */}
      <nav className="header__tabs" aria-label="Secciones">
        <NavLink to="/" end className="tab">
          <Icono nombre="cuadricula" tamano={18} /> Comprar números
        </NavLink>
        <NavLink to="/mis-numeros" className="tab">
          <Icono nombre="boleto" tamano={18} /> Mis números
        </NavLink>
      </nav>
    </header>
  )
}

export default Header