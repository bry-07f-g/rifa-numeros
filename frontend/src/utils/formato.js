// Ayudas para mostrar números, dinero y fechas como se usan en Colombia.

// 15000 -> "$15.000"
const formatoPesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})
export function pesos(valor) {
  return formatoPesos.format(Number(valor) || 0).replace(/\s/g, '')
}

// 7 -> "007". Los números de la rifa siempre se muestran con 3 cifras,
// igual que las tres últimas cifras de la Lotería de Medellín.
export function numero3(numero) {
  return String(numero).padStart(3, '0')
}

// "3001234567" -> "300 123 4567"
export function celularBonito(celular) {
  const c = String(celular || '')
  return c.length === 10 ? `${c.slice(0, 3)} ${c.slice(3, 6)} ${c.slice(6)}` : c
}

// Zona horaria de Colombia: así todos ven la misma hora del sorteo,
// aunque su celular esté configurado en otro país.
const ZONA = 'America/Bogota'

// "viernes 23 de enero, 10:00 p. m."
export function fechaLarga(fecha) {
  if (!fecha) return null
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: ZONA,
  }).format(new Date(fecha))
}

// Para el campo <input type="datetime-local">: la fecha en hora de
// Colombia escrita como "2027-01-23T22:00"
export function aCampoFecha(fecha) {
  if (!fecha) return ''
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: ZONA,
    })
      .formatToParts(new Date(fecha))
      .map((p) => [p.type, p.value]),
  )
  return `${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}`
}

// Al revés: lo escrito en el campo (hora de Colombia, que es UTC-5 todo
// el año) se convierte en una fecha completa para enviar al servidor.
export function desdeCampoFecha(texto) {
  if (!texto) return ''
  return new Date(`${texto}:00-05:00`).toISOString()
}

// Iniciales para el círculo del perfil: "Carolina Ruiz" -> "CR"
export function iniciales(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean)
  return ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase() || '?'
}

// "16 dic., 8:10 p. m." (fecha corta para listas)
export function fechaCorta(fecha) {
  if (!fecha) return ''
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: ZONA,
  }).format(new Date(fecha))
}

// Nombre bonito y color (clase CSS) de cada estado de una compra
export const ESTADOS_COMPRA = {
  en_revision: { nombre: 'En revisión', clase: 'pastilla--ocre' },
  monto_faltante: { nombre: 'Monto faltante', clase: 'pastilla--terracota' },
  aprobada: { nombre: 'Aprobada', clase: 'pastilla--verde' },
  rechazada: { nombre: 'Rechazada', clase: 'pastilla--gris' },
}
