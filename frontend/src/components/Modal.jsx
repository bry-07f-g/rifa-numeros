// Ventana encima de la página (modal). Se cierra con la ✕, tocando el
// fondo oscuro o con la tecla Esc.
import { useEffect } from 'react'
import Icono from './Icono.jsx'

function Modal({ titulo, onCerrar, children, ancho = 'normal' }) {
  useEffect(() => {
    const alPresionar = (e) => e.key === 'Escape' && onCerrar()
    document.addEventListener('keydown', alPresionar)
    // Mientras el modal esté abierto, la página de atrás no se desplaza
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', alPresionar)
      document.body.style.overflow = antes
    }
  }, [onCerrar])

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} onClick={onCerrar}>
      {/* stopPropagation: un clic DENTRO de la tarjeta no la cierra */}
      <div className={`modal__tarjeta modal__tarjeta--${ancho}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal__cabeza">
          <h2 className="titulo titulo--md">{titulo}</h2>
          <button type="button" className="modal__cerrar" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default Modal