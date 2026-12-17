// Campo para escoger la foto del comprobante, con vista previa.
import { useEffect, useMemo } from 'react'
import Icono from './Icono.jsx'

function SubirComprobante({ archivo, onElegir }) {
  const previa = useMemo(() => (archivo ? URL.createObjectURL(archivo) : null), [archivo])
  useEffect(() => () => previa && URL.revokeObjectURL(previa), [previa])

  return (
    <label className={`subir ${archivo ? 'subir--lleno' : ''}`}>
      {previa ? (
        <img src={previa} alt="Comprobante escogido" />
      ) : (
        <Icono nombre="subir" tamano={22} />
      )}
      <span>{archivo ? 'Cambiar comprobante' : 'Subir comprobante'}</span>
      <small>Foto o captura del pago (JPG, PNG o WEBP, máx. 5 MB)</small>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        title={archivo ? 'Cambiar comprobante' : 'Subir comprobante'} // reemplaza el aviso "Ningún archivo seleccionado"
        onChange={(e) => onElegir(e.target.files[0] || null)}
      />
    </label>
  )
}

export default SubirComprobante