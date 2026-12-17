// Pie de página: va en TODAS las pantallas (login, comprador y panel).
import { useState } from 'react'
import Icono from './Icono.jsx'
import Marca from './Marca.jsx'
import { celularBonito, fechaLarga } from '../utils/formato.js'

function Footer({ ajustes }) {
  const [verTerminos, setVerTerminos] = useState(false)
  const fecha = fechaLarga(ajustes?.fechaSorteo)

  return (
    <footer className="footer">
      <div className="footer__contenido">
        <Marca titulo={ajustes?.titulo} />
        <p className="footer__linea">
          <Icono nombre="calendario" tamano={16} />
          Sorteo: {fecha || 'fecha por definir'} · Lotería de Medellín
        </p>
        {ajustes?.whatsapp && (
          <p className="footer__linea">
            <Icono nombre="whatsapp" tamano={16} />
            Dudas:{' '}
            {/* wa.me abre el chat de WhatsApp con ese número */}
            <a href={`https://wa.me/57${ajustes.whatsapp}`} target="_blank" rel="noreferrer">
              {celularBonito(ajustes.whatsapp)}
            </a>
          </p>
        )}
        <div className="footer__base">
          <span>© {new Date().getFullYear()} {ajustes?.titulo || 'Rifa de números'}</span>
          {ajustes?.terminos && (
            <button type="button" className="footer__enlace" onClick={() => setVerTerminos(true)}>
              Términos de la rifa
            </button>
          )}
        </div>
      </div>

      {verTerminos && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-terminos" onClick={() => setVerTerminos(false)}>
          {/* stopPropagation: un clic DENTRO de la tarjeta no la cierra */}
          <div className="modal__tarjeta" onClick={(e) => e.stopPropagation()}>
            <h2 id="titulo-terminos" className="titulo titulo--md">Términos de la rifa</h2>
            {/* Se muestra como TEXTO, nunca como HTML (seguridad: XSS) */}
            <p className="terminos">{ajustes.terminos}</p>
            <button type="button" className="boton boton--verde" onClick={() => setVerTerminos(false)}>
              Entendido
            </button>
          </div>
        </div>
      )}
    </footer>
  )
}

export default Footer