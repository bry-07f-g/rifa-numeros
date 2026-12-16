// Bitácora de seguridad: anota quién hizo qué y cuándo en la tabla
// "registros". Así, si algo raro pasa (un pago aprobado por error, muchos
// intentos de entrar), queda la huella para revisarlo.
//
// Si anotar falla, NO se tumba la petición: solo se avisa en la terminal.
const pool = require('../config/database')

async function anotar(req, accion, detalle = null, usuarioId = req.usuario?.id ?? null) {
  try {
    await pool.query(
      'INSERT INTO registros (usuario_id, accion, detalle, ip) VALUES (?, ?, ?, ?)',
      [usuarioId, accion, detalle ? String(detalle).slice(0, 500) : null, req.ip || null],
    )
  } catch (error) {
    console.error('No se pudo anotar en registros:', error.message)
  }
}

module.exports = { anotar }