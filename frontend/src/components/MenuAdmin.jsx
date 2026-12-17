// Menú lateral del panel de la administradora.
// En computador está siempre visible; en celular se abre con ☰.
import { NavLink } from 'react-router-dom'
import Icono from './Icono.jsx'
import Marca from './Marca.jsx'

const OPCIONES = [
  { ruta: '/admin', nombre: 'Dashboard', icono: 'dashboard', exacta: true },
  { ruta: '/admin/compras', nombre: 'Compras', icono: 'compras' },
  { ruta: '/admin/usuarios', nombre: 'Usuarios', icono: 'usuarios' },
  { ruta: '/admin/inventario', nombre: 'Inventario', icono: 'cuadricula' },
  { ruta: '/admin/ajustes', nombre: 'Ajustes', icono: 'ajustes' },
]

function MenuAdmin({ abierto, onCerrar, ajustes, onCerrarSesion }) {
  return (
    <>
      <aside className={`menu ${abierto ? 'menu--abierto' : ''}`} aria-label="Menú del panel">
        <div className="menu__cabeza">
          <Marca titulo={ajustes?.titulo} />
          <button type="button" className="menu__cerrar" onClick={onCerrar} aria-label="Cerrar menú">
            <Icono nombre="cerrar" />
          </button>
        </div>
        <nav className="menu__nav">
          {OPCIONES.map((op) => (
            <NavLink key={op.ruta} to={op.ruta} end={op.exacta} className="menu__opcion" onClick={onCerrar}>
              <Icono nombre={op.icono} /> {op.nombre}
            </NavLink>
          ))}
        </nav>
        <button type="button" className="menu__opcion menu__salir" onClick={onCerrarSesion}>
          <Icono nombre="salir" /> Cerrar sesión
        </button>
      </aside>
      {/* Fondo oscuro detrás del menú en celular: tocarlo lo cierra */}
      {abierto && <div className="menu__fondo" onClick={onCerrar} />}
    </>
  )
}

export default MenuAdmin