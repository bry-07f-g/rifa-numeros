// Tarjeta del número ganador (en el Dashboard). La administradora escribe
// las 3 últimas cifras de la Lotería de Medellín y el sistema dice de
// quién es ese número.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from './Icono.jsx'
import { api } from '../services/api.js'
import { celularBonito, numero3 } from '../utils/formato.js'

function Sorteo({ ganador, onGuardado }) {
  const [editando, setEditando] = useState(!ganador)
  const [numero, setNumero] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const [estado, setEstado] = useState({ enviando: false, error: '' })

  async function guardar(valor) {
    setEstado({ enviando: true, error: '' })
    try {
      const respuesta = await api.guardarGanador(valor)
      setEstado({ enviando: false, error: '' })
      setConfirmar(false)
      setEditando(valor === null)
      setNumero('')
      onGuardado(respuesta)
    } catch (e) {
      setEstado({ enviando: false, error: e.message })
    }
  }

  function revisar(evento) {
    evento.preventDefault()
    if (!/^\d{3}$/.test(numero)) {
      setEstado({ enviando: false, error: 'Escribe las 3 últimas cifras, por ejemplo 007' })
      return
    }
    setConfirmar(true) // pedimos confirmación: al guardar se cierran las ventas
  }

  return (
    <section className="sorteo">
      <div className="sorteo__cabeza">
        <div>
          <p className="sorteo__etiqueta">Número ganador</p>
          <p className="sorteo__etiqueta">Lotería de Medellín</p>
        </div>
        <p className="sorteo__numero">{ganador ? numero3(ganador.numero) : '— — —'}</p>
      </div>

      {ganador && !editando && (
        <div className="sorteo__resultado">
          {ganador.estado === 'vendido' && (
            <>
              <p className="sorteo__quien"><Icono nombre="check" tamano={18} /> Ganó <strong>{ganador.nombre}</strong> · {celularBonito(ganador.celular)}</p>
              <div className="sorteo__acciones">
                <a className="boton boton--dorado" href={`https://wa.me/57${ganador.celular}`} target="_blank" rel="noreferrer">
                  <Icono nombre="whatsapp" tamano={18} /> Avisarle por WhatsApp
                </a>
                <Link className="boton boton--claro" to={`/admin/compras/${ganador.compraId}`}>Ver su compra</Link>
              </div>
            </>
          )}
          {ganador.estado === 'revision' && (
            <p className="sorteo__aviso">
              Este número lo apartó <strong>{ganador.nombre}</strong> ({celularBonito(ganador.celular)}), pero su pago
              todavía está <strong>en revisión</strong>. Según los términos, solo participan los números aprobados.{' '}
              <Link to={`/admin/compras/${ganador.compraId}`}>Revisar la compra</Link>
            </p>
          )}
          {ganador.estado === 'libre' && (
            <p className="sorteo__aviso">Este número <strong>no se vendió</strong>. Aplica lo que digan los términos de la rifa.</p>
          )}
          <button type="button" className="enlace sorteo__corregir" onClick={() => setEditando(true)}>Corregir el número</button>
        </div>
      )}

      {editando && !confirmar && (
        <form className="sorteo__formulario" onSubmit={revisar}>
          <label>
            <span>Resultado (3 últimas cifras del premio mayor)</span>
            <input
              value={numero}
              onChange={(e) => { setNumero(e.target.value.replace(/\D/g, '').slice(0, 3)); setEstado({ enviando: false, error: '' }) }}
              inputMode="numeric"
              placeholder="000"
              aria-label="Número ganador"
            />
          </label>
          <button type="submit" className="boton boton--dorado">Guardar ganador</button>
          {ganador && <button type="button" className="enlace sorteo__corregir" onClick={() => setEditando(false)}>Cancelar</button>}
        </form>
      )}

      {confirmar && (
        <div className="sorteo__confirmar" role="alertdialog" aria-label="Confirmar ganador">
          <p>¿El número ganador es el <strong>{numero}</strong>? Al guardarlo se cierran las ventas.</p>
          <div className="sorteo__acciones">
            <button type="button" className="boton boton--claro" onClick={() => setConfirmar(false)}>Revisar otra vez</button>
            <button type="button" className="boton boton--dorado" disabled={estado.enviando} onClick={() => guardar(numero)}>
              Sí, guardar {numero}
            </button>
          </div>
        </div>
      )}

      {ganador && editando && !confirmar && (
        <button type="button" className="enlace sorteo__borrar" disabled={estado.enviando} onClick={() => guardar(null)}>
          Borrar el número ganador (vuelven a abrirse las ventas)
        </button>
      )}
      {estado.error && <p className="alerta alerta--error" role="alert">{estado.error}</p>}
    </section>
  )
}

export default Sorteo