// Imagen que se abre en grande al tocarla (para el afiche del hero, el
// QR y los comprobantes). En celular se puede pellizcar para hacer zoom.
import { useEffect, useState } from 'react'
import Icono from './Icono.jsx'

function ImagenAmpliable({ src, alt, className = '', pista = 'Toca para ampliar' }) {
  const [abierta, setAbierta] = useState(false)

  useEffect(() => {
    if (!abierta) return undefined
    const alPresionar = (e) => e.key === 'Escape' && setAbierta(false)
    document.addEventListener('keydown', alPresionar)
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', alPresionar)
      document.body.style.overflow = antes
    }
  }, [abierta])

  return (
    <>
      <button type="button" className={`ampliable ${className}`} onClick={() => setAbierta(true)} aria-label={`${alt}. ${pista}`}>
        <img src={src} alt={alt} />
        {pista && <span className="ampliable__pista"><Icono nombre="lupa" tamano={14} /> {pista}</span>}
      </button>

      {abierta && (
        <div className="visor" role="dialog" aria-modal="true" aria-label={alt} onClick={() => setAbierta(false)}>
          <button type="button" className="visor__cerrar" onClick={() => setAbierta(false)} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={26} />
          </button>
          {/* Un clic en la imagen NO cierra (para poder hacer zoom) */}
          <img src={src} alt={alt} className="visor__imagen" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </>
  )
}

export default ImagenAmpliable