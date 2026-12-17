// Cuenta regresiva hasta el sorteo: días, horas, minutos y segundos.
// Si la fecha está "por definir", muestra rayas.
import { useEffect, useState } from 'react'

function partes(milisegundos) {
  const total = Math.max(0, Math.floor(milisegundos / 1000))
  return {
    dias: Math.floor(total / 86400),
    horas: Math.floor((total % 86400) / 3600),
    min: Math.floor((total % 3600) / 60),
    seg: total % 60,
  }
}

function CuentaRegresiva({ fecha }) {
  const [ahora, setAhora] = useState(() => Date.now())

  // Cada segundo se actualiza "ahora". Al salir de la pantalla, se apaga
  // el reloj (clearInterval) para no gastar batería.
  useEffect(() => {
    if (!fecha) return undefined
    const reloj = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(reloj)
  }, [fecha])

  const valores = fecha ? partes(new Date(fecha).getTime() - ahora) : null
  const casillas = [
    ['dias', 'días'],
    ['horas', 'horas'],
    ['min', 'min'],
    ['seg', 'seg'],
  ]

  return (
    <div className="cuenta" role="timer" aria-label="Tiempo para el sorteo">
      {casillas.map(([clave, etiqueta]) => (
        <div key={clave} className="cuenta__casilla">
          <span className="cuenta__valor">
            {valores ? String(valores[clave]).padStart(2, '0') : '--'}
          </span>
          <span className="cuenta__etiqueta">{etiqueta}</span>
        </div>
      ))}
    </div>
  )
}

export default CuentaRegresiva