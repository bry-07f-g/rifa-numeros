// Usuarios (administradora): compradores con cuenta y sin cuenta, con
// buscador por nombre o celular.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../../components/Icono.jsx'
import { api } from '../../services/api.js'
import { celularBonito, iniciales } from '../../utils/formato.js'

// Quita tildes y mayúsculas para buscar: "Andrés" se encuentra con "andres"
function normalizar(texto) {
  return String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function Usuarios() {
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => {
    api.usuarios().then(setLista).catch((e) => setError(e.message))
  }, [])

  if (error) return <p className="alerta alerta--error">{error}</p>
  if (!lista) return <p className="texto-suave">Cargando usuarios…</p>

  const texto = normalizar(busqueda.trim())
  const digitos = busqueda.replace(/\D/g, '')
  const filtrados = lista.filter((u) =>
    !texto || normalizar(u.nombre).includes(texto) || (digitos && u.celular.includes(digitos)),
  )
  const conCuenta = lista.filter((u) => u.tieneCuenta).length

  return (
    <section className="seccion">
      <div className="encabezado">
        <h1 className="titulo titulo--md">Usuarios</h1>
        <span className="texto-suave">{conCuenta} con cuenta · {lista.length - conCuenta} sin cuenta</span>
      </div>

      <label className="buscador">
        <Icono nombre="buscar" tamano={18} />
        <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre o celular" aria-label="Buscar usuario" />
      </label>

      {filtrados.length === 0 ? (
        <p className="tarjeta texto-suave vacio">{lista.length === 0 ? 'Todavía no hay compradores.' : 'Nadie coincide con la búsqueda.'}</p>
      ) : (
        <div className="tarjeta tabla-compras">
          {filtrados.map((u) => (
            <Link key={`${u.tieneCuenta ? 'c' : 's'}-${u.celular}`} to={`/admin/usuarios/${u.celular}`} className="fila-compra">
              <div className="fila-usuario">
                <span className={`avatar ${u.tieneCuenta ? '' : 'avatar--gris'}`}>{iniciales(u.nombre)}</span>
                <div className="fila-compra__quien">
                  <strong>
                    {u.nombre} {!u.tieneCuenta && <span className="pastilla pastilla--gris">sin cuenta</span>}
                  </strong>
                  <small>{celularBonito(u.celular)}</small>
                </div>
              </div>
              <div className="fila-compra__valor">
                <strong>{u.numeros} {u.numeros === 1 ? 'número' : 'números'}</strong>
                <small className={u.pendientes ? 'texto-ocre' : 'texto-suave'}>
                  {u.pendientes ? `${u.pendientes} por verificar` : u.compras ? 'al día' : 'sin compras'}
                </small>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

export default Usuarios