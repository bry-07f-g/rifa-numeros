// Ajustes de la rifa (solo administradora): premio, precio, fecha del
// sorteo, WhatsApp, términos, QR de pago e imagen del hero.
import { useEffect, useMemo, useState } from 'react'
import Icono from '../../components/Icono.jsx'
import { api, urlImagen } from '../../services/api.js'
import { aCampoFecha, desdeCampoFecha } from '../../utils/formato.js'

// Campo para escoger una imagen, con vista previa
function CampoImagen({ etiqueta, icono, actual, archivo, onElegir }) {
  // URL.createObjectURL muestra la foto elegida ANTES de subirla.
  // Cuando cambia o se sale de la pantalla, se libera esa memoria.
  const previa = useMemo(() => (archivo ? URL.createObjectURL(archivo) : null), [archivo])
  useEffect(() => () => previa && URL.revokeObjectURL(previa), [previa])
  const vista = previa || urlImagen(actual)
  return (
    <label className="campo-imagen tarjeta">
      {vista ? <img src={vista} alt="" /> : <Icono nombre={icono} tamano={32} />}
      <span className="campo-imagen__etiqueta">{etiqueta}</span>
      <span className="enlace">{vista ? 'Cambiar' : 'Subir'}</span>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onElegir(e.target.files[0] || null)} />
    </label>
  )
}

function Ajustes({ ajustes, onGuardado }) {
  const [datos, setDatos] = useState({
    titulo: ajustes.titulo,
    premio: String(ajustes.premio),
    precioNumero: String(ajustes.precioNumero),
    fechaSorteo: aCampoFecha(ajustes.fechaSorteo),
    whatsapp: ajustes.whatsapp || '',
    banco: ajustes.banco || '',
    llave: ajustes.llave || '',
    terminos: ajustes.terminos || '',
  })
  const [qr, setQr] = useState(null)
  const [imagen, setImagen] = useState(null)
  const [estado, setEstado] = useState({ error: '', listo: false, enviando: false })

  function cambiar(evento) {
    setDatos({ ...datos, [evento.target.name]: evento.target.value })
    setEstado({ error: '', listo: false, enviando: false })
  }

  async function guardar(evento) {
    evento.preventDefault()
    setEstado({ error: '', listo: false, enviando: true })
    try {
      const nuevos = await api.guardarAjustes({
        ...datos,
        fechaSorteo: desdeCampoFecha(datos.fechaSorteo),
        qr,
        imagen,
      })
      onGuardado(nuevos)
      setQr(null)
      setImagen(null)
      setEstado({ error: '', listo: true, enviando: false })
    } catch (e) {
      setEstado({ error: e.message, listo: false, enviando: false })
    }
  }

  return (
    <section className="seccion">
      <h1 className="titulo titulo--md">Ajustes</h1>
      <form className="tarjeta ajustes" onSubmit={guardar}>
        <label className="campo campo--doble">
          <span>Nombre de la rifa</span>
          <input name="titulo" value={datos.titulo} onChange={cambiar} required maxLength={100} />
        </label>
        <label className="campo">
          <span>Premio (pesos)</span>
          <input name="premio" inputMode="numeric" value={datos.premio} onChange={cambiar} required />
        </label>
        <label className="campo">
          <span>Precio por número (pesos)</span>
          <input name="precioNumero" inputMode="numeric" value={datos.precioNumero} onChange={cambiar} required />
          <small>Las compras ya hechas conservan el precio con que se hicieron.</small>
        </label>
        <label className="campo">
          <span>Fecha y hora del sorteo</span>
          <input name="fechaSorteo" type="datetime-local" value={datos.fechaSorteo} onChange={cambiar} />
          <small>Vacía = "por definir". Hora de Colombia.</small>
        </label>
        <label className="campo">
          <span>WhatsApp de contacto</span>
          <input name="whatsapp" type="tel" inputMode="numeric" value={datos.whatsapp} onChange={cambiar} placeholder="300 000 0000" />
        </label>

        <label className="campo">
          <span>Banco o billetera</span>
          <input name="banco" value={datos.banco} onChange={cambiar} maxLength={50} placeholder="Nu" />
        </label>
        <label className="campo">
          <span>Llave de pago</span>
          <input name="llave" value={datos.llave} onChange={cambiar} maxLength={60} placeholder="@ARE851" />
          <small>Sale en el modal de pago con un botón para copiarla.</small>
        </label>

        <div className="ajustes__imagenes campo--doble">
          <CampoImagen etiqueta="QR de pago" icono="qr" actual={ajustes.qrUrl} archivo={qr} onElegir={setQr} />
          <CampoImagen etiqueta="Imagen del hero" icono="imagen" actual={ajustes.imagenUrl} archivo={imagen} onElegir={setImagen} />
        </div>

        <label className="campo campo--doble">
          <span>Términos de la rifa</span>
          <textarea name="terminos" value={datos.terminos} onChange={cambiar} rows={5} maxLength={5000} />
        </label>

        <div className="campo--doble">
          {estado.error && <p className="alerta alerta--error" role="alert">{estado.error}</p>}
          {estado.listo && <p className="alerta alerta--verde">Ajustes guardados</p>}
          <button type="submit" className="boton boton--verde boton--ancho" disabled={estado.enviando}>
            {estado.enviando ? 'Guardando…' : 'Guardar ajustes'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default Ajustes