// Dashboard de la administradora: número ganador, premio, dinero,
// números y gráficas de los últimos 14 días.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import GraficaBarras from '../../components/GraficaBarras.jsx'
import Sorteo from '../../components/Sorteo.jsx'
import { api } from '../../services/api.js'
import { pesos } from '../../utils/formato.js'

// "2026-12-17" -> etiqueta corta "17 dic" y nombre largo "jueves 17 de diciembre"
function nombresDia(dia) {
  const fecha = new Date(`${dia}T12:00:00-05:00`)
  const opciones = { timeZone: 'America/Bogota' }
  return {
    etiqueta: new Intl.DateTimeFormat('es-CO', { ...opciones, day: 'numeric', month: 'short' }).format(fecha).replace('.', ''),
    nombreLargo: new Intl.DateTimeFormat('es-CO', { ...opciones, weekday: 'long', day: 'numeric', month: 'long' }).format(fecha),
  }
}

// Dinero corto para el eje: 1500000 -> "$1,5 M", 12500 -> "$12,5 mil"
function pesosEje(valor, corto) {
  if (!corto) return pesos(valor)
  const decimal = { maximumFractionDigits: 1 }
  if (valor >= 1000000) return `$${(valor / 1000000).toLocaleString('es-CO', decimal)} M`
  if (valor >= 1000) return `$${(valor / 1000).toLocaleString('es-CO', decimal)} mil`
  return pesos(valor)
}

function Dashboard({ onCambio }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')

  const cargar = useCallback(() => {
    return api.resumen().then(setDatos).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  if (error) return <p className="alerta alerta--error">{error}</p>
  if (!datos) return <p className="texto-suave">Cargando…</p>

  const dias = datos.dias.map((d) => ({ ...d, ...nombresDia(d.dia) }))
  const porcentaje = Math.round((datos.vendidos / datos.totalNumeros) * 100)

  return (
    <section className="seccion">
      <h1 className="titulo titulo--md">Dashboard</h1>

      <Sorteo
        key={datos.ganador?.numero ?? 'sin-ganador'}
        ganador={datos.ganador}
        onGuardado={() => { cargar(); onCambio() }}
      />

      <div className="premios">
        <div className="tarjeta premio">
          <span className="dato__etiqueta">Premio completo</span>
          <span className="premio__valor">{pesos(datos.premio)}</span>
          <small className="texto-suave">Si se venden los {datos.totalNumeros.toLocaleString('es-CO')} números</small>
        </div>
        <div className="tarjeta premio premio--hoy">
          <span className="dato__etiqueta">Premio proporcional hoy</span>
          <span className="premio__valor">{pesos(datos.premioProporcional)}</span>
          <small className="texto-suave">
            {pesos(datos.premio)} × {datos.vendidos} vendidos ÷ {datos.totalNumeros.toLocaleString('es-CO')} ({porcentaje}%)
          </small>
        </div>
      </div>

      <div className="datos">
        <div className="dato tarjeta">
          <span className="dato__etiqueta">Recaudado (aprobado)</span>
          <span className="dato__valor dato__valor--verde">{pesos(datos.recaudado)}</span>
        </div>
        <Link to="/admin/compras?estado=en_revision" className="dato tarjeta dato--enlace">
          <span className="dato__etiqueta">Por verificar · {datos.comprasPendientes} {datos.comprasPendientes === 1 ? 'compra' : 'compras'}</span>
          <span className="dato__valor dato__valor--ocre">{pesos(datos.porVerificar)}</span>
        </Link>
        <div className="dato tarjeta">
          <span className="dato__etiqueta">Vendidos</span>
          <span className="dato__valor">{datos.vendidos} / {datos.totalNumeros}</span>
        </div>
        <Link to="/admin/inventario" className="dato tarjeta dato--enlace">
          <span className="dato__etiqueta">Libres · {datos.enRevision} en revisión</span>
          <span className="dato__valor">{datos.libres}</span>
        </Link>
      </div>

      <div className="graficas">
        <div className="tarjeta">
          <GraficaBarras
            titulo="Ingresos por día"
            datos={dias.map((d) => ({ etiqueta: d.etiqueta, nombreLargo: d.nombreLargo, valor: d.ingresos }))}
            color="var(--verde)"
            formato={pesosEje}
            cadaCuanto={2}
            alto={200}
          />
        </div>
        <div className="tarjeta">
          <GraficaBarras
            titulo="Números vendidos por día"
            datos={dias.map((d) => ({ etiqueta: d.etiqueta, nombreLargo: d.nombreLargo, valor: d.numeros }))}
            color="var(--dorado)"
            formato={(v) => v.toLocaleString('es-CO')}
            cadaCuanto={2}
            enteros
            alto={200}
          />
        </div>
      </div>
      <p className="texto-suave nota">Las gráficas cuentan solo las compras aprobadas de los últimos 14 días, en hora de Colombia.</p>
    </section>
  )
}

export default Dashboard