// Modal de pago: los números escogidos, el total, la llave de pago y el
// QR, y el botón para subir el comprobante y enviar la compra.
import { useState } from 'react'
import Icono from './Icono.jsx'
import ImagenAmpliable from './ImagenAmpliable.jsx'
import Modal from './Modal.jsx'
import SubirComprobante from './SubirComprobante.jsx'
import { api, urlImagen } from '../services/api.js'
import { numero3, pesos } from '../utils/formato.js'

function ModalPago({ numeros, ajustes, onCerrar, onComprado, onConflicto }) {
  const [archivo, setArchivo] = useState(null)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [copiado, setCopiado] = useState(false)

  const total = numeros.length * ajustes.precioNumero

  async function copiarLlave() {
    try {
      await navigator.clipboard.writeText(ajustes.llave)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      setError('No se pudo copiar. Escríbela a mano en tu app del banco.')
    }
  }

  async function enviar() {
    if (!archivo) {
      setError('Sube la foto del comprobante para enviar la compra')
      return
    }
    setEnviando(true)
    setError('')
    try {
      onComprado(await api.comprar(numeros, archivo))
    } catch (e) {
      setEnviando(false)
      // 409 con "ocupados": alguien tomó números un instante antes
      if (e.estado === 409 && Array.isArray(e.datos?.ocupados)) {
        onConflicto(e.datos.ocupados, e.message)
        return
      }
      setError(e.message)
    }
  }

  return (
    <Modal titulo="Paga tu compra" onCerrar={enviando ? () => {} : onCerrar}>
      <div className="pago">
        <div className="pago__numeros">
          {numeros.map((n) => (
            <span key={n} className="chip chip--verde">{numero3(n)}</span>
          ))}
        </div>
        <div className="pago__total">
          <span>{numeros.length} × {pesos(ajustes.precioNumero)}</span>
          <strong>{pesos(total)}</strong>
        </div>

        <div className="troquel" />

        <p className="pago__paso">1. Envía <strong>{pesos(total)}</strong> a esta cuenta:</p>
        {ajustes.llave ? (
          <div className="llave">
            <div>
              <small>Llave {ajustes.banco ? `· ${ajustes.banco}` : ''}</small>
              <strong>{ajustes.llave}</strong>
            </div>
            <button type="button" className="boton boton--claro" onClick={copiarLlave}>
              <Icono nombre={copiado ? 'check' : 'copiar'} tamano={18} /> {copiado ? 'Copiada' : 'Copiar'}
            </button>
          </div>
        ) : null}
        {ajustes.qrUrl && (
          <div className="pago__qr">
            <small>{ajustes.llave ? 'O escanea el QR' : 'Escanea el QR'}</small>
            <ImagenAmpliable src={urlImagen(ajustes.qrUrl)} alt="QR de pago" pista="Ampliar QR" />
          </div>
        )}
        {!ajustes.llave && !ajustes.qrUrl && (
          <p className="alerta alerta--ocre">La administradora todavía no ha puesto los datos de pago.</p>
        )}

        <p className="pago__paso">2. Sube la foto del comprobante:</p>
        <SubirComprobante archivo={archivo} onElegir={(f) => { setArchivo(f); setError('') }} />

        {error && <p className="alerta alerta--error" role="alert">{error}</p>}

        <button type="button" className="boton boton--dorado boton--ancho" onClick={enviar} disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar para revisión'}
        </button>
        <p className="pago__nota">Tus números quedan apartados mientras la administradora verifica el pago.</p>
      </div>
    </Modal>
  )
}

export default ModalPago