// Componente principal: decide QUÉ pantalla se ve según la sesión.
//
//   Sin sesión         -> Login (iniciar sesión o registrarse)
//   Comprador          -> Header + Comprar números / Mis números / Mi perfil + Footer
//   Administradora     -> Menú lateral + panel (/admin/...) + Footer
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import Icono from './components/Icono.jsx'
import MenuAdmin from './components/MenuAdmin.jsx'
import Comprar from './pages/Comprar.jsx'
import Login from './pages/Login.jsx'
import MisNumeros from './pages/MisNumeros.jsx'
import Perfil from './pages/Perfil.jsx'
import Ajustes from './pages/admin/Ajustes.jsx'
import CompraDetalle from './pages/admin/CompraDetalle.jsx'
import Compras from './pages/admin/Compras.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'
import Inventario from './pages/admin/Inventario.jsx'
import UsuarioPerfil from './pages/admin/UsuarioPerfil.jsx'
import Usuarios from './pages/admin/Usuarios.jsx'
import { api, cuandoVenzaLaSesion, guardarToken, haySesion } from './services/api.js'

function App() {
  const navegar = useNavigate()
  const [usuario, setUsuario] = useState(null)
  const [ajustes, setAjustes] = useState(null)
  // Mientras revisamos si la sesión guardada sigue viva
  const [revisando, setRevisando] = useState(haySesion())
  const [aviso, setAviso] = useState('')
  const [errorCarga, setErrorCarga] = useState('')
  const [menuAbierto, setMenuAbierto] = useState(false)

  // Al abrir la página: datos de la rifa y, si hay sesión, quién es
  useEffect(() => {
    api.ajustes().then(setAjustes).catch((e) => setErrorCarga(e.message))
    if (haySesion()) {
      api.yo()
        .then(setUsuario)
        .catch(() => guardarToken(null))
        .finally(() => setRevisando(false))
    }
  }, [])

  // Si el servidor dice que la sesión ya no sirve, volvemos al login
  useEffect(() => {
    cuandoVenzaLaSesion((mensaje) => {
      guardarToken(null)
      setUsuario(null)
      setAviso(mensaje)
    })
  }, [])

  function entrar({ token, usuario: nuevo }) {
    guardarToken(token)
    setUsuario(nuevo)
    setAviso('')
    navegar(nuevo.esAdmin ? '/admin' : '/', { replace: true })
  }

  function cerrarSesion() {
    guardarToken(null)
    setUsuario(null)
    setMenuAbierto(false)
    navegar('/', { replace: true })
  }

  // Vuelve a pedir los ajustes (por ejemplo, para que el hero muestre
  // cuántos números quedan después de una compra)
  function recargarAjustes() {
    api.ajustes().then(setAjustes).catch(() => {})
  }

  // Cambiar la contraseña entrega un token nuevo
  function nuevaSesion({ token, usuario: nuevo }) {
    guardarToken(token)
    setUsuario(nuevo)
  }

  if (errorCarga && !ajustes) {
    return (
      <main className="login">
        <p className="alerta alerta--error">{errorCarga}</p>
      </main>
    )
  }

  if (!ajustes || revisando) {
    return <main className="cargando">Cargando…</main>
  }

  // ---------- Sin sesión ----------
  if (!usuario) {
    return (
      <div className="pagina">
        <Login ajustes={ajustes} onEntrar={entrar} aviso={aviso} />
        <Footer ajustes={ajustes} />
      </div>
    )
  }

  // ---------- Administradora ----------
  if (usuario.esAdmin) {
    return (
      <div className="panel">
        <MenuAdmin abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} ajustes={ajustes} onCerrarSesion={cerrarSesion} />
        <div className="panel__columna">
          <div className="panel__barra">
            <button type="button" className="panel__menu" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú">
              <Icono nombre="menu" />
            </button>
            <span>Hola, {usuario.nombre}</span>
          </div>
          <main className="panel__contenido">
            <Routes>
              <Route path="/admin" element={<Dashboard onCambio={recargarAjustes} />} />
              <Route path="/admin/compras" element={<Compras ajustes={ajustes} onCambio={recargarAjustes} />} />
              <Route path="/admin/compras/:id" element={<CompraDetalle onCambio={recargarAjustes} />} />
              <Route path="/admin/usuarios" element={<Usuarios />} />
              <Route path="/admin/usuarios/:celular" element={<UsuarioPerfil />} />
              <Route path="/admin/inventario" element={<Inventario />} />
              <Route path="/admin/ajustes" element={<Ajustes ajustes={ajustes} onGuardado={setAjustes} />} />
              {/* Cualquier otra dirección lleva al Dashboard */}
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </main>
          <Footer ajustes={ajustes} />
        </div>
      </div>
    )
  }

  // ---------- Comprador ----------
  return (
    <div className="pagina">
      <Header usuario={usuario} ajustes={ajustes} onCerrarSesion={cerrarSesion} />
      <main className="contenido">
        <Routes>
          <Route path="/" element={<Comprar ajustes={ajustes} onCambio={recargarAjustes} />} />
          <Route path="/mis-numeros" element={<MisNumeros ajustes={ajustes} />} />
          <Route path="/perfil" element={<Perfil usuario={usuario} onActualizado={setUsuario} onNuevaSesion={nuevaSesion} />} />
          {/* Un comprador que escriba /admin vuelve al inicio */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer ajustes={ajustes} />
    </div>
  )
}

export default App